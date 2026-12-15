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

export const browseTabs = ["bible", "memory", "accountability"] as const;
export type BrowseTab = typeof browseTabs[number];
export type BrowseChoices = Record<BrowseTab, boolean>;

export function browseChoices(stored: string | null): BrowseChoices {
  if (stored === null) return { bible: true, memory: false, accountability: false };
  let prefs;
  try { prefs = JSON.parse(stored); } catch { /* Fail closed on invalid data. */ }
  return { bible: prefs?.bible === true, memory: prefs?.memory === true, accountability: prefs?.accountability === true };
}

export function lockedBrowseTab(tab: string, choices?: BrowseChoices): BrowseTab | undefined {
  return browseTabs.find(key => key === tab && choices?.[key]);
}

// Never pass whole memory records to the read-only view. Only show verses
// from this encrypted profile, including when the query is refreshing.
export function browseVerses(rows: { profileId: string; privateVersion?: number; archivedAt?: number; reference: string; verseText: string }[], profile: string) {
  return rows.filter(row => row.profileId === profile && row.privateVersion === 1 && !row.archivedAt)
    .map(({ reference, verseText }) => ({ reference, verseText }));
}
