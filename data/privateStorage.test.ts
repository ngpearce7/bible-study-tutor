import { beforeEach, expect, test, vi } from "vitest";
const { disk, legacy } = vi.hoisted(() => ({ disk: new Map<string, string>(), legacy: new Map<string, string>() }));
vi.mock("./deviceCipher", () => import("./deviceCipher.native"));
vi.mock("react-native", () => ({ Platform: { OS: "ios" } }));
vi.mock("expo-secure-store", () => ({ WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1, setItemAsync: async (key: string, value: string) => { legacy.set(key, value); }, getItemAsync: async (key: string) => legacy.get(key) ?? null }));
vi.mock("./deviceStorage", () => ({ default: {
  getItem: async (key: string) => disk.get(key) ?? null,
  setItem: async (key: string, value: string) => { disk.set(key, value); },
  removeItem: async (key: string) => { disk.delete(key); },
  getAllKeys: async () => [...disk.keys()],
  multiGet: async (keys: string[]) => keys.map(key => [key, disk.get(key) ?? null])
} }));
beforeEach(() => { disk.clear(); legacy.clear(); vi.resetModules(); });

test("account caches and explicit legacy import do not replace another account's notes", async () => {
  const store = await import("./feedbackPreferences");
  const bookmark = { id: "one", book: "John", chapter: 1, reference: "John 1", note: "Private reflection", createdAt: "2026-09-12" };
  store.setStorageProfile("alice", true); await store.saveStoredBibleBookmarks([bookmark]);
  store.setStorageProfile("bob"); expect(await store.getStoredBibleBookmarks()).toEqual([]);
  legacy.set("bible-study-tutor-bible-bookmarks", JSON.stringify([{ ...bookmark, note: "Legacy" }]));
  await store.importLegacyDevicePreferences(); expect((await store.getStoredBibleBookmarks())[0].note).toBe("Legacy");
  store.setStorageProfile("alice", true); await store.importLegacyDevicePreferences();
  expect((await store.getStoredBibleBookmarks())[0].note).toBe("Private reflection");
});
test("native draft survives a fresh module session", async () => {
  let store = await import("./privateStorage");
  const key = "bible-study-tutor-study-recovery-alice-john";
  await store.hydratePrivateStorage("alice", true);
  await store.writeRecoveryValue(key, JSON.stringify({ answer: "A long reflection" }));
  expect(disk.get(key)).not.toContain("A long reflection");
  vi.resetModules(); store = await import("./privateStorage");
  expect(store.readRecoveryValue(key)).toBeNull();
  await store.hydratePrivateStorage("alice", true);
  expect(JSON.parse(store.readRecoveryValue(key)!)).toEqual({ answer: "A long reflection" });
});

test("local migration is profile scoped and isolates unreadable drafts", async () => {
  const store = await import("./privateStorage");
  const prefix = "bible-study-tutor-study-recovery-";
  disk.set(prefix + "alice-john", "My old draft");
  disk.set(prefix + "bob-john", "Other account");
  disk.set(prefix + "alice-broken", "bst1.broken");
  expect(await store.hydratePrivateStorage("alice", true)).toBe(false);
  expect(store.readRecoveryValue(prefix + "alice-john")).toBe("My old draft");
  expect(disk.get(prefix + "alice-john")).not.toContain("My old draft");
  expect(disk.get(prefix + "alice-broken")).toBe("bst1.broken");
  expect(store.readRecoveryValue(prefix + "bob-john")).toBeNull();
  store.clearRecoveryCache();
  expect(store.readRecoveryValue(prefix + "alice-john")).toBeNull();
});

test("locked startup detects pending changes without reading private recovery content", async () => {
  const store = await import("./privateStorage");
  const key = "bible-study-tutor-study-recovery-reader-owner";
  disk.set(key, "private");
  expect(await store.prepareLockedStorage("other")).toBe(false);
  expect(await store.prepareLockedStorage("owner")).toBe(true);
  expect(store.readRecoveryValue(key)).toBeNull();
  await store.hydratePrivateStorage("owner", true);
  expect(store.readRecoveryValue(key)).toBe("private");
});
