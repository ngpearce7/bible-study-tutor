import { expect, test } from "vitest";
import { createReaderSyncQueue } from "./readerSync";
test("local writes serialize with the preceding committed revision", async () => {
  const queue = createReaderSyncQueue();
  const revisions: number[] = [];
  await Promise.all([queue.save(4, async n => { revisions.push(n); }), queue.save(4, async n => { revisions.push(n); })]);
  expect(revisions).toEqual([4, 5]);
});
test("failure pauses subsequent writes until explicit reload", async () => {
  const queue = createReaderSyncQueue();
  await expect(queue.save(0, async () => { throw new Error("conflict"); })).rejects.toThrow();
  await expect(queue.save(1, async () => { throw new Error("must not run"); })).rejects.toThrow("paused");
});
test("a rejected server-only bookmark edit leaves the revision available for history", async () => {
  const queue = createReaderSyncQueue();
  await expect(queue.save(4, async () => { throw new Error("limit"); }, "server-only")).rejects.toThrow("limit");
  await queue.save(4, async revision => { expect(revision).toBe(4); });
});

test("a phone snapshot deferred during desktop history sync can be replayed after acknowledgement", async () => {
  const desktop = createReaderSyncQueue();
  expect(desktop.acceptSnapshot(3)).toBe(true);
  const saving = desktop.save(3, async () => {
    expect(desktop.acceptSnapshot(4)).toBe(false);
    expect(desktop.acceptSnapshot(5)).toBe(false);
  });
  await saving;
  expect(desktop.acceptSnapshot(3)).toBe(false);
  expect(desktop.acceptSnapshot(5)).toBe(true);
  expect(desktop.acceptSnapshot(4)).toBe(false);
});

test("queued edits cannot borrow an unapplied phone revision to overwrite progress", async () => {
  const desktop = createReaderSyncQueue();
  desktop.acceptSnapshot(2);
  const history = desktop.save(2, async () => {});
  expect(desktop.acceptSnapshot(4)).toBe(false);
  const edit = desktop.save(4, async revision => {
    expect(revision).toBe(3);
    throw new Error("conflict");
  });
  await history;
  await expect(edit).rejects.toThrow("conflict");
  expect(desktop.acceptSnapshot(4)).toBe(false);
});

test("late locked bookmark acknowledgement cannot rewind a newer phone completion", async () => {
  const desktop = createReaderSyncQueue();
  desktop.acceptSnapshot(1);
  await desktop.save(1, async revision => {
    expect(revision).toBe(1);
    expect(desktop.acceptSnapshot(3)).toBe(true);
  }, "server-only");
  expect(desktop.acceptSnapshot(2)).toBe(false);
  await desktop.save(3, async revision => { expect(revision).toBe(3); });
});

test("locked desktop shows Christmas Day 7 only until the phone completes it", async () => {
  const { createRecoveryPlanSync } = await import("./readerSync");
  const { seasonalReadingPlans } = await import("./seasonalReadingPlans");
  const { buildBibleReadingPlanView } = await import("./bibleReadingPlanView");
  const { lockedReaderState } = await import("./journalAccess");
  const { normalizeBibleReadingPlanProgress } = await import("./bibleReadingPlanProgress");
  const plan = seasonalReadingPlans.find(p => p.title.startsWith("Christmas"))!;
  const sync = createRecoveryPlanSync();
  function snapshot(revision: number, count: number) {
    const locked = lockedReaderState({
      bookmarks: [{ id: "a", reference: "John 1", book: "John", chapter: 1, createdAt: "2026-12-26", note: "private" }],
      readingPlanProgress: {
        activePlanId: plan.id, followedPlanIds: [plan.id], customPlans: [],
        completedDays: plan.days.slice(0, count).map(d => plan.id + ":" + d.day),
        startDates: { [plan.id]: "2026-12-26" }
      }
    });
    expect(locked.bookmarks?.[0]).not.toHaveProperty("note");
    const progress = normalizeBibleReadingPlanProgress(locked.readingPlanProgress)!;
    expect(sync.accept(revision)).toBe(true);
    return buildBibleReadingPlanView({
      builtInPlans: [plan], customPlans: [], activePlanId: plan.id, followedPlanIds: progress.followedPlanIds!,
      completedDayKeys: progress.completedDays, startDates: progress.startDates!,
      selectedPlanId: plan.id, selectedDay: 7, todayDateKey: "2027-01-01",
      addDaysToDateKey: (key, days) => new Date(Date.parse(key) + days * 86400000).toISOString().slice(0, 10)
    });
  }
  expect(snapshot(8, 6).dueReadings[0].day).toMatchObject({ day: 7, reference: "John 1:14-18" });
  const finished = snapshot(9, 7);
  expect(finished.dueReadings).toEqual([]);
  expect(finished.completedFollowedPlans).toEqual([plan]);
  expect(sync.accept(8)).toBe(false);
});

test("plan saves during recovery send only plan data and wait for acknowledgement", async () => {
  const { createRecoveryPlanSync } = await import("./readerSync");
  const sync = createRecoveryPlanSync();
  expect(sync.ready()).toBe(false);
  expect(sync.accept(9)).toBe(true);
  const progress = { completedDays: ["john:1"] };
  await sync.save(progress, async (revision, patch) => {
    expect(revision).toBe(9);
    expect(patch).toEqual({ readingPlanProgress: progress });
    expect(sync.accept(10)).toBe(false);
  });
  expect(sync.accept(10)).toBe(true);
});
