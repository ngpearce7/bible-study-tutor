/** Serialize local edits while retaining compare-and-swap protection across devices. */
export function createReaderSyncQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  let lastRevision = 0;
  let failed = false;
  return {
    save(baseRevision: number, commit: (revision: number) => Promise<unknown>, mode: "optimistic" | "server-only" = "optimistic") {
      const job = tail.then(async () => {
        if (failed) throw new Error("Reader synchronization paused after a failed save");
        const expected = Math.max(baseRevision, lastRevision);
        await commit(expected);
        lastRevision = expected + 1;
      });
      // A rejected server-only edit left no local changes to reconcile.
      tail = job.catch(() => { if (mode === "optimistic") failed = true; });
      return job;
    }
  };
}
