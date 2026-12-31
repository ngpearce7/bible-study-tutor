/// <reference types="vite/client" />
// @vitest-environment node
import { generateKeyPairSync } from "node:crypto";
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { ready, server } from "@serenity-kit/opaque";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { newKey, verifier } from "../data/journalCrypto";
import { migrationWrite, decryptRead, restoreWriting } from "../data/journalFields";
import { prepareEnrollment, privateLogin } from "../data/privateLogin";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { passwordCrypto } from "./passwordCrypto";

afterEach(() => vi.unstubAllEnvs());
const modules = import.meta.glob("./**/*.ts");
test("private sign-in migrates a real draft, authenticates a fresh client and rejects replay and outsiders", async () => {
  await ready;
  const t = convexTest(schema, modules);
  const email = "synthetic@example.invalid", password = "new-synthetic-password", currentPassword = "legacy-synthetic";
  const secret = await passwordCrypto.hashSecret(currentPassword);
  const user = await t.run(ctx => ctx.db.insert("users", { email }));
  const account = await t.run(ctx => ctx.db.insert("authAccounts", { provider: "password", providerAccountId: email, userId: user, secret, emailVerified: email }));
  const outsider = await t.run(ctx => ctx.db.insert("users", {}));
  const other = t.withIdentity({ subject: outsider + "|other" });
  const admin = t.withIdentity({ subject: user + "|browser" });
  vi.stubEnv("OPAQUE_SERVER_SETUP", server.createSetup());
  const profile = await admin.mutation(api.study.ensureProfile, { clientKey: "synthetic-device" });
  await admin.mutation(api.journal.setWritingConsent, { profileId: profile, allowed: true, version: WRITING_CONSENT_VERSION });
  const key = { profile, code: newKey() };
  const proof = { verifier: verifier(key.code, profile) };
  const draftId = await admin.mutation(api.study.saveDraft, { profileId: profile, passage: "John 1", methodId: "soap",
    methodName: "SOAP", stepIndex: 0, answers: [{ stepTitle: "Prayer", answer: "Synthetic test draft" }] });
  if (typeof draftId !== "string") throw Error("Legacy draft save must return an ID");
  await admin.mutation(api.journal.checkStudies, { profile });
  await admin.mutation(api.journal.checkStudies, { profile });
  await admin.mutation(api.journal.enable, { profile, ...proof });
  for (let n = 0; n < 3; n++) {
    const item = await admin.query(api.journal.next, proof);
    if (await admin.mutation(api.journal.replace, { ...proof, ...migrationWrite(key, item, proof.verifier) })) break;
  }
  await expect(admin.query(internal.privateAccess.access)).rejects.toThrow();
  vi.stubEnv("PRIVATE_LOGIN_PILOT", "enabled");
  expect((await admin.query(api.journal.status))?.privateSignIn).toBe(false);
  await expect(other.query(internal.privateAccess.access)).rejects.toThrow();
  const { record } = await prepareEnrollment(profile, password, request => admin.action(api.privateAuth.register, { request }), { ...proof, code: key.code });
  const access = await admin.query(internal.privateAccess.access);
  await admin.mutation(internal.privateAccess.install, { profile, binding: access.binding, ...record });
  expect((await admin.query(api.journal.status))?.privateSignIn).toBe(true);
  await expect(other.query(api.privateAccess.envelope)).rejects.toThrow();
  await expect(t.query(api.privateAccess.envelope)).rejects.toThrow();
  let replay = { email, challenge: "", proof: "" };
  const login = (password: string) => privateLogin(password, {
    start: request => t.action(api.privateAuth.start, { request, email }),
    async finish(challenge, proof) {
      replay = { email, challenge, proof };
      const id = await t.action(internal.privateAuth.finish, replay);
      expect(id).toBe(user);
      return t.withIdentity({ subject: id + "|new" }).query(api.privateAccess.envelope);
    }
  });
  await expect(login("incorrect")).rejects.toThrow();
  const fresh = await login(password);
  await expect(t.action(internal.privateAuth.finish, replay)).rejects.toThrow();
  const row = await t.run(ctx => ctx.db.get(draftId));
  expect(JSON.stringify(row)).not.toContain("Synthetic test draft");
  expect(decryptRead(fresh, "study:draftForPassage", row).answers[0].answer).toBe("Synthetic test draft");
  const challenge = "a".repeat(64);
  let proofOfPassword = "";
  await expect(admin.query(internal.privateAccess.pendingReplacement, { challenge })).rejects.toThrow("Unavailable");
  vi.stubEnv("ADMIN_USER_IDS", user);
  vi.stubEnv("JOURNAL_PILOT_USER_ID", user);
  const replacement = "another-private-password";
  const next = await prepareEnrollment(profile, replacement, request => admin.action(api.privateAuth.register, { request }), { ...proof, code: key.code });
  const recovered = await privateLogin(replacement, {
    async start(request) {
      const response = server.startLogin({ serverSetup: process.env.OPAQUE_SERVER_SETUP!, userIdentifier: profile,
        registrationRecord: next.record.registrationRecord, startLoginRequest: request, identifiers: { client: profile } });
      await admin.mutation(internal.privateAccess.stageReplacement, { binding: access.binding, ...next.record, challenge, state: response.serverLoginState });
      return { profile, challenge, loginResponse: response.loginResponse };
    },
    async finish(_, proof) { proofOfPassword = proof; return next.record; }
  });
  expect(recovered).toEqual(key);
  await expect(other.action(api.privateAuth.replacePassword, { challenge, proof: proofOfPassword })).rejects.toThrow();
  await expect(admin.action(api.privateAuth.replacePassword, { challenge, proof: "invalid" })).rejects.toThrow();
  expect((await t.run(ctx => ctx.db.get(account)))?.secret).toBe(secret);
  await admin.action(api.privateAuth.replacePassword, { challenge, proof: proofOfPassword });
  await expect(admin.action(api.privateAuth.replacePassword, { challenge, proof: proofOfPassword })).rejects.toThrow();
  const retired = (await t.run(ctx => ctx.db.get(account)))!.secret!;
  expect(await passwordCrypto.verifySecret(currentPassword, retired)).toBe(false);
  expect(await t.query(api.privateAccess.usesPrivatePassword, { email })).toBe(true);
  expect(await t.query(api.privateAccess.usesPrivatePassword, { email: "other@example.invalid" })).toBe(false);
  expect(await login(replacement)).toEqual(key);
  await expect(login(password)).rejects.toThrow();
  expect(await t.run(ctx => ctx.db.get(draftId))).toEqual(row);
  const snapshot = await admin.query(api.journal.previewDisable, proof);
  const writing = restoreWriting(key, proof.verifier, snapshot);
  const disable = { currentPassword: replacement, writing };
  await expect(admin.mutation(api.journal.disable, writing)).rejects.toThrow("current account password");
  await expect(other.action(api.privateAuth.disableJournal, disable)).rejects.toThrow();
  await expect(t.action(api.privateAuth.disableJournal, disable)).rejects.toThrow();
  await expect(admin.action(api.privateAuth.disableJournal, { ...disable, currentPassword })).rejects.toThrow("Invalid credentials");
  await expect(admin.action(api.privateAuth.disableJournal, { ...disable, writing: { ...writing, revision: "stale" } })).rejects.toThrow("Journal changed");
  expect((await t.run(ctx => ctx.db.get(account)))?.secret).toBe(retired);
  expect(await t.run(ctx => ctx.db.get(draftId))).toEqual(row);
  const verified = await admin.mutation(internal.privateAccess.reserveDisable, proof);
  await t.run(ctx => ctx.db.patch(account, { secret: "changed" }));
  expect(await t.query(api.privateAccess.usesPrivatePassword, { email })).toBe(false);
  expect((await admin.query(api.journal.status))?.privateSignIn).toBe(false);
  await expect(login(password)).rejects.toThrow();
  expect(await t.run(ctx => ctx.db.get(draftId))).toEqual(row);
  await expect(admin.mutation(internal.journal.disableWithCredential, {
    writing, verified: { ...verified, secret }
  })).rejects.toThrow("Account changed");
  expect((await t.run(ctx => ctx.db.get(account)))?.secret).toBe("changed");
  await t.run(ctx => ctx.db.patch(account, { secret: retired }));
  await admin.action(api.privateAuth.disableJournal, disable);
  expect(await t.query(api.privateAccess.usesPrivatePassword, { email })).toBe(false);
  expect((await admin.query(api.journal.status))?.verifier).toBe("");
  const restored = await t.run(ctx => ctx.db.get(draftId));
  expect(restored?.answers[0].answer).toBe("Synthetic test draft");
  expect(restored?.sealedStudy).toBeUndefined();
  await expect(admin.action(api.privateAuth.disableJournal, disable)).rejects.toThrow();
  await expect(login(replacement)).rejects.toThrow();
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  vi.stubEnv("JWT_PRIVATE_KEY", privateKey.export({ format: "pem", type: "pkcs8" }).toString());
  vi.stubEnv("CONVEX_SITE_URL", "https://example.invalid");
  const signIn = (password: string) => t.action(api.auth.signIn, {
    provider: "password", params: { flow: "signIn", email, password }
  });
  await expect(signIn(currentPassword)).rejects.toThrow();
  expect((await signIn(replacement)).tokens?.token).toBeTruthy();
}, 30000);

test("verified users link an existing password at setup and retain their standard credential", async () => {
  await ready;
  vi.stubEnv("OPAQUE_SERVER_SETUP", server.createSetup());
  vi.stubEnv("PRIVATE_LOGIN_PILOT", "enabled");
  const t = convexTest(schema, modules);
  const email = "ordinary@example.invalid", currentPassword = "8letters";
  const secret = await passwordCrypto.hashSecret(currentPassword);
  const user = await t.run(ctx => ctx.db.insert("users", { email }));
  const account = await t.run(ctx => ctx.db.insert("authAccounts", { provider: "password", providerAccountId: email, userId: user, secret, emailVerified: email }));
  const owner = t.withIdentity({ subject: user + "|web" });
  const profile = await owner.mutation(api.study.ensureProfile, { clientKey: "example-user-device" });
  expect(await owner.query(api.journal.status)).toMatchObject({ recommendSetup: true, privateSignIn: false });
  const code = newKey();
  const proof = { verifier: verifier(code, profile) };
  const { record } = await prepareEnrollment(profile, currentPassword, request => owner.action(api.privateAuth.register, { request }), { ...proof, code });
  await owner.mutation(api.journal.checkStudies, { profile });
  await owner.mutation(api.journal.checkStudies, { profile });
  const setup = { ...record, currentPassword, enable: true };
  await expect(owner.action(api.privateAuth.install, { ...setup, currentPassword: "incorrect" })).rejects.toThrow();
  expect((await owner.query(api.journal.status))?.verifier).toBe("");
  await owner.action(api.privateAuth.install, setup);
  await owner.mutation(api.journal.replace, { ...proof, ...migrationWrite({ profile, code }, null, proof.verifier) });
  expect(await owner.query(api.journal.status)).toEqual({ profile, ready: true, ...proof, privateSignIn: true, primaryPassword: false });
  expect(await t.query(api.privateAccess.usesPrivatePassword, { email })).toBe(true);
  const key = await privateLogin(currentPassword, {
    start: request => t.action(api.privateAuth.start, { request, email }),
    async finish(challenge, proof) {
      const id = await t.action(internal.privateAuth.finish, { email, challenge, proof });
      return t.withIdentity({ subject: id + "|other-device" }).query(api.privateAccess.envelope);
    }
  });
  expect(key).toEqual({ profile, code });
  await owner.mutation(api.journal.setWritingConsent, { profileId: profile, version: WRITING_CONSENT_VERSION, allowed: true });
  const writing = restoreWriting(key, proof.verifier, await owner.query(api.journal.previewDisable, proof));
  await expect(owner.mutation(api.journal.disable, writing)).rejects.toThrow("current account password");
  await owner.action(api.privateAuth.disableJournal, { writing, currentPassword });
  expect((await t.run(ctx => ctx.db.get(account)))?.secret).toBe(secret);
  expect(await t.query(api.privateAccess.usesPrivatePassword, { email })).toBe(false);
});
