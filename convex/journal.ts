import { parsePersonalWriting, personalEnvelopeLimit } from "../data/personalEntry";
import { enforceRecentLimit } from "./security";
import { recordJournalChange } from "./statisticsModel";
import { studyFits } from "../data/journalFormat";
import { authorizeProfileAccess } from "./profileAccess";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { getAuthUserId } from "@convex-dev/auth/server";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { v, type Infer } from "convex/values";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { assertProfileCanWrite } from "./security";
import { requireWriteVersion, ciphertext, privateNote, hasJournalAccount, requireWritingConsent, restoredWriting } from "./privateFields";

async function owner(ctx: QueryCtx) {
  const id = await getAuthUserId(ctx);
  if (!id) return null;
  const profile = await ctx.db.query("profiles").withIndex("by_auth_user_id", q => q.eq("authUserId", id)).first();
  return profile && hasJournalAccount(profile) ? profile : null;
}
export const status = query({
  args: {},
  returns: v.union(v.null(), v.object({ profile: v.id("profiles"), verifier: v.string(), ready: v.boolean(), recommendSetup: v.optional(v.boolean()), privateSignIn: v.optional(v.boolean()), primaryPassword: v.optional(v.boolean()) })),
  handler: async ctx => {
    const p = await owner(ctx);
    if (!p) return null;
    const status: { profile: typeof p._id; verifier: string; ready: boolean; recommendSetup?: boolean; privateSignIn?: boolean; primaryPassword?: boolean } = { profile: p._id, verifier: p.journalVerifier || "", ready: !!p.journalReady, recommendSetup: p.recommendJournalSetup };
    const id = p.authUserId;
    if (!id || p.suspendedAt || process.env.PRIVATE_LOGIN_PILOT !== "enabled" || !process.env.OPAQUE_SERVER_SETUP) return status;
    const account = await ctx.db.query("authAccounts").withIndex("userIdAndProvider", q =>
      q.eq("userId", id).eq("provider", "password")).unique();
    if (!account?.emailVerified || !account.secret) return status;
    const binding = bytesToHex(sha256(JSON.stringify([account._id, account.providerAccountId, account.secret])));
    return { ...status, privateSignIn: p.privateLogin?.binding === binding, primaryPassword: !!p.privateLogin?.primary && p.privateLogin.binding === binding };
  }
});
export const skipSetup = mutation({
  args: { profile: v.id("profiles") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const p = await owner(ctx);
    if (!p || p._id !== args.profile) throw Error("Unauthorized");
    if (p.recommendJournalSetup) await ctx.db.patch(p._id, { recommendJournalSetup: undefined });
    return null;
  }
});

// Scan bounded pages before committing the key. A concurrent study save
// invalidates this cursor in the same transaction as the save.
export const checkStudies = mutation({
  args: { profile: v.id("profiles") },
  returns: v.union(v.literal("continue"), v.literal("oversized"), v.literal("ready")),
  handler: async (ctx, args) => {
    const p = await owner(ctx);
    if (!p || p._id !== args.profile || p.journalVerifier) throw Error("Cannot check journal");
    assertProfileCanWrite(p);
    const { table, cursor } = p.journalCheck ?? { table: "sessions" as const, cursor: null };
    if (table === "done") return "ready" as const;
    const page = await ctx.db.query(table).withIndex("by_profile", q => q.eq("profileId", p._id))
      .paginate({ cursor, numItems: 8 });
    if (!page.page.every(studyFits)) {
      await ctx.db.patch(p._id, { journalCheck: undefined });
      return "oversized" as const;
    }
    const next = page.isDone ? (table === "sessions" ? "drafts" : "done") : table;
    await ctx.db.patch(p._id, { journalCheck: { table: next, cursor: page.isDone ? null : page.continueCursor } });
    return next === "done" ? "ready" as const : "continue" as const;
  }
});
export const enable = mutation({
  args: { profile: v.id("profiles"), verifier: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const p = await owner(ctx);
    if (!p || p._id !== args.profile || p.journalVerifier || !/^[a-f0-9]{64}$/.test(args.verifier)) throw Error("Cannot enable encryption");
    assertProfileCanWrite(p);
    if (p.journalCheck?.table !== "done") throw Error("Check saved studies again before enabling encryption");
    await ctx.db.patch(p._id, { recommendJournalSetup: undefined, journalCheck: undefined, journalVerifier: args.verifier, journalReady: false });
    return null;
  }
});

// Only the first outstanding record can be replaced. Re-read it transactionally
// so concurrent edits, deletions and another device's progress cannot be lost.
async function pending(ctx: QueryCtx, p: Doc<"profiles">) {
  if (!p.legacyNotesSealed && p.bibleReaderState?.bookmarks?.length) {
    return { kind: "legacy" as const, row: p.bibleReaderState.bookmarks };
  }
  for (const kind of ["sessions", "drafts", "checkins", "personalEntries", "memoryVerses", "bibleBookmarks"] as const) {
    const row = await ctx.db.query(kind).withIndex("by_private_version", q =>
      q.eq("profileId", p._id).eq("privateVersion", undefined)).first();
    if (row) return { kind, row };
  }
  return null;
}
const digest = (value: unknown) => bytesToHex(sha256(JSON.stringify(value)));
async function migrating(ctx: QueryCtx, verifier: string) {
  const p = await owner(ctx);
  if (!p || !p.journalVerifier || p.journalVerifier !== verifier) throw Error("Unauthorized");
  assertProfileCanWrite(p);
  return p;
}
export const next = query({
  args: { verifier: v.string() }, returns: v.any(),
  handler: async (ctx, args) => {
    const p = await migrating(ctx, args.verifier);
    const item = await pending(ctx, p);
    return item ? { ...item, revision: digest(item) } : null;
  }
});
export const replace = mutation({
  args: { verifier: v.string(), revision: v.string(), body: v.optional(v.string()), review: v.optional(v.string()), notes: v.optional(v.array(v.string())) },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const p = await migrating(ctx, args.verifier);
    const item = await pending(ctx, p);
    if (!item) {
      if (!p.journalReady) {
        await recordJournalChange(ctx, "enabled", p.journalSignupDay);
        await ctx.db.patch(p._id, { journalReady: true, journalSignupDay: undefined });
      }
      return true;
    }
    if (digest(item) !== args.revision) return false;
    const body = args.body || "";
    if (item.kind === "legacy") {
      if (args.notes?.length !== item.row.length) throw Error("Incomplete bookmark migration");
      const bookmarks = item.row.map((b, i) => ({ ...b, note: b.note ? ciphertext(args.notes![i], 10000) : undefined }));
      await ctx.db.patch(p._id, { legacyNotesSealed: true, bibleReaderState: { ...p.bibleReaderState!, bookmarks } });
    } else if (item.kind === "sessions" || item.kind === "drafts") {
      const fields = { privateVersion: 1 as const, sealedStudy: ciphertext(body), answers: [],
        methodState: undefined, shareNote: undefined, passageMarkups: undefined };
      if ("completedAt" in item.row) {
        await ctx.db.patch(item.row._id, { ...fields, coachingMoments: undefined,
          reviewNote: item.row.reviewNote ? ciphertext(args.review || "", 17000) : undefined });
      } else if ("stepIndex" in item.row) {
        await ctx.db.patch(item.row._id, { ...fields, passageText: undefined });
      }
    } else if ("note" in item.row && item.row.note) {
      const limit = item.kind === "personalEntries" ? personalEnvelopeLimit : item.kind === "checkins" ? 4000 : item.kind === "memoryVerses" ? 2000 : 1200;
      await ctx.db.patch(item.row._id, { privateVersion: 1, note: privateNote(true, ciphertext(body), limit)! });
    } else {
      await ctx.db.patch(item.row._id, { privateVersion: 1 });
    }
    return false;
  }
});

const consentProfile = { profileId: v.id("profiles"), clientKey: v.optional(v.string()) };
export const writingConsent = query({
  args: consentProfile,
  returns: v.union(v.null(), v.boolean()),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    if (!hasJournalAccount(profile)) throw Error("Unauthorized");
    return profile.writingConsent?.version === WRITING_CONSENT_VERSION ? profile.writingConsent.allowed : null;
  }
});
export const setWritingConsent = mutation({
  args: { ...consentProfile, allowed: v.boolean(), version: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    if (!hasJournalAccount(profile)) throw Error("Unauthorized");
    if (args.version !== WRITING_CONSENT_VERSION) throw Error("Refresh the app to review the latest writing notice.");
    if (args.allowed) assertProfileCanWrite(profile);
    await ctx.db.patch(profile._id, { writingConsent: { allowed: args.allowed, version: args.version, changedAt: Date.now() } });
    return null;
  }
});

// One bounded transaction avoids leaving an account partly decrypted.
async function reversal(ctx: QueryCtx, hash: string) {
  const p = await migrating(ctx, hash);
  if (!p.journalReady || !p.authUserId) throw Error("Journal unavailable");
  requireWritingConsent(p);
  const entries = [];
  let size = 0;
  for (const kind of ["sessions", "drafts", "checkins", "personalEntries", "memoryVerses", "bibleBookmarks"] as const) {
    for await (const row of ctx.db.query(kind).withIndex("by_private_version", q => q.eq("profileId", p._id))) {
      if (row.privateVersion !== 1) throw Error("Incomplete journal");
      const entry = { kind, id: row._id, body: "answers" in row ? row.sealedStudy || "" : row.note || "",
        review: "reviewNote" in row ? row.reviewNote || "" : "" };
      size += JSON.stringify(entry).length;
      if (size > 3000000 || entries.length >= 1000) throw Error("Journal too large to decrypt in one operation");
      entries.push(entry);
    }
  }
  const legacy = (p.bibleReaderState?.bookmarks ?? []).map(b => b.note || "");
  return { p, entries, legacy, revision: digest({ entries, legacy }) };
}

export const previewDisable = query({
  args: { verifier: v.string() }, returns: v.any(),
  handler: async (ctx, args) => {
    const { entries, legacy, revision } = await reversal(ctx, args.verifier);
    return { entries, legacy, revision };
  }
});

const verifiedCredential = v.object({
  profile: v.id("profiles"), binding: v.string(), registrationRecord: v.string(), secret: v.string()
});

async function commitDisable(ctx: MutationCtx, args: Infer<typeof restoredWriting>, verified?: Infer<typeof verifiedCredential>) {
  const { p, entries, legacy, revision } = await reversal(ctx, args.verifier);
  const login = p.privateLogin;
  if (login) {
    const account = await ctx.db.query("authAccounts").withIndex("userIdAndProvider", q =>
      q.eq("userId", p.authUserId!).eq("provider", "password")).unique();
    if (!account?.secret) throw Error("Account unavailable");
    const binding = digest([account._id, account.providerAccountId, account.secret]);
    // A completed account recovery leaves an obsolete binding. Never overwrite
    // that newer password with a confirmation from an earlier session.
    if (binding === login.binding) {
      if (!verified || verified.profile !== p._id || verified.binding !== binding ||
          verified.registrationRecord !== login.registrationRecord || !account.emailVerified ||
          process.env.PRIVATE_LOGIN_PILOT !== "enabled") throw Error("Confirm your current account password");
      if (login.primary) await ctx.db.patch(account._id, { secret: verified.secret });
    } else if (verified) throw Error("Account changed");
  } else if (verified) throw Error("Account changed");
  if (revision !== args.revision || entries.length !== args.restored.length || legacy.length !== args.legacy.length)
    throw Error("Journal changed. Try again.");
  function restoredNote(previous: string, value: string) {
    if (!!previous !== !!value) throw Error("Incomplete note");
    return value;
  }
  for (const [i, entry] of entries.entries()) {
    const { body, review } = args.restored[i];
    if (entry.kind === "sessions" || entry.kind === "drafts") {
      const content = JSON.parse(body);
      if (!Array.isArray(content?.answers)) throw Error("Incomplete study");
      // Only restore writing fields. The schema validates nested answer and markup shapes.
      const fields = { privateVersion: undefined, sealedStudy: undefined, answers: content.answers,
        methodState: content.methodState, passageMarkups: content.passageMarkups, shareNote: content.shareNote };
      if (entry.kind === "sessions") {
        await ctx.db.patch(entry.id, { ...fields, coachingMoments: content.coachingMoments,
          reviewNote: restoredNote(entry.review, review) || undefined });
      } else await ctx.db.patch(entry.id, { ...fields, passageText: content.passageText });
    } else {
      const note = restoredNote(entry.body, body);
      if (entry.kind === "personalEntries") parsePersonalWriting(note);
      await ctx.db.patch(entry.id, { privateVersion: undefined, note: entry.kind === "checkins" || entry.kind === "personalEntries" ? note : note || undefined });
    }
  }
  const bookmarks = p.bibleReaderState?.bookmarks?.map((b, i) => ({ ...b, note: restoredNote(legacy[i], args.legacy[i]) || undefined }));
  await recordJournalChange(ctx, "disabled");
  await ctx.db.patch(p._id, { privateLogin: undefined, pendingPasswordReplacement: undefined, journalVerifier: undefined, journalReady: undefined, legacyNotesSealed: undefined,
    ...(bookmarks ? { bibleReaderState: { ...p.bibleReaderState!, bookmarks } } : {}) });
  return null;
}

export const disable = mutation({
  args: restoredWriting.fields,
  returns: v.null(),
  handler: (ctx, args) => commitDisable(ctx, args)
});

export const disableWithCredential = internalMutation({
  args: { writing: restoredWriting, verified: verifiedCredential },
  returns: v.null(),
  handler: (ctx, { writing, verified }) => commitDisable(ctx, writing, verified)
});

const personalTarget = v.object({ entryId: v.id("personalEntries"), revision: v.number() });

async function currentPersonalEntry(ctx: MutationCtx, profileId: Id<"profiles">, target: Infer<typeof personalTarget>) {
  const row = await ctx.db.get(target.entryId);
  if (!row || row.profileId !== profileId || row.revision !== target.revision) return null;
  return row;
}

export const savePersonalEntry = mutation({
  args: { ...consentProfile, journalVersion: v.optional(v.literal(1)), note: v.string(), target: v.optional(personalTarget) },
  returns: v.union(v.id("personalEntries"), v.null()),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    requireWritingConsent(profile);
    requireWriteVersion(profile, args.journalVersion);
    if (!profile.journalVerifier) {
      if (args.note.length > personalEnvelopeLimit) throw Error("Personal entry too large");
      parsePersonalWriting(args.note);
    }
    const note = privateNote(!!profile.journalVerifier, args.note, personalEnvelopeLimit);
    if (!note) throw Error("Missing personal entry");
    const fields = { note, privateVersion: profile.journalVerifier ? 1 as const : undefined, updatedAt: Date.now() };
    if (args.target) {
      const row = await currentPersonalEntry(ctx, args.profileId, args.target);
      if (!row) return null;
      await ctx.db.patch(row._id, { ...fields, revision: row.revision + 1 });
      return row._id;
    }
    const recent = await ctx.db.query("personalEntries").withIndex("by_profile", q => q.eq("profileId", args.profileId)).order("desc").take(30);
    await enforceRecentLimit(ctx, args.profileId, recent, "createdAt", { max: 30, windowMs: 60000, label: "Personal entry" });
    return ctx.db.insert("personalEntries", { ...fields, profileId: args.profileId, createdAt: fields.updatedAt, revision: 1 });
  }
});

export const deletePersonalEntry = mutation({
  args: { ...consentProfile, target: personalTarget },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const row = await currentPersonalEntry(ctx, args.profileId, args.target);
    if (!row) return false;
    await ctx.db.delete(row._id);
    return true;
  }
});
