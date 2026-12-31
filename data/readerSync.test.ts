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
