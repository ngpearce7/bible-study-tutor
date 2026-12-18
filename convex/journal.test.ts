/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import schema from "./schema";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { api } from "./_generated/api";
import { newKey, open, seal, verifier } from "../data/journalCrypto";
import { decryptRead, encryptWrite, migrationWrite, restoreWriting } from "../data/journalFields";
afterEach(() => vi.unstubAllEnvs());
const modules = import.meta.glob("./**/*.ts");

test("ciphertext is random and rejects modification, other keys and other contexts", () => {
  const code = newKey();
  const text = "祈り 🕊️";
  const a = seal(code, "profile:study", text);
  expect(open(code, "profile:study", a)).toBe(text);
  expect(a).not.toBe(seal(code, "profile:study", text));
  expect(() => open(newKey(), "profile:study", a)).toThrow();
  expect(() => open(code, "profile:review", a)).toThrow();
  expect(() => open(code, "profile:study", a.slice(0, 40) + (a[40] === "A" ? "B" : "A") + a.slice(41))).toThrow();
});

test("migration is owner-only, resumable, conflict-safe and covers private text", async () => {
  const t = convexTest(schema, modules);
  const user = await t.run(ctx => ctx.db.insert("users", {}));
  vi.stubEnv("ADMIN_USER_IDS", user);
  vi.stubEnv("JOURNAL_PILOT_USER_ID", user);
  const owner = t.withIdentity({ subject: user + "|session" });
  const profileId = await owner.mutation(api.study.ensureProfile, { clientKey: "journal-owner-secret" });
  const key = { code: newKey(), profile: profileId };
  const hash = verifier(key.code, profileId);
  const proof = { verifier: hash };
  const text = "My private prayer 🙏";
  const base = { profileId, methodId: "soap", methodName: "SOAP", passage: "John 1", shareNote: text,
    answers: [{ stepTitle: "Prayer", answer: text }], methodState: { focusText: text } };
  const session = { ...base, minutes: 5 };
  await owner.mutation(api.journal.setWritingConsent, { profileId, allowed: true, version: WRITING_CONSENT_VERSION });
  const id = await owner.mutation(api.study.saveSession, session);
  await owner.mutation(api.study.completeStudyReview, { profileId, sessionId: id, reviewNote: text });
  await owner.mutation(api.study.saveDraft, { ...base, passage: "John 2", stepIndex: 1, passageText: text });
  await owner.mutation(api.accountability.saveCheckin, { profileId, note: text, mood: "encouragement" });
  await owner.mutation(api.memory.saveVerse, { profileId, reference: "John 1", verseText: "The Word", translationName: "WEB", note: text });
  const bookmark = { id: "a", book: "John", chapter: 1, reference: "John 1", note: text, createdAt: "today" };
  await owner.mutation(api.accountability.saveBibleReaderState, { profileId, state: { bookmarks: [bookmark] } });
  await t.run(ctx => ctx.db.patch(profileId, { bibleReaderState: { bookmarks: [bookmark] } }));
  expect(await owner.mutation(api.journal.checkStudies, { profile: profileId })).toBe("continue");
  expect(await owner.mutation(api.journal.checkStudies, { profile: profileId })).toBe("ready");
  await owner.mutation(api.journal.enable, { profile: profileId, ...proof });
  await expect(owner.mutation(api.journal.enable, { profile: profileId, ...proof })).rejects.toThrow();
  await expect(t.query(api.journal.next, proof)).rejects.toThrow();
  const stranger = await t.run(ctx => ctx.db.insert("users", {}));
  await expect(t.withIdentity({ subject: stranger + "|other" }).mutation(api.journal.replace, { ...proof, revision: "" })).rejects.toThrow();
  await expect(owner.mutation(api.study.saveSession, session)).rejects.toThrow();
  await expect(owner.mutation(api.accountability.saveCheckin, { profileId, note: text, mood: "test" })).rejects.toThrow();
  for (let n = 0; n < 10; n++) {
    const item = await owner.query(api.journal.next, proof);
    const args = { ...proof, ...migrationWrite(key, item, hash) };
    expect(JSON.stringify(args)).not.toContain(text);
    if (item?.kind === "sessions" && n === 1) {
      await t.run(ctx => ctx.db.patch(id, { minutes: 7 }));
      expect(await owner.mutation(api.journal.replace, args)).toBe(false);
      expect((await owner.query(api.journal.next, proof))?.kind).toBe("sessions");
      continue;
    }
    if (await owner.mutation(api.journal.replace, args)) break;
  }
  expect((await owner.query(api.journal.status))?.ready).toBe(true);
  await expect(owner.mutation(api.study.saveSession, { ...session, journalVersion: 1 })).rejects.toThrow();
  await expect(owner.mutation(api.accountability.saveBibleReaderState, { profileId, baseRevision: 1, state: { bookmarks: [] } })).rejects.toThrow();
  await expect(owner.mutation(api.accountability.saveCheckin, { profileId, journalVersion: 1, note: text, mood: "test" })).rejects.toThrow();
  expect(() => encryptWrite(key, "study:saveSession", { ...session, answers: [] })).toThrow();
  const write = encryptWrite(key, "study:saveSession", session);
  expect(JSON.stringify(write)).not.toContain(text);
  await owner.mutation(api.study.saveSession, write as typeof session);
  const rows = await owner.query(api.study.recentSessions, { profileId });
  expect(JSON.stringify(rows)).not.toContain(text);
  const restored = decryptRead(key, "study:recentSessions", rows);
  expect(restored).toHaveLength(2);
  expect(restored[1].reviewNote).toBe(text);
  for (const row of restored) expect(row.answers[0].answer).toBe(text);
  const drafts = await owner.query(api.study.recentDrafts, { profileId });
  expect(decryptRead(key, "study:recentDrafts", drafts)[0].passageText).toBe(text);
  const notes = await owner.query(api.accountability.recentCheckins, { profileId });
  expect(decryptRead(key, "accountability:recentCheckins", notes)[0].note).toBe(text);
  const memory = await owner.query(api.memory.list, { profileId });
  expect(decryptRead(key, "memory:list", memory)[0].note).toBe(text);
  const reader = await owner.query(api.accountability.bibleReaderState, { profileId });
  expect(decryptRead(key, "accountability:bibleReaderState", reader).bookmarks[0].note).toBe(text);
  expect(JSON.stringify([drafts, notes, memory, reader, await t.run(ctx => ctx.db.get(profileId))])).not.toContain(text);
  // Exercise the same note-free writes as the locked tabs before decrypting again.
  const verseSave = { profileId, journalVersion: 1 as const, preserveNote: true as const,
    reference: "John 1", verseText: "The Word", translationName: "WEB" };
  await expect(owner.mutation(api.memory.saveVerse, { ...verseSave, note: "secret" })).rejects.toThrow();
  const memoryVerseId = await owner.mutation(api.memory.saveVerse, verseSave);
  await expect(owner.mutation(api.memory.remove, { profileId, memoryVerseId, preserveNote: true })).rejects.toThrow("Unlock");
  await owner.mutation(api.memory.recordPractice, { profileId, memoryVerseId, practiceLevel: 1, result: "got-it" });
  expect((await owner.query(api.memory.list, { profileId }))[0]).toMatchObject({ note: memory[0].note, reviewCount: 1 });
  const { note: _private, ...location } = bookmark;
  const edit = { profileId, journalVersion: 1 as const, baseRevision: reader?.revision,
    state: { position: { book: "John", chapter: 2 } }, bookmarkChange: { bookmark: location, remove: true } };
  await owner.mutation(api.accountability.saveBibleReaderState, edit);
  const removed = await owner.query(api.accountability.bibleReaderState, { profileId });
  expect(removed).toMatchObject({ position: edit.state.position, bookmarks: [{ bookmarked: false, note: reader?.bookmarks?.[0].note }] });
  await expect(owner.mutation(api.accountability.saveBibleReaderState, edit)).rejects.toThrow("READER_CONFLICT");
  await owner.mutation(api.accountability.saveBibleReaderState, { ...edit, baseRevision: removed?.revision,
    bookmarkChange: { bookmark: { ...location, id: "another" }, remove: false } });
  const saved = await owner.query(api.accountability.bibleReaderState, { profileId });
  expect(saved?.bookmarks).toMatchObject([{ id: "a", bookmarked: true, note: reader?.bookmarks?.[0].note }]);
  const snapshot = await owner.query(api.journal.previewDisable, proof);
  expect(() => restoreWriting({ ...key, code: newKey() }, hash, snapshot)).toThrow();
  const args = restoreWriting(key, hash, snapshot);
  expect(JSON.stringify(args)).not.toContain(key.code);
  await expect(t.withIdentity({ subject: stranger + "|other" }).mutation(api.journal.disable, args)).rejects.toThrow();
  vi.stubEnv("JOURNAL_PILOT_USER_ID", stranger);
  await expect(owner.mutation(api.journal.disable, args)).rejects.toThrow();
  vi.stubEnv("JOURNAL_PILOT_USER_ID", user);
  await expect(owner.mutation(api.journal.disable, { ...args, restored: args.restored.slice(1) })).rejects.toThrow();
  await expect(owner.mutation(api.journal.disable, { ...args, revision: "stale" })).rejects.toThrow();
  await expect(owner.mutation(api.journal.disable, { ...args, legacy: [""] })).rejects.toThrow();
  expect(await owner.query(api.journal.previewDisable, proof)).toEqual(snapshot);
  await owner.mutation(api.journal.disable, args);
  expect((await owner.query(api.journal.status))?.verifier).toBe("");
  expect((await owner.query(api.study.recentSessions, { profileId }))[1]).toMatchObject({ answers: base.answers, reviewNote: text, shareNote: text });
  expect((await owner.query(api.study.recentDrafts, { profileId }))[0].passageText).toBe(text);
  expect((await owner.query(api.accountability.recentCheckins, { profileId }))[0].note).toBe(text);
  expect((await owner.query(api.memory.list, { profileId }))[0].note).toBe(text);
  expect((await owner.query(api.accountability.bibleReaderState, { profileId }))?.bookmarks?.[0].note).toBe(text);
  expect((await t.run(ctx => ctx.db.get(profileId)))?.bibleReaderState?.bookmarks?.[0].note).toBe(text);
  await expect(owner.mutation(api.journal.disable, args)).rejects.toThrow();
  const fresh = { profile: profileId, code: newKey() };
  const freshProof = { verifier: verifier(fresh.code, profileId) };
  expect(await owner.mutation(api.journal.checkStudies, { profile: profileId })).toBe("continue");
  expect(await owner.mutation(api.journal.checkStudies, { profile: profileId })).toBe("ready");
  await owner.mutation(api.journal.enable, { profile: profileId, ...freshProof });
  for (let i = 0; i < 12; i++) {
    const item = await owner.query(api.journal.next, freshProof);
    if (await owner.mutation(api.journal.replace, { ...freshProof, ...migrationWrite(fresh, item, freshProof.verifier) })) break;
  }
  const again = await owner.query(api.journal.previewDisable, freshProof);
  const roundTrip = restoreWriting(fresh, freshProof.verifier, again);
  expect(roundTrip.legacy).toEqual(args.legacy);
  // Convex may reorder object keys when saving answers.
  const values = (rows: typeof args.restored) => rows.map(({ body, review }, i) =>
    ["sessions", "drafts"].includes(snapshot.entries[i].kind) ? { body: JSON.parse(body), review } : { body, review });
  expect(values(roundTrip.restored)).toEqual(values(args.restored));
  expect(JSON.stringify(again)).not.toContain(text);
});

test("every private write encrypts before transport and only explicit posts stay readable", () => {
  const key = { profile: "alice", code: newKey() };
  const text = "A confidential thought";
  const base = { profileId: key.profile, privateVersion: 1 };
  for (const [name, query] of [
    ["accountability:saveCheckin", "accountability:recentCheckins"],
    ["accountability:updateCheckin", "accountability:recentCheckins"],
    ["memory:saveVerse", "memory:list"]
  ]) {
    const saved = encryptWrite(key, name, { ...base, note: text });
    expect(JSON.stringify(saved)).not.toContain(text);
    expect(decryptRead(key, query, [saved])[0].note).toBe(text);
    expect(() => encryptWrite(key, name, { profileId: "bob", note: text })).toThrow();
  }
  const reader = encryptWrite(key, "accountability:saveBibleReaderState", { ...base, state: { bookmarks: [{ note: text }] } });
  expect(JSON.stringify(reader)).not.toContain(text);
  expect(decryptRead(key, "accountability:bibleReaderState", reader.state).bookmarks[0].note).toBe(text);
  const draft = encryptWrite(key, "study:saveDraft", { ...base, answers: [{ answer: text }], passageText: text, passageMarkups: [{ note: text }] });
  expect(JSON.stringify(draft)).not.toContain(text);
  expect(decryptRead(key, "study:draftForPassage", draft).passageMarkups[0].note).toBe(text);
  const review = encryptWrite(key, "study:completeStudyReview", { ...base, reviewNote: text });
  expect(JSON.stringify(review)).not.toContain(text);
  expect(encryptWrite(key, "community:shareCheckin", { ...base, note: text }).note).toBe(text);
  expect(decryptRead(key, "accountability:recentCheckins", [{ itemType: "communityPost", note: text }])[0].note).toBe(text);
});

test("writing permission is optional, profile scoped, versioned and reversible", async () => {
  const db = convexTest(schema, modules);
  const user = await db.run(ctx => ctx.db.insert("users", {}));
  vi.stubEnv("ADMIN_USER_IDS", user);
  vi.stubEnv("JOURNAL_PILOT_USER_ID", user);
  const t = db.withIdentity({ subject: user + "|session" });
  const clientKey = "optional-writing-admin";
  const profileId = await t.mutation(api.study.ensureProfile, { clientKey });
  const profile = { profileId, clientKey };
  const choice = { ...profile, version: WRITING_CONSENT_VERSION, allowed: true };
  const draft = { ...profile, passage: "Luke 1", methodId: "soap", methodName: "SOAP", stepIndex: 0,
    answers: [{ stepTitle: "Prayer", answer: "A private thought" }] };
  expect(await t.query(api.journal.writingConsent, profile)).toBeNull();
  await expect(t.mutation(api.study.saveDraft, draft)).rejects.toThrow("Writing sync is off");
  await expect(db.mutation(api.journal.setWritingConsent, { ...choice, clientKey: "different" })).rejects.toThrow("Unauthorized");
  await expect(t.mutation(api.journal.setWritingConsent, { ...choice, version: "old" })).rejects.toThrow("latest");
  await t.mutation(api.journal.setWritingConsent, choice);
  await t.mutation(api.study.saveDraft, draft);
  await t.mutation(api.journal.setWritingConsent, { ...choice, allowed: false });
  expect(await t.query(api.journal.writingConsent, profile)).toBe(false);
  await expect(t.mutation(api.study.saveDraft, draft)).rejects.toThrow("Writing sync is off");
  await expect(t.mutation(api.accountability.saveCheckin, { ...profile, mood: "reflection", note: "text" })).rejects.toThrow("Writing sync is off");
  await expect(t.mutation(api.accountability.saveBibleReaderState, { ...profile, state: { position: { book: "Luke", chapter: 1 } } })).resolves.toBe(true);
  expect(await t.query(api.study.recentDrafts, profile)).toHaveLength(1);
  await t.mutation(api.journal.setWritingConsent, choice);
  await t.mutation(api.study.saveDraft, draft);
});

test("pilot requires both the selected identity and admin rights, while normal saving stays available", async () => {
  const db = convexTest(schema, modules);
  const admin = await db.run(ctx => ctx.db.insert("users", {}));
  const second = await db.run(ctx => ctx.db.insert("users", {}));
  const normal = await db.run(ctx => ctx.db.insert("users", {}));
  vi.stubEnv("ADMIN_USER_IDS", [admin, second].join(","));
  const primary = db.withIdentity({ subject: admin + "|session" });
  const profile = await primary.mutation(api.study.ensureProfile, { clientKey: "primary-test-device" });
  expect(await primary.query(api.journal.status)).toBeNull();
  vi.stubEnv("JOURNAL_PILOT_USER_ID", admin);
  expect((await primary.query(api.journal.status))?.profile).toBe(profile);
  for (const id of [second, normal, null]) {
    const client = id ? db.withIdentity({ subject: id + "|session" }) : db;
    const clientKey = "device-key-" + (id || "guest");
    const profileId = await client.mutation(api.study.ensureProfile, { clientKey });
    if (id === normal) vi.stubEnv("JOURNAL_PILOT_USER_ID", normal);
    expect(await client.query(api.journal.status)).toBeNull();
    await expect(client.mutation(api.journal.checkStudies, { profile: profileId })).rejects.toThrow();
    await expect(client.mutation(api.journal.enable, { profile: profileId, verifier: "a".repeat(64) })).rejects.toThrow();
    await expect(client.mutation(api.journal.setWritingConsent, { profileId, clientKey, version: WRITING_CONSENT_VERSION, allowed: true })).rejects.toThrow();
    const draft = { profileId, clientKey, methodId: "soap", methodName: "SOAP", passage: "Luke 2", stepIndex: 0, answers: [{ stepTitle: "Prayer", answer: "Legacy" }] };
    await client.mutation(api.study.saveDraft, draft);
    expect((await client.query(api.study.recentDrafts, { profileId, clientKey }))[0].answers).toEqual(draft.answers);
    await expect(client.mutation(api.study.saveDraft, { ...draft, journalVersion: 1 })).rejects.toThrow();
  }
});
