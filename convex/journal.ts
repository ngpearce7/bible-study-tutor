import { studyFits } from "../data/journalFormat";
import { authorizeProfileAccess } from "./profileAccess";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { getAuthUserId } from "@convex-dev/auth/server";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assertProfileCanWrite } from "./security";
import { ciphertext, privateNote, journalPilot } from "./privateFields";

async function owner(ctx: QueryCtx) {
  const id = await getAuthUserId(ctx);
  if (!id) return null;
  const profile = await ctx.db.query("profiles").withIndex("by_auth_user_id", q => q.eq("authUserId", id)).first();
  return profile && journalPilot(profile) ? profile : null;
}
export const status = query({
  args: {},
  returns: v.union(v.null(), v.object({ profile: v.id("profiles"), verifier: v.string(), ready: v.boolean() })),
  handler: async ctx => {
    const p = await owner(ctx);
    return p ? { profile: p._id, verifier: p.journalVerifier || "", ready: !!p.journalReady } : null;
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
    await ctx.db.patch(p._id, { journalCheck: undefined, journalVerifier: args.verifier, journalReady: false });
    return null;
  }
});

// Only the first outstanding record can be replaced. Re-read it transactionally
// so concurrent edits, deletions and another device's progress cannot be lost.
async function pending(ctx: QueryCtx, p: Doc<"profiles">) {
  if (!p.legacyNotesSealed && p.bibleReaderState?.bookmarks?.length) {
    return { kind: "legacy" as const, row: p.bibleReaderState.bookmarks };
  }
  for (const kind of ["sessions", "drafts", "checkins", "memoryVerses", "bibleBookmarks"] as const) {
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
      if (!p.journalReady) await ctx.db.patch(p._id, { journalReady: true });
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
      const limit = item.kind === "checkins" ? 4000 : item.kind === "memoryVerses" ? 2000 : 1200;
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
    if (!journalPilot(profile)) throw Error("Unauthorized");
    return profile.writingConsent?.version === WRITING_CONSENT_VERSION ? profile.writingConsent.allowed : null;
  }
});
export const setWritingConsent = mutation({
  args: { ...consentProfile, allowed: v.boolean(), version: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    if (!journalPilot(profile)) throw Error("Unauthorized");
    if (args.version !== WRITING_CONSENT_VERSION) throw Error("Refresh the app to review the latest writing notice.");
    if (args.allowed) assertProfileCanWrite(profile);
    await ctx.db.patch(profile._id, { writingConsent: { allowed: args.allowed, version: args.version, changedAt: Date.now() } });
    return null;
  }
});
