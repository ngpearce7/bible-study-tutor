// These tabs can display writing as soon as they mount, including bookmark notes.
export function needsJournalUnlock(tab: string) {
  return ["study", "journal", "memory", "accountability", "bible"].includes(tab);
}

const privateQueries = new Set([
  "study:recentSessions", "study:recentDrafts", "study:draftForPassage",
  "study:dueStudyReviews", "accountability:recentCheckins", "memory:list"
]);
export const skipWhileLocked = (name: string) => privateQueries.has(name);

export function lockedReaderState<T extends { bookmarks?: unknown }>(state: T) {
  const { bookmarks: _hidden, ...publicState } = state;
  return publicState;
}
