export type MemoryBrowseStatusFilter = "all" | "due" | "learning" | "memorized" | "archived";
export type MemoryReviewPreset =
  | "later-today"
  | "daily"
  | "tomorrow"
  | "two-days"
  | "three-days"
  | "four-days"
  | "five-days"
  | "six-days"
  | "next-week"
  | "fortnightly"
  | "three-weeks"
  | "next-month"
  | "three-months"
  | "six-months"
  | "annually";
export type MemoryHistoryEventKind = "added" | "updated" | "reviewed" | "repeated" | "scheduled" | "meditated" | "removed";
export type MemoryMilestoneGoalId =
  | "reviewsToday"
  | "reviewsThisWeek"
  | "reviewDaysThisWeek"
  | "totalReviews"
  | "versesMemorized"
  | "versesSaved"
  | "booksCovered"
  | "longestReviewRhythm"
  | "currentReviewRhythm"
  | "averagePracticePerDay"
  | "practiceDaysThisMonth"
  | "mostReviewedVerse"
  | "dueVersesCleared"
  | "firstTimeReviews";

export type MemoryBibleVerse = {
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
};

export type MemoryRhythmStats = {
  currentPracticeRhythm?: number;
  bestPracticeRhythm?: number;
  lastPracticeDayKey?: string;
};

export const MEMORY_REVIEW_OPTIONS: { id: MemoryReviewPreset; label: string; days?: number; common?: boolean }[] = [
  { id: "daily", label: "Every day", days: 1, common: true },
  { id: "three-days", label: "Every 3 days", days: 3, common: true },
  { id: "next-week", label: "Weekly", days: 7, common: true },
  { id: "next-month", label: "Monthly", days: 30, common: true },
  { id: "later-today", label: "Later today" },
  { id: "two-days", label: "Every 2 days", days: 2 },
  { id: "four-days", label: "Every 4 days", days: 4 },
  { id: "five-days", label: "Every 5 days", days: 5 },
  { id: "six-days", label: "Every 6 days", days: 6 },
  { id: "fortnightly", label: "Fortnightly", days: 14 },
  { id: "three-weeks", label: "Every 3 weeks", days: 21 },
  { id: "three-months", label: "Every 3 months", days: 90 },
  { id: "six-months", label: "Every 6 months", days: 180 },
  { id: "annually", label: "Annually", days: 365 }
];
export const COMMON_MEMORY_REVIEW_OPTIONS = MEMORY_REVIEW_OPTIONS.filter((option) => option.common);
export const MORE_MEMORY_REVIEW_OPTIONS = MEMORY_REVIEW_OPTIONS.filter((option) => !option.common);

export const MEMORY_MILESTONE_GOALS: { id: MemoryMilestoneGoalId; label: string; description: string }[] = [
  { id: "reviewsToday", label: "Reviews Today", description: "Completed memory reviews today." },
  { id: "reviewsThisWeek", label: "Reviews This Week", description: "Saved verses reviewed during the current week." },
  { id: "reviewDaysThisWeek", label: "Review Days This Week", description: "Separate days you returned to memory practice this week, including repeats." },
  { id: "totalReviews", label: "Total Reviews", description: "Lifetime memory reviews across saved verses." },
  { id: "versesMemorized", label: "Verses Memorized", description: "Saved verses that reached the memorized stage." },
  { id: "versesSaved", label: "Verses Saved", description: "Verses currently saved in Memory." },
  { id: "booksCovered", label: "Books Covered", description: "Bible books represented in reviewed memory verses." },
  { id: "longestReviewRhythm", label: "Best Practice Rhythm", description: "Your longest run of memory-practice days." },
  { id: "currentReviewRhythm", label: "Current Practice Rhythm", description: "Your active run of recent memory-practice days." },
  { id: "averagePracticePerDay", label: "Average Practice", description: "Average saved verses practised on days you use Memory." },
  { id: "practiceDaysThisMonth", label: "Practice Days This Month", description: "How many days you have practised Memory this month." },
  { id: "mostReviewedVerse", label: "Most Reviewed Verse", description: "The verse you have returned to most often." },
  { id: "dueVersesCleared", label: "Due Verses Cleared", description: "Verses reviewed today and moved out of the due list." },
  { id: "firstTimeReviews", label: "First-Time Reviews", description: "Verses receiving their first full review this week." }
];

export const DEFAULT_MEMORY_MILESTONE_IDS: MemoryMilestoneGoalId[] = [
  "currentReviewRhythm",
  "longestReviewRhythm",
  "averagePracticePerDay",
  "practiceDaysThisMonth",
  "dueVersesCleared"
];

const MEMORY_MILESTONE_LIMIT = 5;
const MEMORY_MILESTONE_GOAL_IDS = new Set(MEMORY_MILESTONE_GOALS.map((goal) => goal.id));

export const MEMORY_HISTORY_EVENT_META: Record<MemoryHistoryEventKind, { label: string; icon: string }> = {
  added: { label: "Added to Memory", icon: "add-circle-outline" },
  updated: { label: "Updated verse", icon: "create-outline" },
  reviewed: { label: "Reviewed", icon: "checkmark-circle-outline" },
  repeated: { label: "Repeated practice", icon: "refresh-outline" },
  scheduled: { label: "Review scheduled", icon: "calendar-outline" },
  meditated: { label: "Meditated", icon: "leaf-outline" },
  removed: { label: "Removed", icon: "trash-outline" }
};

export const MEMORY_SEEKING_SCRIPTURES = [
  {
    reference: "James 4:8",
    text: "Draw near to God, and he will draw near to you."
  },
  {
    reference: "Jeremiah 29:13",
    text: "You shall seek me, and find me, when you search for me with all your heart."
  },
  {
    reference: "Psalm 119:11",
    text: "I have hidden your word in my heart, that I might not sin against you."
  },
  {
    reference: "Psalm 105:4",
    text: "Seek Yahweh and his strength. Seek his face forever more."
  }
];

function normalizeBibleBookName(bookName: string) {
  return bookName === "Psalms" ? "Psalm" : bookName;
}

export function buildMemoryReference(verses: MemoryBibleVerse[]) {
  if (verses.length === 0) return "Selected verse";

  const first = verses[0];
  const last = verses[verses.length - 1];
  const book = normalizeBibleBookName(first.book_name);
  if (verses.length === 1 || first.verse === last.verse) return `${book} ${first.chapter}:${first.verse}`;
  return `${book} ${first.chapter}:${first.verse}-${last.verse}`;
}

export function buildMemoryVerseKeySet(verses: MemoryBibleVerse[], memoryVerses: { reference?: string; verseText?: string }[]) {
  const keys = new Set<string>();

  verses.forEach((verse) => {
    const key = verseMarkupKey(verse);
    if (memoryVerses.some((memoryVerse) => memoryVerseMatchesVerse(memoryVerse, verse))) keys.add(key);
  });

  return keys;
}

function verseMarkupKey(verse: MemoryBibleVerse) {
  return `${verse.book_name}:${verse.chapter}:${verse.verse}`;
}

function memoryVerseMatchesVerse(memoryVerse: { reference?: string; verseText?: string }, verse: MemoryBibleVerse) {
  if (memoryReferenceIncludesVerse(memoryVerse.reference || "", verse)) return true;

  const savedText = normalizeMemoryText(memoryVerse.verseText || "");
  const verseText = normalizeMemoryText(verse.text);
  return !!verseText && savedText.includes(verseText);
}

function memoryReferenceIncludesVerse(reference: string, verse: MemoryBibleVerse) {
  const match = reference.trim().match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
  if (!match) return false;

  const [, bookName, chapterText, startVerseText, endVerseText] = match;
  const bookMatches = normalizeBibleBookName(bookName).toLowerCase() === normalizeBibleBookName(verse.book_name).toLowerCase();
  const chapterMatches = Number(chapterText) === verse.chapter;
  const startVerse = Number(startVerseText);
  const endVerse = Number(endVerseText || startVerseText);

  return bookMatches && chapterMatches && verse.verse >= startVerse && verse.verse <= endVerse;
}

function normalizeMemoryText(text: string) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

export function memoryStatusLabel(verse: { status: string; practiceLevel?: number; reviewCount?: number }) {
  if (isMemoryVerseMemorized(verse)) return "Reviewed";
  if (verse.status === "review" || verse.status === "memorized") return "Review soon";
  if (verse.status === "learning") return "Reviewed";
  return "New";
}

// Use the same answer rules for the visible counter and the completion action.
export function memoryPracticeProgress(blanks: readonly { index: number; answer: string }[], answers: Record<number, string>) {
  let correct = 0;
  for (const blank of blanks) {
    if (normalizeMemoryAnswer(answers[blank.index] || "") === normalizeMemoryAnswer(blank.answer)) correct++;
  }
  return { correct, complete: blanks.length > 0 && correct === blanks.length };
}

export function memoryPracticeLabel(level: number) {
  if (level >= 3) return "fill every word";
  if (level === 2) return "fill every second word";
  return "read the full verse";
}

export function memoryProgressLabel(verse: { status: string; practiceLevel?: number; reviewCount?: number }) {
  if (isMemoryVerseMemorized(verse)) return "Reviewed";
  return `Step ${clampMemoryPracticeLevel(verse.practiceLevel || 1)}`;
}

export function isMemoryVerseMemorized(verse: { status: string; reviewCount?: number }) {
  return verse.status === "memorized" && (verse.reviewCount || 0) >= 2;
}

export function isMemoryVerseDue(verse: { nextReviewAt?: number; archivedAt?: number }) {
  if (verse.archivedAt) return false;
  if (!verse.nextReviewAt) return true;
  return startOfLocalDay(verse.nextReviewAt) <= startOfLocalDay(Date.now());
}

export function isTodayLocal(timestamp?: number) {
  if (!timestamp) return false;
  const date = new Date(timestamp);
  const today = new Date();
  return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate();
}

export function reviewPresetLabel(preset: MemoryReviewPreset) {
  return MEMORY_REVIEW_OPTIONS.find((option) => option.id === preset)?.label || "Review";
}

export function reviewPresetDays(preset: MemoryReviewPreset) {
  if (preset === "later-today") return 0;
  if (preset === "tomorrow") return 1;
  return MEMORY_REVIEW_OPTIONS.find((option) => option.id === preset)?.days || 30;
}

export function reviewPresetForStoredRhythm(reviewPreset?: string, reviewIntervalDays?: number, nextReviewAt?: number): MemoryReviewPreset {
  if (MEMORY_REVIEW_OPTIONS.some((option) => option.id === reviewPreset)) return reviewPreset as MemoryReviewPreset;
  if (reviewIntervalDays && reviewIntervalDays > 0) {
    const exact = MEMORY_REVIEW_OPTIONS.find((option) => option.days === reviewIntervalDays);
    if (exact) return exact.id;
  }
  return reviewPresetForDate(nextReviewAt);
}

export function memoryReviewDateLabel(nextReviewAt?: number) {
  if (!nextReviewAt) return "Review: due now";
  const todayStart = startOfLocalDay(Date.now());
  const targetStart = startOfLocalDay(nextReviewAt);
  if (targetStart < todayStart) {
    const daysOverdue = Math.max(1, Math.floor((todayStart - targetStart) / (1000 * 60 * 60 * 24)));
    if (daysOverdue === 1) return "Review: due now";
    return `Due: ${daysOverdue}d ago`;
  }
  if (targetStart === todayStart) return "Review: due now";
  const daysUntilReview = Math.max(0, Math.ceil((targetStart - todayStart) / (1000 * 60 * 60 * 24)));
  if (daysUntilReview === 1) return "Review in: 1 day";
  return `Review in: ${daysUntilReview} days`;
}

export function memoryHistoryEventLabel(event: MemoryHistoryEventKind, practiceLevel?: number) {
  if (event === "reviewed" && practiceLevel) return `Reviewed Step ${Math.max(1, Math.min(3, Math.round(practiceLevel)))}`;
  if (event === "repeated" && practiceLevel) return `Repeated Step ${Math.max(1, Math.min(3, Math.round(practiceLevel)))}`;
  return MEMORY_HISTORY_EVENT_META[event]?.label || "Memory activity";
}

export function memoryHistoryEventIcon(event: MemoryHistoryEventKind) {
  return MEMORY_HISTORY_EVENT_META[event]?.icon || "time-outline";
}

export function formatMemoryHistoryDate(value?: number) {
  if (!value) return "";
  const date = new Date(value);
  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  const sameDay = isTodayLocal(value);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
  const yesterdayEnd = yesterday + 1000 * 60 * 60 * 24;
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `Today, ${time}`;
  if (value >= yesterday && value < yesterdayEnd) return `Yesterday, ${time}`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" })
  });
}

type MemoryVerseForHistory = {
  reference: string;
  status?: string;
  createdAt?: number;
  reviewCount?: number;
  lastReviewedAt?: number;
  nextReviewAt?: number;
};

export function buildMemoryHistorySummary(
  history: { event: MemoryHistoryEventKind; createdAt: number; reference: string }[],
  verses: MemoryVerseForHistory[] = []
) {
  const reviewedEvents = history.filter((event) => event.event === "reviewed");
  const repeatedEvents = history.filter((event) => event.event === "repeated");
  const practiceEvents = history.filter((event) => event.event === "reviewed" || event.event === "repeated");
  const addedEvents = history.filter((event) => event.event === "added");
  const reviewedTodayEvents = reviewedEvents.filter((event) => isTodayLocal(event.createdAt));
  const reviewedThisWeekEvents = reviewedEvents.filter((event) => daysAgo(event.createdAt) < 7);
  const practiceThisWeekEvents = practiceEvents.filter((event) => daysAgo(event.createdAt) < 7);
  const reviewedVerses = verses.filter((verse) => (verse.reviewCount || 0) > 0);
  const reviewedToday = verses.length
    ? verses.filter((verse) => isTodayLocal(verse.lastReviewedAt)).length
    : uniqueReferenceCount(reviewedTodayEvents);
  const reviewedThisWeek = verses.length
    ? verses.filter((verse) => Boolean(verse.lastReviewedAt) && daysAgo(verse.lastReviewedAt || 0) < 7).length
    : uniqueReferenceCount(reviewedThisWeekEvents);
  const reviewDaysThisWeek = uniqueReviewDays(practiceThisWeekEvents).length;
  const mostReviewed = verses.length ? mostReviewedVerse(reviewedVerses) : mostFrequentReference(reviewedEvents);

  return {
    reviewedToday,
    reviewedThisWeek,
    reviewDaysThisWeek,
    addedCount: verses.length || addedEvents.length,
    repeatedCount: repeatedEvents.length,
    mostReviewed
  };
}

export function buildMemoryHistoryEncouragement(
  summary: { reviewedToday: number; reviewedThisWeek: number; reviewDaysThisWeek: number; addedCount: number },
  name?: string
) {
  const subject = name ? `${name}, you` : "You";
  const possessiveSubject = name ? `${name}, your` : "Your";
  if (summary.reviewedToday >= 3) return `${subject} have reviewed ${summary.reviewedToday} verses today. That is steady progress.`;
  if (summary.reviewedToday === 1) return `${subject} reviewed Scripture today. A short review can help the verse stay familiar.`;
  if (summary.reviewedToday > 1) return `${subject} reviewed ${summary.reviewedToday} verses today. Keep carrying those words with you.`;
  if (summary.reviewDaysThisWeek >= 3) return `${subject} returned to memory practice on ${summary.reviewDaysThisWeek} days this week. Keep going.`;
  if (summary.reviewedThisWeek > 0) return `${subject} have reviewed ${summary.reviewedThisWeek} verse${summary.reviewedThisWeek === 1 ? "" : "s"} this week. Review one again today whenever you’re ready.`;
  if (summary.addedCount > 0) return `${subject} have started building a memory verse list. Choose one verse and review it slowly today.`;
  return `${possessiveSubject} memory history will grow as you add and review verses. Start with one verse and let it settle in.`;
}

export function memoryVerseProgressMessage(verse: {
  status: string;
  reviewCount?: number;
  lastReviewedAt?: number;
  createdAt?: number;
}) {
  const reviewCount = verse.reviewCount || 0;
  if (reviewCount === 0) return "Newly added";
  if (isTodayLocal(verse.lastReviewedAt)) return "Reviewed today";
  if (reviewCount >= 8) return "Strong memory rhythm";
  if (reviewCount >= 4) return "Reviewed several times";
  if (reviewCount >= 2) return "Building confidence";
  return "First review complete";
}

export function memoryVerseProgressDetail(verse: {
  status: string;
  reviewCount?: number;
  lastReviewedAt?: number;
  createdAt?: number;
}) {
  const reviewCount = verse.reviewCount || 0;
  if (reviewCount === 0) return "This verse is ready for its first unhurried review.";
  if (isTodayLocal(verse.lastReviewedAt)) return "You have already returned to this verse today.";
  if (reviewCount >= 8) return "This verse has a steady review pattern behind it.";
  if (reviewCount >= 4) return "This verse is becoming familiar through repeated review.";
  if (reviewCount >= 2) return "You are starting to build confidence with this verse.";
  return "You have begun reviewing this verse.";
}

export function buildNeglectedMemoryVerses(
  verses: { reference: string; lastReviewedAt?: number; createdAt?: number; reviewCount?: number; archivedAt?: number }[],
  limit = 3
) {
  const now = Date.now();
  const day = 1000 * 60 * 60 * 24;

  return verses
    .filter((verse) => !verse.archivedAt)
    .map((verse) => {
      const lastTouchedAt = verse.lastReviewedAt || verse.createdAt || 0;
      const daysSinceReview = lastTouchedAt ? Math.floor((now - lastTouchedAt) / day) : 0;
      const threshold = (verse.reviewCount || 0) > 0 ? 7 : 3;
      return { ...verse, daysSinceReview, neglected: daysSinceReview >= threshold };
    })
    .filter((verse) => verse.neglected)
    .sort((a, b) => b.daysSinceReview - a.daysSinceReview || a.reference.localeCompare(b.reference))
    .slice(0, limit);
}

export function neglectedMemoryVerseLabel(daysSinceReview: number, reviewCount?: number) {
  if (!reviewCount) return daysSinceReview <= 1 ? "Added recently, not reviewed yet" : `Added ${daysSinceReview} days ago, not reviewed yet`;
  if (daysSinceReview <= 1) return "Reviewed recently";
  return `Not reviewed for ${daysSinceReview} days`;
}

export function buildMemoryWeeklySummary(
  history: { event: MemoryHistoryEventKind; createdAt: number; reference: string }[],
  verses: MemoryVerseForHistory[] = [],
  name?: string
) {
  const weeklyReviewed = history.filter((event) => event.event === "reviewed" && daysAgo(event.createdAt) < 7);
  const weeklyAdded = history.filter((event) => event.event === "added" && daysAgo(event.createdAt) < 7);
  const weeklyReviewedVerses = verses.filter((verse) => Boolean(verse.lastReviewedAt) && daysAgo(verse.lastReviewedAt || 0) < 7);
  const weeklyAddedVerses = verses.filter((verse) => Boolean(verse.createdAt) && daysAgo(verse.createdAt || 0) < 7);
  const weeklyReviewedCount = verses.length ? weeklyReviewedVerses.length : uniqueReferenceCount(weeklyReviewed);
  const weeklyAddedCount = verses.length ? weeklyAddedVerses.length : uniqueReferenceCount(weeklyAdded);
  const savedCount = verses.length;
  const weeklyReferences = verses.length
    ? [...weeklyReviewedVerses, ...weeklyAddedVerses].map((verse) => verse.reference)
    : [...weeklyReviewed, ...weeklyAdded].map((event) => event.reference);
  const books = uniqueBooksFromReferences(weeklyReferences);
  const nameText = name ? `, ${name}` : "";
  const bookText = books.length ? ` across ${formatWarmList(books)}` : "";

  if (weeklyReviewedCount === 0 && weeklyAddedCount === 0) {
    return "No memory activity has been recorded yet this week. An unhurried review is a good place to begin.";
  }

  if (savedCount > 0 && weeklyReviewedCount >= savedCount) {
    return `This week${nameText}, you have reviewed all ${savedCount} of your currently saved memory verse${savedCount === 1 ? "" : "s"}${bookText}. Well done!`;
  }

  const reviewedText = weeklyReviewedCount
    ? `reviewed ${weeklyReviewedCount} saved memory verse${weeklyReviewedCount === 1 ? "" : "s"}`
    : "";
  const addedText = weeklyAddedCount
    ? `added ${weeklyAddedCount} verse${weeklyAddedCount === 1 ? "" : "s"}`
    : "";
  const actionText = [reviewedText, addedText].filter(Boolean).join(" and ");
  const acrossText = books.length ? ` across ${formatWarmList(books)}` : "";
  return `This week${nameText}, you have ${actionText}${acrossText}. Keep going.`;
}

export function buildMemoryWeeklyScripture(
  history: { createdAt: number; reference?: string }[],
  verses: MemoryVerseForHistory[] = []
) {
  const seed = [
    history.length,
    verses.length,
    ...history.slice(0, 5).map((event) => `${event.reference || ""}:${event.createdAt}`)
  ].join("|");
  const index = Math.abs(hashString(seed)) % MEMORY_SEEKING_SCRIPTURES.length;
  return MEMORY_SEEKING_SCRIPTURES[index];
}

export function buildMemoryMilestones(
  history: { event: MemoryHistoryEventKind; createdAt: number; reference: string; reviewCount?: number }[],
  verses: MemoryVerseForHistory[] = [],
  selectedGoalIds: string[] = DEFAULT_MEMORY_MILESTONE_IDS,
  rhythmStats?: MemoryRhythmStats | null
) {
  const addedEvents = history.filter((event) => event.event === "added");
  const reviewedEvents = history.filter((event) => event.event === "reviewed");
  const practiceEvents = history.filter((event) => event.event === "reviewed" || event.event === "repeated");
  const reviewedEventsThisWeek = reviewedEvents.filter((event) => daysAgo(event.createdAt) < 7);
  const practiceEventsThisWeek = practiceEvents.filter((event) => daysAgo(event.createdAt) < 7);
  const reviewDaysThisWeek = uniqueReviewDays(practiceEventsThisWeek).length;
  const reviewDayKeys = uniqueReviewDays(practiceEvents);
  const averagePracticePerDay = averageUniqueReferencesPerPracticeDay(practiceEvents);
  const practiceDaysThisMonth = uniquePracticeDaysThisMonth(practiceEvents);
  const recentReviewRhythm = buildReviewRhythm(reviewDayKeys);
  const savedCurrentRhythm = typeof rhythmStats?.currentPracticeRhythm === "number"
    ? (memoryPracticeDayIsActive(rhythmStats.lastPracticeDayKey) ? Math.max(0, rhythmStats.currentPracticeRhythm) : 0)
    : null;
  const savedBestRhythm = typeof rhythmStats?.bestPracticeRhythm === "number" ? Math.max(0, rhythmStats.bestPracticeRhythm) : null;
  const reviewRhythm = {
    current: Math.max(savedCurrentRhythm ?? 0, recentReviewRhythm.current),
    longest: Math.max(savedBestRhythm ?? 0, savedCurrentRhythm ?? 0, recentReviewRhythm.longest)
  };
  const reviewedVerses = verses.filter((verse) => (verse.reviewCount || 0) > 0);
  const reviewedTodayCount = verses.length
    ? verses.filter((verse) => isTodayLocal(verse.lastReviewedAt)).length
    : uniqueReferenceCount(reviewedEvents.filter((event) => isTodayLocal(event.createdAt)));
  const reviewedThisWeekCount = verses.length
    ? verses.filter((verse) => Boolean(verse.lastReviewedAt) && daysAgo(verse.lastReviewedAt || 0) < 7).length
    : uniqueReferenceCount(reviewedEventsThisWeek);
  const memorizedCount = verses.filter((verse) => verse.status === "memorized").length;
  const dueClearedTodayCount = verses.filter(
    (verse) => isTodayLocal(verse.lastReviewedAt) && Boolean(verse.nextReviewAt) && !isMemoryVerseDue(verse)
  ).length;
  const firstTimeReviewsThisWeek = reviewedEvents.filter(
    (event) => event.reviewCount === 1 && daysAgo(event.createdAt) < 7
  );
  const uniqueAddedCount = verses.length || uniqueReferenceCount(addedEvents);
  const uniqueReviewedCount = verses.length ? reviewedVerses.length : uniqueReferenceCount(reviewedEvents);
  const totalCompletedReviews = verses.length
    ? reviewedVerses.reduce((total, verse) => total + (verse.reviewCount || 0), 0)
    : reviewedEvents.length;
  const reviewedBooks = uniqueBooksFromReferences(
    verses.length ? reviewedVerses.map((verse) => verse.reference) : reviewedEvents.map((event) => event.reference)
  );
  const firstAdded = oldestEvent(addedEvents);
  const firstReviewed = oldestEvent(reviewedEvents);
  const latestReviewed = latestReviewEvent(reviewedEvents, verses);
  const mostReviewed = mostReviewedVerse(reviewedVerses) || mostFrequentReference(reviewedEvents);
  const allMilestones: { id: MemoryMilestoneGoalId; title: string; description: string; achieved: boolean }[] = [
    {
      id: "reviewsToday",
      title: reviewedTodayCount > 0 ? `${formatReviewCountTitle(reviewedTodayCount)} Today` : "Review Today",
      description: latestReviewed
        ? `Last reviewed: ${latestReviewed.reference} on ${formatMemoryHistoryDate(latestReviewed.createdAt)}.`
        : "Review one saved verse today and your latest review will appear here.",
      achieved: reviewedTodayCount > 0
    },
    {
      id: "reviewsThisWeek",
      title: reviewedThisWeekCount > 0 ? `${formatReviewCountTitle(reviewedThisWeekCount)} This Week` : "Reviews This Week",
      description: reviewedThisWeekCount > 0
        ? `You have reviewed ${reviewedThisWeekCount} saved verse${reviewedThisWeekCount === 1 ? "" : "s"} this week.`
        : "Review a saved verse this week to start this goal.",
      achieved: reviewedThisWeekCount > 0
    },
    {
      id: "reviewDaysThisWeek",
      title: reviewDaysThisWeek > 0 ? `${formatMilestoneCount(reviewDaysThisWeek)} Review Day${reviewDaysThisWeek === 1 ? "" : "s"}` : "Review Days This Week",
      description: reviewDaysThisWeek > 0
        ? `You returned to memory practice on ${reviewDaysThisWeek} day${reviewDaysThisWeek === 1 ? "" : "s"} this week, including repeats.`
        : "Review on separate days to build a weekly rhythm.",
      achieved: reviewDaysThisWeek > 0
    },
    {
      id: "totalReviews",
      title: totalCompletedReviews > 0 ? formatReviewCountTitle(totalCompletedReviews) : "First Review",
      description: totalCompletedReviews > 0
        ? `You have completed ${totalCompletedReviews} memory review${totalCompletedReviews === 1 ? "" : "s"} across ${uniqueReviewedCount} verse${uniqueReviewedCount === 1 ? "" : "s"}.`
        : "Complete your first memory review to begin building a long-term rhythm.",
      achieved: totalCompletedReviews > 0
    },
    {
      id: "versesMemorized",
      title: memorizedCount > 0 ? `${formatMilestoneCount(memorizedCount)} Memorized` : "Verses Memorized",
      description: memorizedCount > 0
        ? `${memorizedCount} saved verse${memorizedCount === 1 ? " has" : "s have"} reached the memorized stage.`
        : "Finish step 3 on a verse to mark it memorized.",
      achieved: memorizedCount > 0
    },
    {
      id: "versesSaved",
      title: uniqueAddedCount > 0 ? `${formatMilestoneCount(uniqueAddedCount)} Saved` : "Verses Saved",
      description: uniqueAddedCount > 0
        ? `You have ${uniqueAddedCount} verse${uniqueAddedCount === 1 ? "" : "s"} saved in Memory.`
        : "Save a verse from Study or Bible to begin your memory list.",
      achieved: uniqueAddedCount > 0
    },
    {
      id: "booksCovered",
      title: reviewedBooks.length > 0 ? `${formatMilestoneCount(reviewedBooks.length)} Book${reviewedBooks.length === 1 ? "" : "s"} Covered` : "Books Covered",
      description: reviewedBooks.length > 0
        ? `Your memory reviews reach ${formatShortList(reviewedBooks)}.`
        : "Review verses from different Bible books to see breadth here.",
      achieved: reviewedBooks.length > 0
    },
    {
      id: "longestReviewRhythm",
      title: reviewRhythm.longest > 0 ? `${formatMilestoneCount(reviewRhythm.longest)}-Day Best` : "Longest Review Rhythm",
      description: reviewRhythm.longest > 0
        ? `Your best memory-practice rhythm is ${reviewRhythm.longest} day${reviewRhythm.longest === 1 ? "" : "s"}. Current rhythm: ${reviewRhythm.current} day${reviewRhythm.current === 1 ? "" : "s"}.`
        : "Review on consecutive days to begin a rhythm.",
      achieved: reviewRhythm.longest > 0
    },
    {
      id: "currentReviewRhythm",
      title: reviewRhythm.current > 0 ? `${formatMilestoneCount(reviewRhythm.current)}-Day Rhythm` : "Current Review Rhythm",
      description: reviewRhythm.current > 0
        ? `Your current memory-practice rhythm is ${reviewRhythm.current} day${reviewRhythm.current === 1 ? "" : "s"}, including repeats.`
        : "Review today to begin or continue your current rhythm.",
      achieved: reviewRhythm.current > 0
    },
    {
      id: "averagePracticePerDay",
      title: averagePracticePerDay > 0 ? `${formatAveragePracticeCount(averagePracticePerDay)} Avg/Day` : "Average Practice",
      description: averagePracticePerDay > 0
        ? `On practice days, you usually practise about ${formatAveragePracticeCount(averagePracticePerDay)} saved verse${averagePracticePerDay === 1 ? "" : "s"}.`
        : "Practise on a few days to see your usual Memory pace.",
      achieved: averagePracticePerDay > 0
    },
    {
      id: "practiceDaysThisMonth",
      title: practiceDaysThisMonth > 0 ? `${formatMilestoneCount(practiceDaysThisMonth)} Practice Day${practiceDaysThisMonth === 1 ? "" : "s"}` : "Practice Days This Month",
      description: practiceDaysThisMonth > 0
        ? `You have practised Memory on ${practiceDaysThisMonth} day${practiceDaysThisMonth === 1 ? "" : "s"} this month.`
        : "Practise this month and your monthly rhythm will appear here.",
      achieved: practiceDaysThisMonth > 0
    },
    {
      id: "mostReviewedVerse",
      title: "Most Reviewed Verse",
      description: mostReviewed
        ? `${mostReviewed.reference} has been reviewed ${mostReviewed.count} time${mostReviewed.count === 1 ? "" : "s"}.`
        : "Your most reviewed verse will appear after you practise.",
      achieved: !!mostReviewed
    },
    {
      id: "dueVersesCleared",
      title: dueClearedTodayCount > 0 ? `${formatMilestoneCount(dueClearedTodayCount)} Cleared Today` : "Due Verses Cleared",
      description: dueClearedTodayCount > 0
        ? `${dueClearedTodayCount} due verse${dueClearedTodayCount === 1 ? " has" : "s have"} been reviewed and moved forward today.`
        : "Review due verses today to clear them from the due list.",
      achieved: dueClearedTodayCount > 0
    },
    {
      id: "firstTimeReviews",
      title: firstTimeReviewsThisWeek.length > 0 ? `${formatMilestoneCount(uniqueReferenceCount(firstTimeReviewsThisWeek))} First-Time Review${uniqueReferenceCount(firstTimeReviewsThisWeek) === 1 ? "" : "s"}` : "First-Time Reviews",
      description: firstTimeReviewsThisWeek.length > 0
        ? `${uniqueReferenceCount(firstTimeReviewsThisWeek)} verse${uniqueReferenceCount(firstTimeReviewsThisWeek) === 1 ? "" : "s"} received a first full review this week.`
        : "Review a newly saved verse for the first time this week.",
      achieved: firstTimeReviewsThisWeek.length > 0
    }
  ];
  const starterMilestones: { id: MemoryMilestoneGoalId; title: string; description: string; achieved: boolean }[] = [
    {
      id: "versesSaved",
      title: "First verse added",
      description: firstAdded
        ? `${firstAdded.reference} was the first verse added to Memory on ${formatMemoryHistoryDate(firstAdded.createdAt)}.`
        : "Your first saved memory verse will appear here.",
      achieved: addedEvents.length > 0
    },
    {
      id: "totalReviews",
      title: "First full review",
      description: firstReviewed
        ? `${firstReviewed.reference} was the first verse you reviewed from memory on ${formatMemoryHistoryDate(firstReviewed.createdAt)}.`
        : "Your first completed memory review will appear here.",
      achieved: reviewedEvents.length > 0
    },
  ];
  const selectedIds = normalizeMemoryMilestoneIds(selectedGoalIds, false);
  const selectedMilestones = selectedIds
    .map((id) => allMilestones.find((milestone) => milestone.id === id))
    .filter((milestone): milestone is { id: MemoryMilestoneGoalId; title: string; description: string; achieved: boolean } => Boolean(milestone));

  const achievedOngoing = selectedMilestones.filter((milestone) => milestone.achieved);
  const nextOngoing = selectedMilestones.find((milestone) => !milestone.achieved);
  const achievedStarter = starterMilestones.filter((milestone) => milestone.achieved);
  const nextStarter = starterMilestones.find((milestone) => !milestone.achieved);
  return [
    ...achievedOngoing,
    ...(nextOngoing ? [nextOngoing] : []),
    ...achievedStarter,
    ...(nextStarter ? [nextStarter] : [])
  ].filter((milestone, index, milestones) => milestones.findIndex((item) => item.id === milestone.id) === index).slice(0, MEMORY_MILESTONE_LIMIT);
}

export function normalizeMemoryMilestoneIds(ids?: string[], fillDefaults = true) {
  const cleaned = (ids || []).filter((id): id is MemoryMilestoneGoalId => MEMORY_MILESTONE_GOAL_IDS.has(id as MemoryMilestoneGoalId));
  const withFallbacks = fillDefaults ? [...cleaned, ...DEFAULT_MEMORY_MILESTONE_IDS, ...MEMORY_MILESTONE_GOALS.map((goal) => goal.id)] : cleaned;
  return Array.from(new Set(withFallbacks)).slice(0, MEMORY_MILESTONE_LIMIT);
}

function oldestEvent<T extends { createdAt: number }>(events: T[]) {
  return events.slice().sort((a, b) => a.createdAt - b.createdAt)[0] || null;
}

function latestReviewEvent(
  events: { createdAt: number; reference: string }[],
  verses: MemoryVerseForHistory[]
) {
  const latestEvent = events.slice().sort((a, b) => b.createdAt - a.createdAt)[0] || null;
  if (latestEvent) return latestEvent;

  return verses
    .filter((verse) => verse.lastReviewedAt)
    .map((verse) => ({ reference: verse.reference, createdAt: verse.lastReviewedAt || 0 }))
    .sort((a, b) => b.createdAt - a.createdAt)[0] || null;
}

function daysAgo(timestamp: number) {
  return (Date.now() - timestamp) / (1000 * 60 * 60 * 24);
}

function uniqueReviewDays(events: { createdAt: number }[]) {
  const keys = new Set<string>();
  events.forEach((event) => {
    const date = new Date(event.createdAt);
    keys.add(`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`);
  });
  return Array.from(keys);
}

function averageUniqueReferencesPerPracticeDay(events: { createdAt: number; reference: string }[]) {
  const dayReferences = new Map<string, Set<string>>();
  events.forEach((event) => {
    const key = localDayKeyFromTimestamp(event.createdAt);
    if (!key) return;
    const reference = normalizeMemoryText(event.reference);
    if (!reference) return;
    const references = dayReferences.get(key) || new Set<string>();
    references.add(reference);
    dayReferences.set(key, references);
  });

  if (dayReferences.size === 0) return 0;
  const total = Array.from(dayReferences.values()).reduce((sum, references) => sum + references.size, 0);
  return total / dayReferences.size;
}

function uniquePracticeDaysThisMonth(events: { createdAt: number }[]) {
  const now = new Date();
  const keys = new Set<string>();
  events.forEach((event) => {
    const date = new Date(event.createdAt);
    if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) {
      const key = localDayKeyFromTimestamp(event.createdAt);
      if (key) keys.add(key);
    }
  });
  return keys.size;
}

function localDayKeyFromTimestamp(timestamp: number) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "";
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function buildReviewRhythm(dayKeys: string[]) {
  if (dayKeys.length === 0) return { current: 0, longest: 0 };

  const days = dayKeys
    .map((key) => {
      const [year, month, day] = key.split("-").map((part) => Number(part));
      return new Date(year, month, day).getTime();
    })
    .filter((time) => Number.isFinite(time))
    .sort((a, b) => a - b);

  let longest = 1;
  let currentRun = 1;
  for (let index = 1; index < days.length; index += 1) {
    const previous = days[index - 1];
    const current = days[index];
    const diffDays = Math.round((current - previous) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      currentRun += 1;
    } else if (diffDays > 1) {
      currentRun = 1;
    }
    longest = Math.max(longest, currentRun);
  }

  const today = startOfLocalDay(Date.now());
  const yesterday = today - 1000 * 60 * 60 * 24;
  const lastDay = days[days.length - 1];
  const current = lastDay === today || lastDay === yesterday ? currentRun : 0;
  return { current, longest };
}

function memoryPracticeDayIsActive(dayKey?: string) {
  if (!dayKey) return false;
  const [year, month, day] = dayKey.split("-").map((part) => Number(part));
  if (!year || !month || !day) return false;
  const dayTime = new Date(year, month - 1, day).getTime();
  const today = startOfLocalDay(Date.now());
  const yesterday = today - 1000 * 60 * 60 * 24;
  return dayTime === today || dayTime === yesterday;
}

function uniqueReferenceCount(events: { reference: string }[]) {
  return new Set(events.map((event) => normalizeMemoryText(event.reference))).size;
}

function uniqueBooksFromReferences(references: string[]) {
  return Array.from(new Set(references.map((reference) => parseMemoryReference(reference).book).filter(Boolean))).slice(0, 3);
}

function formatShortList(items: string[]) {
  if (items.length <= 1) return items[0] || "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function formatWarmList(items: string[]) {
  if (items.length <= 1) return items[0] || "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return hash;
}

function formatMilestoneCount(count: number) {
  const words: Record<number, string> = {
    1: "One",
    2: "Two",
    3: "Three",
    4: "Four",
    5: "Five",
    6: "Six",
    7: "Seven",
    8: "Eight",
    9: "Nine",
    10: "Ten",
    11: "Eleven",
    12: "Twelve",
    13: "Thirteen",
    14: "Fourteen",
    15: "Fifteen",
    16: "Sixteen",
    17: "Seventeen",
    18: "Eighteen",
    19: "Nineteen",
    20: "Twenty",
    25: "Twenty-Five",
    50: "Fifty",
    75: "Seventy-Five",
    100: "One Hundred"
  };
  return words[count] || String(count);
}

function formatReviewCountTitle(count: number) {
  return `${formatMilestoneCount(count)} Review${count === 1 ? "" : "s"}`;
}

function formatAveragePracticeCount(count: number) {
  if (count <= 0) return "0";
  return Number.isInteger(count) ? String(count) : count.toFixed(1);
}

function mostFrequentReference(events: { reference: string }[]) {
  const counts = new Map<string, number>();
  events.forEach((event) => counts.set(event.reference, (counts.get(event.reference) || 0) + 1));
  return Array.from(counts.entries())
    .map(([reference, count]) => ({ reference, count }))
    .sort((a, b) => b.count - a.count || a.reference.localeCompare(b.reference))[0] || null;
}

function mostReviewedVerse(verses: MemoryVerseForHistory[]) {
  return verses
    .map((verse) => ({ reference: verse.reference, count: verse.reviewCount || 0 }))
    .filter((verse) => verse.count > 0)
    .sort((a, b) => b.count - a.count || a.reference.localeCompare(b.reference))[0] || null;
}

export function reviewPresetForDate(nextReviewAt?: number, reviewIntervalDays?: number): MemoryReviewPreset {
  if (reviewIntervalDays && reviewIntervalDays > 0) {
    const exact = MEMORY_REVIEW_OPTIONS.find((option) => option.days === reviewIntervalDays);
    if (exact) return exact.id;
  }
  if (!nextReviewAt) return "later-today";

  const daysUntilReview = Math.round((startOfLocalDay(nextReviewAt) - startOfLocalDay(Date.now())) / (1000 * 60 * 60 * 24));
  if (daysUntilReview <= 0) return "later-today";
  const exact = MEMORY_REVIEW_OPTIONS.find((option) => option.days === daysUntilReview);
  if (exact) return exact.id;
  if (daysUntilReview <= 1) return "daily";
  if (daysUntilReview <= 2) return "two-days";
  if (daysUntilReview <= 5) return "three-days";
  if (daysUntilReview <= 14) return "next-week";
  if (daysUntilReview <= 21) return "three-weeks";
  if (daysUntilReview <= 90) return "three-months";
  if (daysUntilReview <= 180) return "six-months";
  return "annually";
}

function startOfLocalDay(timestamp: number) {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function buildMemoryQueueSections(verses: any[]) {
  const byReviewTime = (a: any, b: any) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0) || (b.updatedAt || 0) - (a.updatedAt || 0);
  const byRecent = (a: any, b: any) => (b.updatedAt || 0) - (a.updatedAt || 0);
  const due = verses.filter(isMemoryVerseDue).sort(byReviewTime);
  const reviewed = verses.filter((verse) => !verse.archivedAt && !isMemoryVerseDue(verse)).sort(byRecent);

  return [
    { title: "Due for Review", description: "Start here. These verses are ready for today’s review.", verses: due },
    { title: "Reviewed", description: "Verses already reviewed or resting until their next review.", verses: reviewed }
  ].filter((section) => section.verses.length > 0);
}

export function includeActiveMemoryPracticeVerse<T extends { _id: unknown }>(
  sections: { title: string; description: string; verses: T[] }[],
  activeVerse?: T
) {
  if (!activeVerse || sections.some((section) => section.verses.some((verse) => String(verse._id) === String(activeVerse._id)))) {
    return sections;
  }
  return [
    { title: "Current practice", description: "Finish this verse to continue your review.", verses: [activeVerse] },
    ...sections
  ];
}

export function dueMemoryVersesForCollection(verses: any[], collectionName = "all") {
  return (buildMemoryQueueSections(verses).find((section) => section.title === "Due for Review")?.verses || [])
    .filter((verse) => collectionName === "all" || getMemoryVerseCollections(verse).includes(collectionName));
}

export function buildMemoryBrowseSections(verses: any[], searchTerm: string, bookFilter: string, chapterFilter: string, statusFilter: MemoryBrowseStatusFilter, collectionFilter = "all") {
  const search = normaliseMemorySearch(searchTerm);
  const filtered = verses
    .filter((verse) => matchesMemorySearch(verse, search))
    .filter((verse) => bookFilter === "all" || memoryFilterReference(verse.reference).book === bookFilter)
    .filter((verse) => chapterFilter === "all" || memoryChapterKey(memoryFilterReference(verse.reference)) === chapterFilter.replace(/^Psalm:/, "Psalms:"))
    .filter((verse) => matchesMemoryStatusFilter(verse, statusFilter))
    .filter((verse) => collectionFilter === "all" || getMemoryVerseCollections(verse).includes(collectionFilter))
    .sort((a, b) => {
      const aReference = parseMemoryReference(a.reference);
      const bReference = parseMemoryReference(b.reference);
      return (
        aReference.book.localeCompare(bReference.book) ||
        aReference.chapter - bReference.chapter ||
        aReference.verse - bReference.verse ||
        (b.updatedAt || 0) - (a.updatedAt || 0)
      );
    });
  const groups = new Map<string, any[]>();

  filtered.forEach((verse) => {
    const parsed = parseMemoryReference(verse.reference);
    const key = parsed.chapter ? `${parsed.book} ${parsed.chapter}` : parsed.book;
    groups.set(key, [...(groups.get(key) || []), verse]);
  });

  return Array.from(groups.entries()).map(([title, groupedVerses]) => ({
    title,
    description: `${groupedVerses.length} saved ${groupedVerses.length === 1 ? "verse" : "verses"}`,
    verses: groupedVerses
  }));
}

export function buildMemoryCollectionOptions(verses: any[], savedNames: string[] = []) {
  const counts = new Map<string, number>(savedNames.map((name) => [name, 0]));
  verses.forEach((verse) => {
    getMemoryVerseCollections(verse).forEach((collection: string) => {
      counts.set(collection, (counts.get(collection) || 0) + 1);
    });
  });

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function memoryVersesForCollectionFilters(verses: any[], collectionName: string, status: MemoryBrowseStatusFilter) {
  const active = verses.filter((verse) => !verse.archivedAt);
  const inCollection = collectionName === "all"
    ? active
    : active.filter((verse) => getMemoryVerseCollections(verse).includes(collectionName));
  return inCollection.filter((verse) => matchesMemoryStatusFilter(verse, status));
}

export function buildMemoryCollectionCards(verses: any[], customOrder: string[] = [], savedNames: string[] = []) {
  const active = verses.filter((verse) => !verse.archivedAt);
  const due = active.filter(isMemoryVerseDue);
  const order = new Map(customOrder.map((name, index) => [name, index]));
  return [
    { key: "all", name: "All Verses", count: active.length, dueCount: due.length },
    ...buildMemoryCollectionOptions(active, savedNames).sort((a, b) =>
      (order.get(a.name) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.name) ?? Number.MAX_SAFE_INTEGER)
    ).map((collection) => ({
      key: `custom:${collection.name}`,
      name: collection.name,
      count: collection.count,
      dueCount: due.filter((verse) => getMemoryVerseCollections(verse).includes(collection.name)).length
    }))
  ];
}

export function getMemoryVerseCollections(verse: any) {
  return Array.isArray(verse?.collections)
    ? verse.collections.map((collection: unknown) => String(collection || "").trim()).filter(Boolean)
    : [];
}

export function buildMemoryBookOptions(verses: any[]) {
  const counts = new Map<string, number>();
  verses.forEach((verse) => {
    const book = memoryFilterReference(verse.reference).book;
    counts.set(book, (counts.get(book) || 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([book, count]) => ({ book, count }))
    .sort((a, b) => a.book.localeCompare(b.book));
}

export function buildMemoryChapterOptions(verses: any[], bookFilter: string) {
  const counts = new Map<string, { label: string; count: number; chapter: number; book: string }>();
  verses.forEach((verse) => {
    const parsed = memoryFilterReference(verse.reference);
    if (bookFilter !== "all" && parsed.book !== bookFilter) return;

    const key = memoryChapterKey(parsed);
    const current = counts.get(key);
    counts.set(key, {
      label: parsed.chapter ? `${parsed.book} ${parsed.chapter}` : parsed.book,
      count: (current?.count || 0) + 1,
      chapter: parsed.chapter,
      book: parsed.book
    });
  });

  return Array.from(counts.entries())
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => a.book.localeCompare(b.book) || a.chapter - b.chapter);
}

// The picker uses the canonical book name, while saved verses often use "Psalm".
function memoryFilterReference(reference: string) {
  const parsed = parseMemoryReference(reference);
  if (parsed.book === "Psalm") parsed.book = "Psalms";
  return parsed;
}

function normaliseMemorySearch(value: string) {
  return value.toLowerCase().trim().replace(/\bpsalms\b/g, "psalm")
    .replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/\s*([:-])\s*/g, "$1").replace(/\s+/g, " ");
}

function matchesMemorySearch(verse: any, search: string) {
  if (!search) return true;
  const text = [verse.reference, verse.verseText, verse.translationName, memoryStatusLabel(verse)]
    .filter(Boolean).join(" ");
  return normaliseMemorySearch(text).includes(search);
}

function matchesMemoryStatusFilter(verse: any, statusFilter: MemoryBrowseStatusFilter) {
  if (statusFilter === "all") return true;
  if (statusFilter === "archived") return Boolean(verse.archivedAt);
  if (verse.archivedAt) return false;
  if (statusFilter === "memorized") return isMemoryVerseMemorized(verse);
  if (statusFilter === "due") return isMemoryVerseDue(verse);
  return !isMemoryVerseDue(verse);
}

export function parseMemoryReference(reference: string) {
  const match = reference.trim().match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?/);
  return {
    book: match ? match[1] : "Other",
    chapter: match ? Number(match[2]) : 0,
    verse: match ? Number(match[3]) : 0,
    endVerse: match?.[4] ? Number(match[4]) : 0
  };
}

function memoryChapterKey(reference: { book: string; chapter: number }) {
  return `${reference.book}:${reference.chapter || 0}`;
}

export function clampMemoryPracticeLevel(level: number) {
  return Math.max(1, Math.min(3, Math.round(level || 1)));
}

export function buildMemoryPracticeText(verse: { reference?: string; verseText?: string }) {
  const verseText = (verse.verseText || "").trim();
  const reference = memoryReferenceSuffix(verse.reference || "");
  return reference ? `${verseText} ${reference}`.trim() : verseText;
}

function memoryReferenceSuffix(reference: string) {
  const parsed = parseMemoryReference(reference);
  if (!parsed.chapter || !parsed.verse) return "";
  if (parsed.endVerse && parsed.endVerse !== parsed.verse) return `${parsed.book} ${parsed.chapter}:${parsed.verse}-${parsed.endVerse}`;
  return `${parsed.book} ${parsed.chapter}:${parsed.verse}`;
}

export function buildMemoryPracticeTokens(text: string, level: number, stepTwoOffset: number) {
  let wordIndex = 0;
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => {
      const isWord = normalizeMemoryAnswer(word).length > 0;
      const blank = isWord && (level >= 3 || (level === 2 && wordIndex % 2 === stepTwoOffset));
      if (isWord) wordIndex += 1;
      return { index, text: word, answer: word, blank };
    });
}

export function memoryAnswerIsReference(answer: string) {
  return /^\d+:\d+(?:-\d+)?$/.test(answer.trim());
}

export function formatMemoryBlankValue(answer: string, value: string) {
  const referenceMatch = answer.trim().match(/^(\d+):(\d+)(?:-(\d+))?$/);
  if (!referenceMatch) return value;

  const digits = value.replace(/\D/g, "");
  const chapter = referenceMatch[1];
  const verse = referenceMatch[2];
  const endVerse = referenceMatch[3] || "";
  const chapterLength = chapter.length;
  const verseLength = verse.length;

  if (digits.length <= chapterLength) return digits;
  const typedChapter = digits.slice(0, chapterLength);
  const typedVerse = digits.slice(chapterLength, chapterLength + verseLength);
  const typedEndVerse = endVerse ? digits.slice(chapterLength + verseLength, chapterLength + verseLength + endVerse.length) : "";

  return `${typedChapter}:${typedVerse}${typedEndVerse ? `-${typedEndVerse}` : ""}`;
}

export function normalizeMemoryAnswer(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function memoryBlankWidth(answer: string, compact = false) {
  const letters = answer.replace(/[^a-z0-9]/gi, "").length;
  return Math.max(compact ? 44 : 48, Math.min(compact ? 142 : 170, letters * (compact ? 11 : 12) + 26));
}

export function memoryHintText(answer: string, hintLevel = 1) {
  const cleaned = answer.replace(/[^a-z0-9]/gi, "");
  if (!cleaned) return "";
  const revealCount = memoryHintRevealCount(answer, hintLevel);
  if (revealCount >= cleaned.length) return cleaned;
  return `${cleaned.slice(0, revealCount)}${"_".repeat(Math.max(1, Math.min(8, cleaned.length - revealCount)))}`;
}

export function memoryHintRevealCount(answer: string, hintLevel: number) {
  const length = answer.replace(/[^a-z0-9]/gi, "").length;
  return Math.max(1, Math.min(length, Math.round(hintLevel || 1)));
}
