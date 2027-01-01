export type JournalSource =
  | "personalEntries"
  | "sessions"
  | "drafts"
  | "checkins"
  | "communityPosts";
export type JournalFilter =
  | "archive"
  | "all"
  | "personal"
  | "pinned"
  | "drafts"
  | "studies"
  | "meditations"
  | "checkins"
  | "highlights"
  | "reviews";

export function includesJournalSource(
  filter: JournalFilter,
  source: JournalSource,
) {
  switch (filter) {
    case "personal":
      return source === "personalEntries";
    case "studies":
    case "meditations":
    case "reviews":
      return source === "sessions";
    case "drafts":
      return source === "drafts";
    case "highlights":
      return source === "sessions" || source === "drafts";
    case "checkins":
      return source === "checkins" || source === "communityPosts";
    case "pinned":
      return source !== "drafts";
    default:
      return true;
  }
}

// The Home summary is a bounded sample. When it fills, include both active
// and archived sessions, since archiving doesn't cancel a scheduled review.
export function journalReviews<
  T extends { _id: string; reviewStatus?: string; reviewAt?: number },
>(summary: T[], active: T[], archived: T[], now: number) {
  const unique = new Map<string, T>();
  for (const row of [...summary, ...active, ...archived])
    unique.set(row._id, row);
  return [...unique.values()].filter(
    (row) =>
      row.reviewStatus === "scheduled" &&
      row.reviewAt !== undefined &&
      row.reviewAt <= now,
  );
}

export function groupJournalHistory<
  T extends { createdAt?: number; completedAt?: number; updatedAt?: number },
>(entries: T[], now: number) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const week = new Date(today);
  week.setDate(today.getDate() - 7);
  const groups = new Map<number, { title: string; entries: T[] }>();
  for (const entry of entries) {
    const timestamp =
      entry.createdAt ?? entry.completedAt ?? entry.updatedAt ?? now;
    const date = new Date(timestamp);
    const bucket =
      timestamp >= +today
        ? 3
        : timestamp >= +yesterday
          ? 2
          : timestamp >= +week
            ? 1
            : 0;
    // Bucket timestamps keep the recent groups ahead of earlier months.
    const key =
      bucket === 3
        ? +today
        : bucket === 2
          ? +yesterday
          : bucket === 1
            ? +week
            : new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    if (!groups.has(key)) {
      const title =
        bucket === 3
          ? "Today"
          : bucket === 2
            ? "Yesterday"
            : bucket === 1
              ? "Past week"
              : date.toLocaleDateString(undefined, {
                  month: "long",
                  year: "numeric",
                });
      groups.set(key, { title, entries: [] });
    }
    groups.get(key)!.entries.push(entry);
  }
  return [...groups.keys()]
    .sort((a, b) => b - a)
    .map((key) => groups.get(key)!);
}
