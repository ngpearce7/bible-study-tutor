/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { newKey, normalizeKey, verifier } from "../data/journalCrypto";
import { decryptRead, migrationWrite } from "../data/journalFields";
import { api } from "./_generated/api";
import schema from "./schema";

afterEach(() => vi.unstubAllEnvs());
const modules = import.meta.glob("./**/*.ts");
async function fixture() {
  const db = convexTest(schema, modules);
  const user = await db.run(ctx => ctx.db.insert("users", {}));
  const device = (session: string) => db.withIdentity({ subject: user + "|" + session });
  const first = device("phone");
  const profile = await first.mutation(api.study.ensureProfile, { clientKey: "synthetic-device-one" });
  await first.mutation(api.journal.setWritingConsent, { profileId: profile, version: WRITING_CONSENT_VERSION, allowed: true });
  const code = newKey();
  const proof = { verifier: verifier(code, profile) };
  const check = () => first.mutation(api.journal.checkStudies, { profile });
  const enable = () => first.mutation(api.journal.enable, { profile, ...proof });
  const draft = (passage: string, text: string) => ({
    profileId: profile, passage, methodId: "soap", methodName: "SOAP", stepIndex: 0,
    answers: [{ stepTitle: "Prayer", answer: text }]
  });
  return { db, first, device, profile, code, proof, check, enable, draft };
}

test("preflight refuses oversized multilingual writing without changing the original or locking the user", async () => {
  const { db, first, profile, check, enable, draft } = await fixture();
  const answers = Array.from({ length: 20 }, (_, i) => ({ stepTitle: "Step " + i, answer: "祈".repeat(12000) }));
  const id = await first.mutation(api.study.saveDraft, { ...draft("John 1", ""), answers });
  if (typeof id !== "string") throw Error("Legacy draft save must return an ID");
  const before = await db.run(ctx => ctx.db.get(id));
  expect(await check()).toBe("continue");
  expect(await check()).toBe("oversized");
  await expect(enable()).rejects.toThrow("Check saved studies");
  expect(await first.query(api.journal.status)).toEqual({ profile, ready: false, verifier: "", recommendSetup: true });
  expect(await db.run(ctx => ctx.db.get(id))).toEqual(before);
  await first.mutation(api.study.saveDraft, draft("John 1", "Still editable"));
  expect(await check()).toBe("continue");
  expect(await check()).toBe("ready");
});

test("a save on another device invalidates a completed check, even on an empty account", async () => {
  const { first, device, check, enable, draft, proof } = await fixture();
  await expect(enable()).rejects.toThrow("Check saved studies");
  expect(await check()).toBe("continue");
  expect(await check()).toBe("ready");
  await device("desktop").mutation(api.study.saveDraft, draft("Job 1", "Late edit"));
  await expect(enable()).rejects.toThrow("Check saved studies");
  expect(await check()).toBe("continue");
  expect(await check()).toBe("ready");
  await enable();
  expect((await first.query(api.journal.next, proof))?.row).toMatchObject({ answers: [{ answer: "Late edit" }] });
});

test("a recovered key resumes across devices, retries are harmless and every record round-trips", async () => {
  const { db, first, device, profile, code, proof, check, enable, draft } = await fixture();
  const otherId = await db.run(ctx => ctx.db.insert("users", {}));
  const other = db.withIdentity({ subject: otherId + "|other" });
  const otherProfile = await other.mutation(api.study.ensureProfile, { clientKey: "other-synthetic-device" });
  await other.mutation(api.journal.setWritingConsent, { profileId: otherProfile, allowed: true, version: WRITING_CONSENT_VERSION });
  const otherDraft = await other.mutation(api.study.saveDraft, { ...draft("Luke 2", "Other account"), profileId: otherProfile });
  if (typeof otherDraft !== "string") throw Error("Legacy draft save must return an ID");
  const untouched = await db.run(ctx => ctx.db.get(otherDraft));
  await expect(other.mutation(api.journal.checkStudies, { profile })).rejects.toThrow();
  const originals = new Map<string, string>();
  for (let i = 0; i < 27; i++) {
    const text = "PRIVATE-CANARY-" + i + " 🙏\nΕἰρήνη שלום 祈り " + "a".repeat(i === 3 ? 11500 : 3);
    const id = await first.mutation(api.study.saveDraft, draft("Psalm " + (i + 1), text));
    if (typeof id !== "string") throw Error("Legacy draft save must return an ID");
    originals.set(id, text);
  }
  for (let i = 0; i < 5; i++) expect(await check()).toBe(i === 4 ? "ready" : "continue");
  await enable();
  const key = { profile, code };
  const item = await first.query(api.journal.next, proof);
  expect(() => migrationWrite({ profile, code: newKey() }, item, proof.verifier)).toThrow("key mismatch");
  await expect(first.mutation(api.journal.replace, { ...proof, revision: item!.revision, body: "truncated" })).rejects.toThrow();
  expect(await first.query(api.journal.next, proof)).toEqual(item);
  const replacement = { ...proof, ...migrationWrite(key, item, proof.verifier) };
  await first.mutation(api.journal.replace, replacement);
  // Simulate a lost acknowledgement followed by a replay from the original client.
  const second = device("fresh-install");
  const next = await second.query(api.journal.next, proof);
  await first.mutation(api.journal.replace, replacement);
  expect(await second.query(api.journal.next, proof)).toEqual(next);
  expect((await second.query(api.journal.status))?.ready).toBe(false);
  const recovered = { profile, code: normalizeKey(code.toUpperCase().match(/.{8}/g)!.join("-")) };
  for (let i = 0; i < 28; i++) {
    const current = await second.query(api.journal.next, proof);
    const args = { ...proof, ...migrationWrite(recovered, current, proof.verifier) };
    expect(JSON.stringify(args)).not.toContain("PRIVATE-CANARY");
    if (await second.mutation(api.journal.replace, args)) break;
  }
  expect((await first.query(api.journal.status))?.ready).toBe(true);
  expect(await first.query(api.journal.next, proof)).toBeNull();
  const rows = await second.query(api.study.recentDrafts, { profileId: profile, limit: 50 });
  expect(rows).toHaveLength(originals.size);
  expect(JSON.stringify(rows)).not.toContain("PRIVATE-CANARY");
  for (const row of decryptRead(recovered, "study:recentDrafts", rows)) {
    expect(row.answers[0].answer).toBe(originals.get(row._id));
  }
  expect(await db.run(ctx => ctx.db.get(otherDraft))).toEqual(untouched);
});

test("test reversal refuses a large journal without switching encryption off", async () => {
  const { db, first, profile, proof, check, enable } = await fixture();
  await check();
  await check();
  await enable();
  await first.mutation(api.journal.replace, { ...proof, revision: "" });
  await db.run(async ctx => {
    for (let i = 0; i < 4; i++) {
      await ctx.db.insert("drafts", { profileId: profile, passage: "John " + i, methodId: "soap",
        methodName: "SOAP", stepIndex: 0, answers: [], createdAt: i, updatedAt: i,
        privateVersion: 1, sealedStudy: "bst1." + "a".repeat(760000) });
    }
  });
  await expect(first.query(api.journal.previewDisable, proof)).rejects.toThrow("too large");
  expect(await first.query(api.journal.status)).toMatchObject({ ready: true, ...proof });
});
