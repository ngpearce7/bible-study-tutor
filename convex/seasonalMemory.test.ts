/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import schema from "./schema";
import { api } from "./_generated/api";
import { memorySeasons } from "../data/seasonalMemory";

const modules = import.meta.glob("./**/*.ts");

async function fixture() {
  const t = convexTest(schema, modules);
  const clientKey = "seasonal-memory-device";
  const profileId = await t.mutation(api.study.ensureProfile, { clientKey });
  const { name, readings } = memorySeasons.advent;
  const seasonal = {
    season: "advent" as const, translation: "bsb" as const, localDayKey: "2026-12-10",
    passages: readings.map(({ reference }) => ({ reference, text: "Text for " + reference }))
  };
  return { t, args: { clientKey, profileId, name, seasonal } };
}

test("import shares saved verses without touching encrypted notes, translations, reviews or archives", async () => {
  const { t, args } = await fixture();
  const { profileId, clientKey, name, seasonal } = args;
  const prior = {
    profileId, privateVersion: 1 as const, note: "encrypted fixture", translationName: "KJV",
    verseText: "Existing text", collections: ["Promises"], status: "review" as const,
    practiceLevel: 4, reviewCount: 6, nextReviewAt: 12345678, createdAt: 1, updatedAt: 1
  };
  await t.run(async ctx => {
    await ctx.db.patch(profileId, { journalVerifier: "fixture", journalReady: true });
    await ctx.db.insert("memoryVerses", { ...prior, reference: seasonal.passages[0].reference });
    await ctx.db.insert("memoryVerses", { ...prior, reference: seasonal.passages[1].reference, archivedAt: 2 });
  });
  await expect(t.mutation(api.memory.createCollection, { ...args, clientKey: "another-device" })).rejects.toThrow("Unauthorized");
  expect(await t.mutation(api.memory.createCollection, args)).toBe(name);
  await expect(t.mutation(api.memory.createCollection, args)).rejects.toThrow("already exists");
  const rows = await t.query(api.memory.list, { profileId, clientKey });
  expect(rows).toHaveLength(4);
  const byRef = (n: number) => rows.find(row => row.reference === seasonal.passages[n].reference);
  expect(byRef(0)).toMatchObject({ ...prior, updatedAt: expect.any(Number), collections: ["Promises", name] });
  expect(byRef(1)).toMatchObject({ ...prior, archivedAt: 2 });
  for (const i of [2, 3]) {
    expect(byRef(i)).toMatchObject({ collections: [name], privateVersion: 1, reviewCount: 0, status: "new", translationName: "Berean Standard Bible" });
    expect(byRef(i)?.note).toBeUndefined();
  }
  const history = await t.run(ctx => ctx.db.query("memoryHistory").withIndex("by_profile_created", q => q.eq("profileId", profileId)).take(5));
  expect(history.map(h => h.event)).toEqual(["added", "added"]);
});

test("incomplete imports or full collection slots cannot leave partial saves", async () => {
  const { t, args } = await fixture();
  const { profileId, clientKey, seasonal } = args;
  await expect(t.mutation(api.memory.createCollection, { ...args, seasonal: { ...seasonal, passages: seasonal.passages.slice(1) } })).rejects.toThrow("Incomplete");
  const id = await t.mutation(api.memory.saveVerse, { profileId, clientKey, reference: seasonal.passages[3].reference,
    collections: Array.from({ length: 8 }, (_, i) => "List " + i), verseText: "Saved", translationName: "WEB" });
  await expect(t.mutation(api.memory.createCollection, args)).rejects.toThrow("maximum of 8");
  expect(await t.query(api.memory.list, { profileId, clientKey })).toHaveLength(1);
  expect(await t.run(async ctx => (await ctx.db.get(profileId))?.uiPreferences?.memoryCollectionNames)).toBeNull();
  await t.mutation(api.memory.updateCollections, { profileId, clientKey, memoryVerseId: id, collections: [] });
  await t.mutation(api.memory.createCollection, args);
  expect(await t.query(api.memory.list, { profileId, clientKey })).toHaveLength(4);
});
