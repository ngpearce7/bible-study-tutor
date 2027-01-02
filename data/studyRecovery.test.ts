import { beforeEach, afterEach, expect, test, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import type { StudyRecoveryDraft } from "./studyRecovery";

const key = "john 1|soap";
const diskKey = "bible-study-tutor-study-recovery-alice-" + key;
const long = "<p>" + "🙏祈".repeat(6000) + "END</p>";
function draft(answer: string, updatedAt = 1): StudyRecoveryDraft {
  return {
    version: 1, profileId: "alice", studyKey: key, passage: "John 1", methodId: "soap", stepIndex: 1,
    answers: { "soap:observe": answer }, passageMarkups: [], shareNote: "", skippedStepTitles: [], skippedStepIds: [],
    methodState: { focusText: "", focusVerseKeys: [], evidenceVerseKeys: [], reviewReadActionTomorrow: false }, updatedAt
  };
}
let full = false;
beforeEach(() => {
  full = false;
  const disk: Record<string, string> = {};
  vi.stubGlobal("localStorage", Object.defineProperties(disk, {
    getItem: { value: (k: string) => disk[k] ?? null },
    setItem: { value: (k: string, v: string) => { if (full) throw Error("Quota"); disk[k] = v; } },
    removeItem: { value: (k: string) => { delete disk[k]; } }
  }));
  vi.stubGlobal("indexedDB", new IDBFactory());
});
afterEach(() => vi.unstubAllGlobals());
async function tab(owner = "alice") {
  vi.resetModules();
  const storage = await import("./privateStorage");
  const recovery = await import("./studyRecovery");
  await storage.hydratePrivateStorage(owner, true);
  return {
    save: recovery.saveStudyRecoveryDraft,
    read: () => recovery.readStudyRecoveryDraft(owner, key, true),
    clear: async (through?: number) => {
      recovery.clearStudyRecoveryDraft(owner, key, through);
      await storage.prepareLockedStorage(owner);
    },
    count: () => storage.pendingStudyCopies(diskKey).length,
  };
}

test("full formatted answers survive encrypted restart and remain profile scoped", async () => {
  const a = await tab();
  await a.save(draft(long));
  expect(Object.values(localStorage)[0]).toMatch(/^bst1\./);
  expect(Object.values(localStorage)[0]).not.toContain("END</p>");
  expect((await tab("bob")).read()).toBeNull();
  expect((await tab()).read()).toEqual(draft(long));
});

test("a tab acknowledging its own save cannot delete another tab's same-time edit", async () => {
  const a = await tab(), b = await tab();
  await a.save(draft("first"));
  await b.save(draft("other"));
  await a.clear(1);
  expect((await tab()).read()).toEqual(draft("other"));
});

test("two tabs recovering the same snapshot keep both subsequent branches", async () => {
  await (await tab()).save(draft("original"));
  const a = await tab(), b = await tab();
  expect(a.read()).toEqual(b.read());
  await a.save(draft("A", 2));
  await b.save(draft("B", 3));
  const c = await tab();
  expect(c.count()).toBe(2);
  expect(c.read()).toEqual(draft("B", 3));
  await c.clear();
  expect(c.read()).toEqual(draft("A", 2));
  await c.clear();
  expect(Object.keys(localStorage)).toHaveLength(0);
});

test("out of order acknowledgement and failed replacement keep the last durable edit", async () => {
  const a = await tab();
  await Promise.all([a.save(draft("one")), a.save(draft("two", 2))]);
  await a.clear(1);
  expect(Object.keys(localStorage)).toHaveLength(1);
  full = true;
  await expect(a.save(draft("three", 3))).rejects.toThrow("Quota");
  expect(a.read()).toEqual(draft("three", 3));
  expect((await tab()).read()).toEqual(draft("two", 2));
});

test("legacy recovery is readable and cleanup spares an older client’s later replacement", async () => {
  localStorage.setItem(diskKey, JSON.stringify(draft(long)));
  const a = await tab();
  expect(a.read()).toEqual(draft(long));
  localStorage.setItem(diskKey, JSON.stringify(draft("later", 2)));
  await a.clear();
  expect((await tab()).read()).toEqual(draft("later", 2));
});
