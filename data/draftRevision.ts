// The document ID distinguishes a recreated draft from a previous draft for
// the same passage. Only the server advances the timestamp.
export function draftRevision(row: { _id: string; updatedAt: number } | null) {
  return row ? row._id + ":" + row.updatedAt : "new";
}

export function isDraftConflict(error: unknown) {
  return (error as { data?: unknown } | null)?.data === "DRAFT_CONFLICT" || String(error).includes("DRAFT_CONFLICT");
}

export function createDraftSync() {
  let base: string | undefined;
  let tail = Promise.resolve();
  let pending = 0;
  let conflict = false;
  return {
    dirty: false,
    reviewRemaining: false,
    edit: 0,
    get base() { return base; },
    get pending() { return pending > 0; },
    get conflict() { return conflict; },
    adopt(revision: string) {
      base = revision;
      conflict = false;
    },
    pause() { conflict = true; },
    save(commit: (revision: string) => Promise<{ id: string; revision: string }>) {
      pending++;
      const job = tail.then(async () => {
        if (conflict || base === undefined) throw Error("DRAFT_CONFLICT");
        const result = await commit(base);
        base = result.revision;
        return result.id;
      });
      tail = job.then(() => {}, error => { if (isDraftConflict(error)) conflict = true; });
      return job.finally(() => { pending--; });
    }
  };
}
