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

test("single seasonal saves create, reuse and extend collections without replacing private verse data", async () => {
  const { t, args } = await fixture();
  const { profileId, clientKey, seasonal } = args;
  const save = (index: number, single: "all" | "new" | "existing", name = "") =>
    t.mutation(api.memory.createCollection, { ...args, name, seasonal: { ...seasonal, single, passages: [seasonal.passages[index]] } });
  await t.run(ctx => ctx.db.patch(profileId, { journalVerifier: "fixture", journalReady: true }));
  await save(2, "all");
  const list = () => t.query(api.memory.list, { profileId, clientKey });
  const first = await list();
  expect(first).toHaveLength(1);
  expect(first[0]).toMatchObject({ reference: seasonal.passages[2].reference, privateVersion: 1 });
  expect(first[0].collections).toBeUndefined();
  const prior = { note: "private fixture", verseText: "My text", translationName: "KJV", reviewCount: 7, nextReviewAt: 17500 };
  await t.run(ctx => ctx.db.patch(first[0]._id, prior));
  await save(3, "new", "Promises");
  await save(2, "existing", "Promises");
  await save(2, "existing", "Promises");
  await save(2, "new", "Advent");
  const saved = await list();
  expect(saved).toHaveLength(2);
  expect(saved.find(row => row._id === first[0]._id)).toMatchObject({ ...prior, collections: ["Promises", "Advent"] });
  expect(await t.run(async ctx => (await ctx.db.get(profileId))?.uiPreferences?.memoryCollectionNames)).toEqual(["Promises", "Advent"]);
  await expect(save(1, "new", "promises")).rejects.toThrow("already exists");
  await expect(save(1, "existing", "Deleted")).rejects.toThrow("no longer");
  await t.run(ctx => ctx.db.patch(first[0]._id, { archivedAt: 2 }));
  await expect(save(2, "new", "Archived")).rejects.toThrow("archived");
  expect(await list()).toHaveLength(2);
  await expect(t.mutation(api.memory.createCollection, { ...args, seasonal: { ...seasonal, single: "new" } })).rejects.toThrow("Incomplete");
  await expect(t.mutation(api.memory.createCollection, { ...args, seasonal: { ...seasonal, single: "new",
    passages: [{ reference: "Genesis 1:1", text: "Different reading" }] } })).rejects.toThrow("Invalid seasonal");
});

test("adding the set to an existing collection fills gaps exactly once and skips archived verses", async () => {
  const { t, args } = await fixture();
  const { profileId, clientKey, seasonal } = args;
  const name = "Advent";
  const append = { ...args, name, seasonal: { ...seasonal, append: true } };
  await expect(t.mutation(api.memory.createCollection, append)).rejects.toThrow("no longer");
  await t.mutation(api.memory.createCollection, { ...args, name,
    seasonal: { ...seasonal, single: "new", passages: [seasonal.passages[0]] } });
  const list = () => t.query(api.memory.list, { profileId, clientKey });
  const [first] = await list();
  const archived = await t.mutation(api.memory.saveVerse, { profileId, clientKey,
    reference: seasonal.passages[2].reference, verseText: "Original", translationName: "KJV" });
  await t.run(ctx => ctx.db.patch(archived, { archivedAt: 2 }));
  await expect(t.mutation(api.memory.createCollection, { ...append,
    seasonal: { ...append.seasonal, passages: seasonal.passages.slice(0, 2) } })).rejects.toThrow("Incomplete");
  expect(await t.mutation(api.memory.createCollection, append)).toBe(name);
  expect(await t.mutation(api.memory.createCollection, append)).toBe(name);
  const rows = await list();
  expect(rows).toHaveLength(4);
  expect(rows.find(row => row._id === first._id)).toEqual(first);
  expect(rows.filter(row => row.collections?.includes(name))).toHaveLength(3);
  expect(rows.find(row => row._id === archived)?.collections).toBeUndefined();
  expect(await t.run(async ctx => (await ctx.db.get(profileId))?.uiPreferences?.memoryCollectionNames)).toEqual([name]);
});
