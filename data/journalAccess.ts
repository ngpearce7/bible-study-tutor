import type { Doc } from "../convex/_generated/dataModel";

// These tabs can display writing as soon as they mount, including bookmark notes.
export function needsJournalUnlock(tab: string) {
  return ["study", "journal", "memory", "accountability", "bible"].includes(tab);
}

const privateQueries = new Set([
  "study:journalPage", "study:recentSessions", "study:recentDrafts", "study:draftForPassage",
  "study:dueStudyReviews", "accountability:recentCheckins", "memory:list"
]);
export const skipWhileLocked = (name: string) => privateQueries.has(name);

export function lockedReaderState(state: NonNullable<Doc<"profiles">["bibleReaderState"]>) {
  const { bookmarks, ...reader } = state;
  return { ...reader, bookmarks: bookmarks?.filter(b => b.bookmarked !== false)
    .map(({ id, book, chapter, startVerse, endVerse, reference, createdAt }) =>
      ({ id, book, chapter, startVerse, endVerse, reference, createdAt, bookmarked: true })) };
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

// Keep the practice and scheduling fields, never note contents or unknown fields.
export function browseVerses(rows: Doc<"memoryVerses">[], profile: string) {
  return rows.filter(row => row.profileId === profile && row.privateVersion === 1)
    .map(({ _id, profileId, reference, verseText, translationName, collections, status, practiceLevel,
      reviewCount, lastReviewedAt, nextReviewAt, reviewPreset, reviewIntervalDays, archivedAt, createdAt, updatedAt, note }) =>
      ({ _id, profileId, reference, verseText, translationName, collections, status, practiceLevel,
        reviewCount, lastReviewedAt, nextReviewAt, reviewPreset, reviewIntervalDays, archivedAt, createdAt, updatedAt,
        hasPrivateNote: !!note }));
}

// Publish the initial selection atomically. Later edits update one preference
// each so a phone and laptop changing different tabs cannot undo each other.
export const browsePreference = "lockedBrowseV1";
export function accountBrowseChoices(prefs?: Record<string, unknown>): BrowseChoices | undefined {
  const saved = prefs?.[browsePreference];
  if (saved === undefined) return undefined;
  const result = browseChoices("");
  if (!Array.isArray(saved) || !saved.every(tab => browseTabs.includes(tab))) return result;
  for (const tab of browseTabs) {
    const value = prefs?.[browsePreference + "." + tab];
    result[tab] = value === undefined ? saved.includes(tab) : value === true;
  }
  return result;
}
