"use node";
import { client, ready } from "@serenity-kit/opaque";
import { restoredWriting } from "./privateFields";
import { passwordCrypto } from "./passwordCrypto";
import { randomBytes } from "node:crypto";
import { v } from "convex/values";
import { retrieveAccount } from "@convex-dev/auth/server";
import { action, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { registrationResponse, startLogin, verifyLogin } from "../data/privateLoginServer";

function setup() {
  if (!process.env.OPAQUE_SERVER_SETUP || process.env.PRIVATE_LOGIN_PILOT !== "enabled") throw Error("Private sign-in unavailable");
  return process.env.OPAQUE_SERVER_SETUP;
}
export const register = action({
  args: { request: v.string() },
  handler: async (ctx, { request }): Promise<string> => {
    const { profile } = await ctx.runQuery(internal.privateAccess.access, {});
    if (request.length > 256) throw Error("Invalid request");
    return registrationResponse(setup(), profile, request);
  }
});
export const install = action({
  args: { currentPassword: v.string(), registrationRecord: v.string(), verifier: v.string(), envelope: v.string(), enable: v.optional(v.boolean()) },
  returns: v.null(),
  handler: async (ctx, { currentPassword, ...record }): Promise<null> => {
    setup();
    const { email, profile, binding } = await ctx.runQuery(internal.privateAccess.access, {});
    if (!currentPassword || currentPassword.length > 200) throw Error("Current password required");
    const result = await retrieveAccount(ctx, { provider: "password", account: { id: email, secret: currentPassword } });
    if (!result || result.account.providerAccountId !== email) throw Error("Invalid credentials");
    return ctx.runMutation(internal.privateAccess.install, { ...record, profile, binding });
  }
});
export const start = action({
  args: { email: v.string(), request: v.string() },
  handler: async (ctx, { email, request }): Promise<{ profile: string; challenge: string; loginResponse: string }> => {
    const config = setup();
    if (email.length > 254 || request.length > 512) throw Error("Invalid credentials");
    const { profile, registrationRecord } = await ctx.runMutation(internal.privateAccess.reserve, { email });
    const { loginResponse, serverLoginState } = await startLogin(config, profile, registrationRecord, request);
    const challenge = randomBytes(32).toString("hex");
    await ctx.runMutation(internal.privateAccess.issue, { email, challenge, state: serverLoginState, registrationRecord });
    return { profile, challenge, loginResponse };
  }
});
export const finish = internalAction({
  args: { email: v.string(), challenge: v.string(), proof: v.string() },
  handler: async (ctx, { email, challenge, proof }): Promise<Id<"users">> => {
    setup();
    if (challenge.length !== 64 || proof.length > 128) throw Error("Invalid credentials");
    const { profile, state, userId } = await ctx.runMutation(internal.privateAccess.consume, { email, challenge });
    await verifyLogin(profile, state, proof);
    return userId;
  }
});

export const prepareReplacement = action({
  args: { currentPassword: v.string(), request: v.string(), registrationRecord: v.string(), verifier: v.string(), envelope: v.string() },
  handler: async (ctx, { currentPassword, request, ...record }): Promise<{ profile: string; challenge: string; loginResponse: string }> => {
    const config = setup();
    const { email, profile, binding } = await ctx.runQuery(internal.privateAccess.access, {});
    if (!currentPassword || currentPassword.length > 200 || request.length > 512 || record.registrationRecord.length !== 256) throw Error("Invalid request");
    const original = await retrieveAccount(ctx, { provider: "password", account: { id: email, secret: currentPassword } });
    if (!original || original.account.providerAccountId !== email) throw Error("Invalid current password");
    const { loginResponse, serverLoginState } = await startLogin(config, profile, record.registrationRecord, request);
    const challenge = randomBytes(32).toString("hex");
    await ctx.runMutation(internal.privateAccess.stageReplacement, { binding, ...record, challenge, state: serverLoginState });
    return { profile, challenge, loginResponse };
  }
});

export const replacePassword = action({
  args: { challenge: v.string(), proof: v.string() },
  handler: async (ctx, { challenge, proof }): Promise<void> => {
    setup();
    if (challenge.length !== 64 || proof.length > 128) throw Error("Invalid request");
    const { profile, state } = await ctx.runQuery(internal.privateAccess.pendingReplacement, { challenge });
    await verifyLogin(profile, state, proof);
    // Account recovery can replace this unreachable legacy credential. Its value
    // is independent of both the user's new password and the journal key.
    const retiredSecret = await passwordCrypto.hashSecret(randomBytes(48).toString("hex"));
    await ctx.runMutation(internal.privateAccess.commitReplacement, { challenge, retiredSecret });
  }
});

// This explicit return to ordinary password sign-in is the only place a
// linked password is converted to a standard credential. Never trust a hash
// supplied by the browser or pass the password to a database mutation.
export const disableJournal = action({
  args: { currentPassword: v.string(), writing: restoredWriting },
  returns: v.null(),
  handler: async (ctx, { currentPassword, writing }): Promise<null> => {
    const config = setup();
    if (!currentPassword || currentPassword.length > 200) throw Error("Invalid credentials");
    const record = await ctx.runMutation(internal.privateAccess.reserveDisable, { verifier: writing.verifier });
    await ready;
    const { clientLoginState, startLoginRequest } = client.startLogin({ password: currentPassword });
    const { loginResponse, serverLoginState } = await startLogin(config, record.profile, record.registrationRecord, startLoginRequest);
    const result = client.finishLogin({
      clientLoginState, loginResponse, password: currentPassword, identifiers: { client: record.profile }
    });
    if (!result) throw Error("Invalid credentials");
    await verifyLogin(record.profile, serverLoginState, result.finishLoginRequest);
    const secret = await passwordCrypto.hashSecret(currentPassword);
    return ctx.runMutation(internal.journal.disableWithCredential, { writing, verified: { ...record, secret } });
  }
});
