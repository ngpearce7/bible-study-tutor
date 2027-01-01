/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { newKey } from "../data/journalCrypto";
import { decryptRead, encryptWrite } from "../data/journalFields";

const modules = import.meta.glob("./**/*.ts");
const paginationOpts = { numItems: 12, cursor: null };

test("archive and restore preserve the exact encrypted draft, notes, revision and review", async () => {
  const t = convexTest(schema, modules);
  const clientKey = "archive-reader-secret";
  const profileId = await t.mutation(api.study.ensureProfile, { clientKey });
  const auth = { profileId, clientKey };
  const key = { profile: profileId, code: newKey() };
  const content = { profileId, passage: "Psalm 23", methodId: "soap", methodName: "SOAP",
    answers: [{ stepTitle: "Observe", answer: "Private observation" }] };
  const sealedStudy = encryptWrite(key, "study:saveDraft", content).sealedStudy;
  const base = { ...content, answers: [], privateVersion: 1 as const, sealedStudy };
  const ids = await t.run(async ctx => ({
    drafts: await ctx.db.insert("drafts", { ...base, createdAt: 1, updatedAt: 2, stepIndex: 1 }),
    sessions: await ctx.db.insert("sessions", { ...content, minutes: 8, completedAt: 2, reviewAt: 5, reviewStatus: "scheduled" }),
    checkins: await ctx.db.insert("checkins", { profileId, note: "A reflection", mood: "reflect", createdAt: 3 })
  }));
  for (const source of ["drafts", "sessions", "checkins"] as const) {
    const entryId = ids[source];
    const page = async (archived: boolean) => (await t.query(api.study.journalPage, { ...auth, source, archived, paginationOpts })).page;
    const before = await page(false);
    expect(before).toHaveLength(1);
    for (let i = 0; i < 2; i++) await t.mutation(api.study.setJournalArchived, { ...auth, entryId, archived: true });
    expect(await page(false)).toEqual([]);
    const archived = await page(true);
    expect(archived).toEqual([{ ...before[0], journalArchived: true }]);
    if (source === "drafts") {
      expect(JSON.stringify(archived)).not.toContain("Private observation");
      expect(decryptRead(key, "study:recentDrafts", archived)[0].answers).toEqual(content.answers);
    }
    if (source === "sessions") expect(await t.query(api.study.dueStudyReviews, { ...auth, now: 6 })).toMatchObject([{ _id: entryId }]);
    await t.mutation(api.study.setJournalArchived, { ...auth, entryId, archived: false });
    expect(await page(true)).toEqual([]);
    expect(await page(false)).toEqual(before);
  }
});

test("archive pages reach older rows and reject access by another device or profile", async () => {
  const t = convexTest(schema, modules);
  const clientKey = "archive-device-secret";
  const profileId = await t.mutation(api.study.ensureProfile, { clientKey });
  const other = "unrelated-device-secret";
  const otherProfile = await t.mutation(api.study.ensureProfile, { clientKey: other });
  const ids = await t.run(async ctx => Promise.all(Array.from({ length: 15 }, (_, i) =>
    ctx.db.insert("checkins", { profileId, journalArchived: true, mood: "note", note: String(i), createdAt: i }))));
  const args = { profileId, clientKey, source: "checkins" as const, archived: true, paginationOpts };
  const first = await t.query(api.study.journalPage, args);
  const second = await t.query(api.study.journalPage, { ...args, paginationOpts: { ...paginationOpts, cursor: first.continueCursor } });
  expect([...first.page, ...second.page].map(r => r._id)).toEqual(ids.slice().reverse());
  await expect(t.query(api.study.journalPage, { ...args, clientKey: other })).rejects.toThrow();
  await expect(t.mutation(api.study.setJournalArchived, { clientKey: other, profileId: otherProfile, entryId: ids[0], archived: false })).rejects.toThrow();
  expect((await t.query(api.study.journalPage, { ...args, profileId: otherProfile, clientKey: other })).page).toEqual([]);
});
