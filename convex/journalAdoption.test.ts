/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";

const modules = import.meta.glob("./**/*.ts");
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

async function fixture() {
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse("2026-12-31T22:00:00Z"));
  const db = convexTest(schema, modules);
  const id = await db.run(ctx => ctx.db.insert("users", {}));
  vi.stubEnv("ADMIN_USER_IDS", id);
  const admin = db.withIdentity({ subject: id + "|admin" });
  const scan = async () => {
    await db.mutation(internal.insights.snapshotJournalAdoption, {});
    await db.finishAllScheduledFunctions(() => vi.runAllTimers());
    return (await admin.query(api.insights.journalAdoption, {}))!.rows;
  };
  return { db, admin, scan };
}

test("admin snapshots count every page, exclude guests and stale links, and expose aggregates only", async () => {
  const { db, admin, scan } = await fixture();
  const credentials = await db.run(async ctx => {
    const props = { displayName: "Private name", clientKey: "secret", createdAt: 1, updatedAt: 1 };
    await ctx.db.insert("profiles", props);
    for (let n = 0; n < 101; n++) {
      const authUserId = await ctx.db.insert("users", {});
      await ctx.db.insert("profiles", { ...props, authUserId, ...(n === 0 ? { journalVerifier: "unfinished" } : {}) });
    }
    const userId = await ctx.db.insert("users", {});
    const email = "owner@example.invalid";
    const accountId = await ctx.db.insert("authAccounts", { userId, provider: "password", providerAccountId: email, emailVerified: email, secret: "hash" });
    const binding = bytesToHex(sha256(JSON.stringify([accountId, email, "hash"])));
    await ctx.db.insert("profiles", { ...props, authUserId: userId, journalReady: true, journalVerifier: "private",
      privateLogin: { binding, registrationRecord: "private", envelope: "private" },
      writingConsent: { allowed: true, version: WRITING_CONSENT_VERSION, changedAt: 1 } });
    return { userId, accountId };
  });
  const reader = db.withIdentity({ subject: credentials.userId + "|session" });
  await expect(reader.mutation(api.insights.refreshJournalAdoption, {})).rejects.toThrow("Unauthorized");
  expect(await reader.query(api.insights.journalAdoption, {})).toBeNull();
  expect(await db.query(api.insights.journalAdoption, {})).toBeNull();
  await admin.mutation(api.insights.refreshJournalAdoption, {});
  await db.finishAllScheduledFunctions(() => vi.runAllTimers());
  const result = await admin.query(api.insights.journalAdoption, {});
  expect(result?.rows[0].snapshot).toEqual({ accounts: 102, enabled: 1, pending: 1, passwordLinked: 1, writingSync: 1 });
  expect(JSON.stringify(result)).not.toMatch(/private|secret|example.invalid|envelope|Verifier|userId|profileId/i);
  await db.run(ctx => ctx.db.patch(credentials.accountId, { secret: "reset" }));
  expect((await scan())[0].snapshot?.passwordLinked).toBe(0);
});

test("completed changes are counted once per transition and signup adoption once per account", async () => {
  const { db, scan } = await fixture();
  const clientKey = "guest-device-encryption";
  const profile = await db.mutation(api.study.ensureProfile, { clientKey });
  const user = await db.run(ctx => ctx.db.insert("users", {}));
  const owner = db.withIdentity({ subject: user + "|session" });
  for (let i = 0; i < 2; i++) expect(await owner.mutation(api.study.ensureProfile, { clientKey })).toBe(profile);
  await owner.mutation(api.journal.setWritingConsent, { profileId: profile, version: WRITING_CONSENT_VERSION, allowed: true });
  const verifier = "a".repeat(64);
  const begin = async () => {
    await owner.mutation(api.journal.checkStudies, { profile });
    await owner.mutation(api.journal.checkStudies, { profile });
    await owner.mutation(api.journal.enable, { profile, verifier });
  };
  const finish = () => owner.mutation(api.journal.replace, { verifier, revision: "" });
  await begin();
  expect((await scan())[0]).toMatchObject({ signups: 1, activations: 0, snapshot: { enabled: 0, pending: 1 } });
  await finish();
  await finish();
  const { revision } = await owner.query(api.journal.previewDisable, { verifier });
  const restore = { verifier, revision, legacy: [], restored: [] };
  await owner.mutation(api.journal.disable, restore);
  await expect(owner.mutation(api.journal.disable, restore)).rejects.toThrow();
  await begin();
  await finish();
  expect(await scan()).toMatchObject([{ day: "2026-12-31", signups: 1, activations: 2, deactivations: 1, signupActivations: 1, snapshot: { enabled: 1, pending: 0 } }]);
  vi.setSystemTime(Date.parse("2027-01-01T10:00:00Z"));
  expect(await scan()).toMatchObject([{ activations: 2 }, { day: "2027-01-01", signups: 0, activations: 0, snapshot: { enabled: 1 } }]);
});
