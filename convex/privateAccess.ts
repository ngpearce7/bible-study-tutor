import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { internalMutation, internalQuery, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { isAdminUserId } from "./profileAccess";
import { assertProfileCanWrite } from "./security";
import type { Doc, Id } from "./_generated/dataModel";

// Password linking requires a verified password account.
// Existing recovery-key access does not depend on these flags.
async function eligible(ctx: QueryCtx, user: Id<"users"> | null) {
  if (!user || process.env.PRIVATE_LOGIN_PILOT !== "enabled") throw Error("Unavailable");
  const profile = await ctx.db.query("profiles").withIndex("by_auth_user_id", q => q.eq("authUserId", user)).unique();
  const account = await ctx.db.query("authAccounts").withIndex("userIdAndProvider", q =>
    q.eq("userId", user).eq("provider", "password")).unique();
  if (!profile || profile.suspendedAt || !account?.emailVerified || !account.secret) throw Error("Unavailable");
  const binding = bytesToHex(sha256(JSON.stringify([account._id, account.providerAccountId, account.secret])));
  return { profile, account, binding };
}
async function lookup(ctx: QueryCtx, email: string) {
  const account = await ctx.db.query("authAccounts").withIndex("providerAndAccountId", q =>
    q.eq("provider", "password").eq("providerAccountId", email)).unique();
  const owner = await eligible(ctx, account?.userId ?? null);
  if (!owner.profile.journalVerifier || owner.profile.privateLogin?.binding !== owner.binding) throw Error("Unavailable");
  return owner;
}
export const access = internalQuery({
  args: {}, handler: async ctx => {
    const { profile, account, binding } = await eligible(ctx, await getAuthUserId(ctx));
    return { profile: profile._id, email: account.providerAccountId, binding };
  }
});
export const install = internalMutation({
  args: { profile: v.id("profiles"), binding: v.string(), registrationRecord: v.string(), envelope: v.string(), verifier: v.string(), enable: v.optional(v.boolean()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { profile, binding } = await eligible(ctx, await getAuthUserId(ctx));
    assertProfileCanWrite(profile);
    if (args.enable) {
      if (profile.journalVerifier || profile.journalCheck?.table !== "done") throw Error("Check saved writing again.");
    } else if (!profile.journalReady || profile.journalVerifier !== args.verifier) throw Error("Journal changed");
    if (args.profile !== profile._id || args.binding !== binding || !/^[a-f0-9]{64}$/.test(args.verifier) ||
        !/^[a-zA-Z0-9_-]{256}$/.test(args.registrationRecord) || !/^bst1\.[A-Za-z0-9+/=]{140,150}$/.test(args.envelope)) throw Error("Invalid enrolment");
    // Persist the password-wrapped key and start migration together. Keep the
    // ordinary credential intact for clients without web private sign-in.
    await ctx.db.patch(profile._id, {
      ...(args.enable ? { recommendJournalSetup: undefined, journalCheck: undefined,
        journalVerifier: args.verifier, journalReady: false } : {}),
      privateLogin: { binding, envelope: args.envelope, registrationRecord: args.registrationRecord }
    });
    return null;
  }
});
export const envelope = query({
  args: {}, handler: async ctx => {
    const { profile, binding } = await eligible(ctx, await getAuthUserId(ctx));
    if (!profile.journalVerifier || binding !== profile.privateLogin?.binding) throw Error("Unavailable");
    return { envelope: profile.privateLogin.envelope, verifier: profile.journalVerifier };
  }
});
async function reserveAttempt(ctx: MutationCtx, profile: Doc<"profiles">) {
  const record = profile.privateLogin!;
  const now = Date.now();
  const attempts = (record.attempts ?? []).filter(t => t > now - 60000);
  if (attempts.length >= 8) throw Error("Try later");
  await ctx.db.patch(profile._id, { privateLogin: { ...record, attempts: [...attempts, now] } });
  return record;
}

// Use the same attempt budget as sign-in, scoped to the authenticated account.
export const reserveDisable = internalMutation({
  args: { verifier: v.string() },
  returns: v.object({ profile: v.id("profiles"), binding: v.string(), registrationRecord: v.string() }),
  handler: async (ctx, { verifier }) => {
    const { profile, binding } = await eligible(ctx, await getAuthUserId(ctx));
    if (!profile.journalReady || !verifier || profile.journalVerifier !== verifier ||
        !profile.privateLogin || profile.privateLogin.binding !== binding) throw Error("Account changed");
    const record = await reserveAttempt(ctx, profile);
    return { profile: profile._id, binding, registrationRecord: record.registrationRecord };
  }
});

export const reserve = internalMutation({
  args: { email: v.string() }, handler: async (ctx, {email}) => {
    const { profile } = await lookup(ctx, email);
    const record = await reserveAttempt(ctx, profile);
    return { profile: profile._id, registrationRecord: record.registrationRecord };
  }
});
export const issue = internalMutation({
  args: { email: v.string(), challenge: v.string(), state: v.string(), registrationRecord: v.string() },
  handler: async (ctx, args) => {
    const { profile } = await lookup(ctx, args.email);
    const record = profile.privateLogin!;
    if (record.registrationRecord !== args.registrationRecord) throw Error("Try again");
    const requests = (record.requests ?? []).filter(r => r.expires > Date.now()).slice(-7);
    requests.push({ challenge: args.challenge, state: args.state, expires: Date.now() + 60000 });
    await ctx.db.patch(profile._id, { privateLogin: { ...record, requests } });
  }
});
export const consume = internalMutation({
  args: { email: v.string(), challenge: v.string() }, handler: async (ctx, args) => {
    const { profile, account } = await lookup(ctx, args.email);
    const record = profile.privateLogin!;
    const request = record.requests?.find(r => r.challenge === args.challenge && r.expires > Date.now());
    if (!request) throw Error("Expired login");
    await ctx.db.patch(profile._id, { privateLogin: { ...record, requests: record.requests!.filter(r => r !== request) } });
    return { userId: account.userId, profile: profile._id, state: request.state };
  }
});

// The public form needs only the protocol choice before sending a password.
// A disabled pilot still routes a converted account away from plaintext login.
export const usesPrivatePassword = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    if (email.length > 254) return false;
    const account = await ctx.db.query("authAccounts").withIndex("providerAndAccountId", q =>
      q.eq("provider", "password").eq("providerAccountId", email.trim().toLowerCase())).unique();
    if (!account?.secret) return false;
    const profile = await ctx.db.query("profiles").withIndex("by_auth_user_id", q => q.eq("authUserId", account.userId)).unique();
    return !!profile?.privateLogin && (profile.privateLogin.primary || (process.env.PRIVATE_LOGIN_PILOT === "enabled" && !!process.env.OPAQUE_SERVER_SETUP)) && profile.privateLogin.binding ===
      bytesToHex(sha256(JSON.stringify([account._id, account.providerAccountId, account.secret])));
  }
});

// Only legacy preview clients ever retired a standard sign-in credential.
// Do not expand those endpoints when opening password linking to everyone.
async function legacyReplacementOwner(ctx: QueryCtx) {
  const id = await getAuthUserId(ctx);
  if (!id || !isAdminUserId(id) || process.env.JOURNAL_PILOT_USER_ID !== id) throw Error("Unavailable");
  return eligible(ctx, id);
}

export const stageReplacement = internalMutation({
  args: { binding: v.string(), verifier: v.string(), envelope: v.string(), registrationRecord: v.string(), challenge: v.string(), state: v.string() },
  handler: async (ctx, args) => {
    const { profile, binding } = await legacyReplacementOwner(ctx);
    if (binding !== args.binding || !profile.journalReady || profile.journalVerifier !== args.verifier ||
        !/^[a-zA-Z0-9_-]{256}$/.test(args.registrationRecord) || !/^bst1\.[A-Za-z0-9+/=]{140,150}$/.test(args.envelope)) throw Error("Invalid replacement");
    await ctx.db.patch(profile._id, { pendingPasswordReplacement: { ...args, expires: Date.now() + 120000 } });
  }
});

export const pendingReplacement = internalQuery({
  args: { challenge: v.string() },
  handler: async (ctx, { challenge }) => {
    const { profile, binding } = await legacyReplacementOwner(ctx);
    const pending = profile.pendingPasswordReplacement;
    if (!pending || pending.binding !== binding || pending.challenge !== challenge || pending.expires <= Date.now()) throw Error("Start again");
    return { profile: profile._id, state: pending.state };
  }
});

export const commitReplacement = internalMutation({
  args: { challenge: v.string(), retiredSecret: v.string() },
  handler: async (ctx, { challenge, retiredSecret }) => {
    const { profile, account, binding } = await legacyReplacementOwner(ctx);
    const pending = profile.pendingPasswordReplacement;
    if (!pending || pending.binding !== binding || pending.challenge !== challenge || pending.expires <= Date.now() ||
        !profile.journalReady || profile.journalVerifier !== pending.verifier) throw Error("Start again");
    const nextBinding = bytesToHex(sha256(JSON.stringify([account._id, account.providerAccountId, retiredSecret])));
    await ctx.db.patch(account._id, { secret: retiredSecret });
    await ctx.db.patch(profile._id, { pendingPasswordReplacement: undefined, privateLogin: {
      primary: true, binding: nextBinding, registrationRecord: pending.registrationRecord, envelope: pending.envelope
    } });
  }
});
