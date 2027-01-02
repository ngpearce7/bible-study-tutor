/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";
import { WRITING_CONSENT_VERSION } from "./accountTerms";
import { createDraftSync, draftRevision } from "./draftRevision";
import { newKey, verifier } from "./journalCrypto";
import { decryptRead, encryptWrite, migrationWrite } from "./journalFields";
import { comparePlans, readReaderPatch } from "./readerRecovery";

const modules = import.meta.glob("../convex/**/*.ts");
async function fixture() {
  const t = convexTest(schema, modules);
  const user = await t.run(ctx => ctx.db.insert("users", {}));
  const phone = t.withIdentity({ subject: user + "|phone" });
  const desktop = t.withIdentity({ subject: user + "|desktop" });
  const profileId = await phone.mutation(api.study.ensureProfile, { clientKey: "synthetic-phone-key" });
  await phone.mutation(api.journal.setWritingConsent, { profileId, allowed: true, version: WRITING_CONSENT_VERSION });
  return { phone, desktop, profileId, t };
}

test("concurrent drafts require a fresh choice before replacing, completing or discarding", async () => {
  const { phone, desktop, profileId, t } = await fixture();
  const key = { profileId, passage: "John 1", methodId: "soap" };
  const shared = { ...key, methodName: "SOAP", answers: [{ stepTitle: "Observe", answer: "Device writing" }] };
  const draft = { ...shared, stepIndex: 1, expectedDraft: "new" };
  const first = await phone.mutation(api.study.saveDraft, draft);
  if (typeof first === "string") throw Error("Missing revision");
  await expect(desktop.mutation(api.study.saveDraft, draft)).rejects.toThrow("DRAFT_CONFLICT");
  const stale = { ...draft, expectedDraft: first.revision };
  const other = await phone.mutation(api.study.saveDraft, { ...stale, shareNote: "Newer" });
  if (typeof other === "string") throw Error("Missing revision");
  expect(other.revision).not.toBe(first.revision);
  await expect(desktop.mutation(api.study.saveDraft, stale)).rejects.toThrow("DRAFT_CONFLICT");
  await expect(desktop.mutation(api.study.deleteDraft, { profileId, draftId: first.id, expectedDraft: first.revision })).rejects.toThrow("DRAFT_CONFLICT");
  await expect(desktop.mutation(api.study.saveSession, { ...shared, minutes: 5, expectedDraft: first.revision })).rejects.toThrow("DRAFT_CONFLICT");
  expect(await t.run(ctx => ctx.db.query("sessions").collect())).toHaveLength(0);
  const current = await desktop.query(api.study.draftForPassage, key);
  expect(current?.shareNote).toBe("Newer");
  expect(draftRevision(current)).toBe(other.revision);
  const secondUser = await t.run(ctx => ctx.db.insert("users", {}));
  await expect(t.withIdentity({ subject: secondUser + "|phone" }).mutation(api.study.saveDraft, { ...draft, expectedDraft: other.revision })).rejects.toThrow();
  await desktop.mutation(api.study.saveSession, { ...shared, minutes: 5, expectedDraft: other.revision });
  expect(await phone.query(api.study.draftForPassage, key)).toBeNull();
  await expect(phone.mutation(api.study.saveDraft, { ...draft, expectedDraft: other.revision })).rejects.toThrow("DRAFT_CONFLICT");
});

test("queued edits use acknowledged revisions and pause only for conflicts", async () => {
  const queue = createDraftSync();
  queue.adopt("new");
  const seen: string[] = [];
  const commit = async (base: string) => ({ id: "x", revision: "x:" + seen.push(base) });
  await Promise.all([queue.save(commit), queue.save(commit)]);
  await expect(queue.save(async () => { throw Error("offline"); })).rejects.toThrow();
  await queue.save(commit);
  expect(seen).toEqual(["new", "x:1", "x:2"]);
  await expect(queue.save(async () => { throw Error("DRAFT_CONFLICT"); })).rejects.toThrow();
  await expect(queue.save(commit)).rejects.toThrow("DRAFT_CONFLICT");
  expect(seen).toHaveLength(3);
  queue.adopt("x:5");
  await queue.save(commit);
  expect(seen[seen.length - 1]).toBe("x:5");
});

test("plan recovery keeps Day 7, rejects intervening edits and preserves unrelated bookmarks", async () => {
  const { phone, desktop, profileId } = await fixture();
  const saved = { activePlanId: "john", followedPlanIds: ["john"], completedDays: ["john:1", "john:7"], customPlans: [],
    startDates: { john: "2026-12-26" }, completionCounts: { john: 1 }, completedPlanDates: { john: "2027-01-01" } };
  const local = { ...saved, completedDays: ["john:1", "john:6"], completionCounts: {}, completedPlanDates: {} };
  const { combined, savedOnly } = comparePlans(local, saved);
  expect(savedOnly).toEqual(["john:7"]);
  expect(combined?.completionCounts).toEqual({ john: 1 });
  expect(comparePlans({ ...local, startDates: { john: "2027-01-02" } }, saved).combined).toBeNull();
  expect(readReaderPatch("{")).toBeNull();
  await phone.mutation(api.accountability.saveBibleReaderState, { profileId, baseRevision: 0, state: { readingPlanProgress: saved } });
  const bookmark = { id: "john", book: "John", chapter: 1, reference: "John 1", createdAt: "2026-12-31" };
  await phone.mutation(api.accountability.saveBibleReaderState, { profileId, baseRevision: 1, state: { bookmarks: [bookmark] } });
  const recover = (baseRevision: number) => desktop.mutation(api.accountability.saveBibleReaderState, { profileId, baseRevision, state: { readingPlanProgress: combined! } });
  await expect(recover(1)).rejects.toThrow("READER_CONFLICT");
  await recover(2);
  const result = await phone.query(api.accountability.bibleReaderState, { profileId });
  expect(result?.bookmarks).toEqual([bookmark]);
  expect(result?.readingPlanProgress?.completedDays.sort()).toEqual(["john:1", "john:6", "john:7"]);
});

test("encrypted drafts keep revision checks outside private writing", async () => {
  const { phone, desktop, profileId } = await fixture();
  const key = { profile: profileId, code: newKey() };
  const profile = profileId;
  await phone.mutation(api.journal.checkStudies, { profile });
  await phone.mutation(api.journal.checkStudies, { profile });
  const proof = { verifier: verifier(key.code, profile) };
  await phone.mutation(api.journal.enable, { profile, ...proof });
  for (let n = 0; n < 10; n++) {
    const item = await phone.query(api.journal.next, proof);
    if (await phone.mutation(api.journal.replace, { ...proof, ...migrationWrite(key, item, proof.verifier) })) break;
  }
  const where = { profileId, passage: "John 1", methodId: "soap" };
  const text = "Private synthetic observation".repeat(550) + "END";
  const write = encryptWrite(key, "study:saveDraft", {
    ...where, methodName: "SOAP", expectedDraft: "new", stepIndex: 0,
    answers: [{ stepTitle: "Observe", answer: text }]
  });
  const first = await phone.mutation(api.study.saveDraft, write as any);
  if (typeof first === "string") throw Error("Missing revision");
  await expect(desktop.mutation(api.study.saveDraft, write as any)).rejects.toThrow("DRAFT_CONFLICT");
  const stored = await desktop.query(api.study.draftForPassage, where);
  expect(JSON.stringify(stored)).not.toContain(text);
  const decoded = decryptRead(key, "study:draftForPassage", stored);
  expect(decoded.answers[0].answer).toBe(text);
  expect(draftRevision(decoded)).toBe(first.revision);
  await desktop.mutation(api.study.deleteDraft, { profileId, draftId: first.id, expectedDraft: first.revision });
  expect(await phone.query(api.study.draftForPassage, where)).toBeNull();
});

test("missing revisions cannot create, replace, complete, resurrect or remove drafts", async () => {
  const { phone, desktop, profileId, t } = await fixture();
  const where = { profileId, passage: "Luke 2", methodId: "soap" };
  const common = { ...where, methodName: "SOAP", answers: [{ stepTitle: "Observe", answer: "Original" }] };
  const legacy = { ...common, stepIndex: 1 };
  await expect(desktop.mutation(api.study.saveDraft, legacy)).rejects.toThrow("Update the app");
  const first = await phone.mutation(api.study.saveDraft, { ...legacy, expectedDraft: "new" });
  await expect(desktop.mutation(api.study.saveDraft, { ...legacy, stepIndex: 2 })).rejects.toThrow("Update the app");
  await expect(desktop.mutation(api.study.saveSession, { ...common, minutes: 5 })).rejects.toThrow("Update the app");
  await expect(desktop.mutation(api.study.deleteDraft, { profileId, draftId: first.id })).rejects.toThrow("Update the app");
  expect(await t.run(ctx => ctx.db.query("sessions").first())).toBeNull();
  expect(draftRevision(await phone.query(api.study.draftForPassage, where))).toBe(first.revision);
  await phone.mutation(api.study.deleteDraft, { profileId, draftId: first.id, expectedDraft: first.revision });
  await expect(desktop.mutation(api.study.saveDraft, legacy)).rejects.toThrow("Update the app");
});

test("long formatted answers round-trip intact and oversized submissions leave the last good draft alone", async () => {
  const { phone, desktop, profileId, t } = await fixture();
  const where = { profileId, passage: "John 2", methodId: "soap" };
  const text = "<p>" + "🙏祈".repeat(10000) + "END</p>";
  const shared = { ...where, methodName: "SOAP", answers: [{ stepTitle: "Observe", answer: text }] };
  const first = await phone.mutation(api.study.saveDraft, { ...shared, stepIndex: 1, expectedDraft: "new" });
  const oversized = { ...shared, expectedDraft: first.revision, answers: [{ stepTitle: "Observe", answer: "祈".repeat(301000) }] };
  await expect(desktop.mutation(api.study.saveDraft, { ...oversized, stepIndex: 1 })).rejects.toThrow("STUDY_TOO_LARGE");
  await expect(desktop.mutation(api.study.saveSession, { ...oversized, minutes: 5 })).rejects.toThrow("STUDY_TOO_LARGE");
  expect((await desktop.query(api.study.draftForPassage, where))?.answers[0].answer).toBe(text);
  const sessionId = await desktop.mutation(api.study.saveSession, { ...shared, minutes: 5, expectedDraft: first.revision });
  expect((await t.run(ctx => ctx.db.get(sessionId)))?.answers[0].answer).toBe(text);
  expect(await phone.query(api.study.draftForPassage, where)).toBeNull();
});
