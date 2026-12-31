/** Serialize local edits while retaining compare-and-swap protection across devices. */
export function createReaderSyncQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  let lastRevision: number | undefined;
  let failed = false;
  let pendingEdits = 0;
  return {
    // The server stamps plan progress and sorts completed days. A byte-for-byte
    // echo of the local reader object may never arrive, even after a good save.
    acceptSnapshot(revision: number) {
      if (failed || pendingEdits || revision < (lastRevision ?? 0)) return false;
      lastRevision = revision;
      return true;
    },
    save(baseRevision: number, commit: (revision: number) => Promise<unknown>, mode: "optimistic" | "server-only" = "optimistic") {
      // A newer subscription result can still be waiting behind an edit.
      // Never use its revision to authorise a write based on older data.
      const base = lastRevision ?? baseRevision;
      if (mode === "optimistic") pendingEdits++;
      const job = tail.then(async () => {
        if (failed) throw new Error("Reader synchronization paused after a failed save");
        const expected = Math.max(base, lastRevision ?? 0);
        await commit(expected);
        lastRevision = Math.max(lastRevision ?? 0, expected + 1);
      });
      // A rejected server-only edit left no local changes to reconcile.
      tail = job.catch(() => { if (mode === "optimistic") failed = true; });
      return job.finally(() => {
        if (mode === "optimistic") pendingEdits--;
      });
    }
  };
}

// While a previous reader edit awaits recovery, use only the account's plan
// section. Never merge a new plan edit into the unopened recovery payload.
export function createRecoveryPlanSync() {
  const queue = createReaderSyncQueue();
  let appliedRevision: number | undefined;
  return {
    accept(revision: number) {
      if (revision === appliedRevision || !queue.acceptSnapshot(revision)) return false;
      appliedRevision = revision;
      return true;
    },
    ready() { return appliedRevision !== undefined; },
    save<T>(readingPlanProgress: T, commit: (baseRevision: number, state: { readingPlanProgress: T }) => Promise<unknown>) {
      if (appliedRevision === undefined) return Promise.reject(new Error("Plan progress is still loading"));
      return queue.save(appliedRevision, revision => commit(revision, { readingPlanProgress }));
    }
  };
}
