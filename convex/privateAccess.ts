import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { internalMutation, internalQuery, query, type QueryCtx } from "./_generated/server";
import { isAdminUserId } from "./profileAccess";
import type { Id } from "./_generated/dataModel";

// First cohort only. Removing either flag stops enrolment and this sign-in route.
// Existing recovery-key access does not depend on these flags.
async function eligible(ctx: QueryCtx, user: Id<"users"> | null) {
  if (!user || !isAdminUserId(user) || process.env.JOURNAL_PILOT_USER_ID !== user ||
      process.env.PRIVATE_LOGIN_PILOT !== "enabled") throw Error("Unavailable");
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
  args: { profile: v.id("profiles"), binding: v.string(), registrationRecord: v.string(), envelope: v.string(), verifier: v.string() },
  handler: async (ctx, args) => {
    const { profile, binding } = await eligible(ctx, await getAuthUserId(ctx));
    if (args.profile !== profile._id || args.binding !== binding || !profile.journalReady ||
        !profile.journalVerifier || profile.journalVerifier !== args.verifier ||
        !/^[a-zA-Z0-9_-]{256}$/.test(args.registrationRecord) || !/^bst1\.[A-Za-z0-9+/=]{140,150}$/.test(args.envelope)) throw Error("Invalid enrolment");
    await ctx.db.patch(profile._id, { privateLogin: { binding, envelope: args.envelope, registrationRecord: args.registrationRecord } });
  }
});
export const envelope = query({
  args: {}, handler: async ctx => {
    const { profile, binding } = await eligible(ctx, await getAuthUserId(ctx));
    if (!profile.journalVerifier || binding !== profile.privateLogin?.binding) throw Error("Unavailable");
    return { envelope: profile.privateLogin.envelope, verifier: profile.journalVerifier };
  }
});
export const reserve = internalMutation({
  args: { email: v.string() }, handler: async (ctx, {email}) => {
    const { profile } = await lookup(ctx, email);
    const record = profile.privateLogin!;
    const now = Date.now();
    const attempts = (record.attempts ?? []).filter(t => t > now - 60000);
    if (attempts.length >= 8) throw Error("Try later");
    await ctx.db.patch(profile._id, { privateLogin: { ...record, attempts: [...attempts, now] } });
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
