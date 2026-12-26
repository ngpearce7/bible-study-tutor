import { protect, reveal } from "./deviceCipher";
import AsyncStorage from "./deviceStorage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import {
  MAX_ACKNOWLEDGED_BIBLE_READING_CARE_NOTES,
  MAX_BIBLE_READING_PLAN_COMPLETION_COUNT,
  MAX_CUSTOM_BIBLE_READING_PLANS,
  MAX_STORED_BIBLE_READING_PLAN_IDS,
  emptyBibleReadingPlanProgress,
  normalizeBibleReadingPlanProgress,
  type StoredBibleReadingPlanProgress
} from "@/data/bibleReadingPlanProgress";

export type StoredBibleTranslation = "bsb" | "web" | "kjv";
export type StoredAppearanceMode = "light" | "dark" | "system";
export type StoredBibleReaderPosition = { book: string; chapter: number };
export type StoredBibleReaderHistoryItem = { book: string; chapter: number; reference: string; translation: StoredBibleTranslation; updatedAt: string };
export type StoredBibleReadChapters = Record<string, number[]>;
export type StoredBibleBookmark = {
  id: string;
  book: string;
  chapter: number;
  startVerse?: number;
  endVerse?: number;
  reference: string;
  bookmarked?: boolean;
  note?: string;
  createdAt: string;
};
export type StoredCheckinPartner = { id: string; name: string; contactNote?: string };
export type StoredStudyPanelKey = "community" | "plan" | "feedback" | "helps";
export type StoredCollapsedStudyPanels = Record<StoredStudyPanelKey, boolean>;
export type StoredMemoryReviewSort = "oldest" | "newest";
export type StoredMemoryReviewSorts = {
  due: StoredMemoryReviewSort;
  reviewed: StoredMemoryReviewSort;
};
export type StoredDevotionalTextSize = "normal" | "large" | "larger";

const pinnedJournalEntriesKey = "bible-study-tutor-pinned-journal-entries";
const completedPlanDaysKey = "bible-study-tutor-completed-plan-days";
const checkinPartnersKey = "bible-study-tutor-checkin-partners";
const activeCheckinPartnerKey = "bible-study-tutor-active-checkin-partner";
const bibleTranslationKey = "bible-study-tutor-bible-translation";
const bibleReaderPositionKey = "bible-study-tutor-bible-reader-position";
const bibleReaderHistoryKey = "bible-study-tutor-bible-reader-history";
const bibleReadChaptersKey = "bible-study-tutor-bible-read-chapters";
const bibleReadingPlanProgressKey = "bible-study-tutor-bible-reading-plan-progress";
const bibleBookmarksKey = "bible-study-tutor-bible-bookmarks";
const studyFocusModeKey = "bible-study-tutor-study-focus-mode";
const tutorCoachingEnabledKey = "bible-study-tutor-coaching-enabled";
const collapsedStudyPanelsKey = "bible-study-tutor-collapsed-study-panels";
const customWritingPromptsKey = "bible-study-tutor-custom-writing-prompts";
const appearanceModeKey = "bible-study-tutor-appearance-mode";
const memoryReviewSortsKey = "bible-study-tutor-memory-review-sorts";
const devotionalTextSizeKey = "bible-study-tutor-devotional-text-size";
const defaultCollapsedStudyPanels: StoredCollapsedStudyPanels = {
  community: true,
  plan: true,
  feedback: true,
  helps: true
};
const defaultMemoryReviewSorts: StoredMemoryReviewSorts = {
  due: "oldest",
  reviewed: "oldest"
};

export async function getStoredBibleTranslation(): Promise<StoredBibleTranslation> {
  const stored = await getStoredValue(bibleTranslationKey);
  return stored === "web" || stored === "bsb" || stored === "kjv" ? stored : "bsb";
}

export async function saveStoredBibleTranslation(translation: StoredBibleTranslation) {
  await setStoredValue(bibleTranslationKey, translation);
}

export async function getStoredAppearanceMode(): Promise<StoredAppearanceMode> {
  const stored = await getStoredValue(appearanceModeKey);
  return stored === "system" || stored === "dark" ? stored : "light";
}

export async function saveStoredAppearanceMode(mode: StoredAppearanceMode) {
  await setStoredValue(appearanceModeKey, mode);
}

export async function getStoredBibleReaderPosition(): Promise<StoredBibleReaderPosition | null> {
  const stored = await getStoredValue(bibleReaderPositionKey);
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored);
    return typeof parsed?.book === "string" && Number.isFinite(parsed?.chapter)
      ? { book: parsed.book, chapter: Math.max(1, Math.round(parsed.chapter)) }
      : null;
  } catch {
    return null;
  }
}

export async function saveStoredBibleReaderPosition(position: StoredBibleReaderPosition) {
  await setStoredValue(bibleReaderPositionKey, JSON.stringify(position));
}

export async function getStoredBibleReaderHistory(): Promise<StoredBibleReaderHistoryItem[]> {
  const stored = await getStoredValue(bibleReaderHistoryKey);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is StoredBibleReaderHistoryItem =>
            typeof item?.book === "string" &&
            typeof item?.chapter === "number" &&
            typeof item?.reference === "string" &&
            (item?.translation === "bsb" || item?.translation === "web" || item?.translation === "kjv") &&
            typeof item?.updatedAt === "string"
        )
      : [];
  } catch {
    return [];
  }
}

export async function saveStoredBibleReaderHistory(history: StoredBibleReaderHistoryItem[]) {
  await setStoredValue(bibleReaderHistoryKey, JSON.stringify(history.slice(0, 12)));
}

export async function getStoredBibleReadChapters(): Promise<StoredBibleReadChapters> {
  const stored = await getStoredValue(bibleReadChaptersKey);
  if (!stored) return {};

  try {
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.entries(parsed).reduce<StoredBibleReadChapters>((map, [book, chapters]) => {
      if (typeof book !== "string" || !Array.isArray(chapters)) return map;
      const normalized = Array.from(
        new Set(chapters.map((chapter) => (typeof chapter === "number" ? Math.round(chapter) : 0)).filter((chapter) => chapter > 0))
      ).sort((a, b) => a - b);
      if (normalized.length) map[book] = normalized;
      return map;
    }, {});
  } catch {
    return {};
  }
}

export async function saveStoredBibleReadChapters(readChapters: StoredBibleReadChapters) {
  await setStoredValue(bibleReadChaptersKey, JSON.stringify(readChapters));
}

export async function getStoredBibleReadingPlanProgress(): Promise<StoredBibleReadingPlanProgress> {
  const stored = await getStoredValue(bibleReadingPlanProgressKey);
  if (!stored) return emptyBibleReadingPlanProgress();

  try {
    const parsed = JSON.parse(stored);
    return normalizeBibleReadingPlanProgress(parsed) || emptyBibleReadingPlanProgress();
  } catch {
    return emptyBibleReadingPlanProgress();
  }
}

export async function saveStoredBibleReadingPlanProgress(progress: StoredBibleReadingPlanProgress) {
  const followedPlanIds = Array.from(new Set(progress.followedPlanIds || (progress.activePlanId ? [progress.activePlanId] : []))).slice(0, MAX_STORED_BIBLE_READING_PLAN_IDS);
  await setStoredValue(bibleReadingPlanProgressKey, JSON.stringify({
    activePlanId: progress.activePlanId,
    followedPlanIds,
    completedDays: Array.from(new Set(progress.completedDays)),
    customPlans: progress.customPlans.slice(0, MAX_CUSTOM_BIBLE_READING_PLANS),
    startDates: progress.startDates || {},
    completedPlanDates: progress.completedPlanDates || {},
    completionCounts: Object.entries(progress.completionCounts || {}).slice(0, MAX_STORED_BIBLE_READING_PLAN_IDS).reduce<Record<string, number>>((map, [planId, count]) => {
      const normalizedCount = Math.max(0, Math.min(MAX_BIBLE_READING_PLAN_COMPLETION_COUNT, Math.round(Number(count) || 0)));
      if (planId && normalizedCount > 0) map[planId] = normalizedCount;
      return map;
    }, {}),
    acknowledgedCareNotes: Array.from(new Set(progress.acknowledgedCareNotes || [])).slice(0, MAX_ACKNOWLEDGED_BIBLE_READING_CARE_NOTES),
    updatedAt: progress.updatedAt || Date.now()
  }));
}

export async function getStoredBibleBookmarks(): Promise<StoredBibleBookmark[]> {
  const stored = await getStoredValue(bibleBookmarksKey);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is StoredBibleBookmark =>
            typeof item?.id === "string" &&
            typeof item?.book === "string" &&
            typeof item?.chapter === "number" &&
            typeof item?.reference === "string" &&
            typeof item?.createdAt === "string"
        )
      : [];
  } catch {
    return [];
  }
}

export async function saveStoredBibleBookmarks(bookmarks: StoredBibleBookmark[]) {
  await setStoredValue(bibleBookmarksKey, JSON.stringify(bookmarks.slice(0, 30)));
}

export async function getStoredStudyFocusMode(): Promise<boolean> {
  return (await getStoredValue(studyFocusModeKey)) === "true";
}

export async function saveStoredStudyFocusMode(enabled: boolean) {
  await setStoredValue(studyFocusModeKey, enabled ? "true" : "false");
}

export async function getStoredTutorCoachingEnabled(): Promise<boolean> {
  const stored = await getStoredValue(tutorCoachingEnabledKey);
  return stored === "false" ? false : true;
}

export async function saveStoredTutorCoachingEnabled(enabled: boolean) {
  await setStoredValue(tutorCoachingEnabledKey, enabled ? "true" : "false");
}

export async function getStoredCollapsedStudyPanels(): Promise<StoredCollapsedStudyPanels> {
  const stored = await getStoredValue(collapsedStudyPanelsKey);
  if (!stored) return defaultCollapsedStudyPanels;

  try {
    const parsed = JSON.parse(stored);
    return {
      community: typeof parsed?.community === "boolean" ? parsed.community : true,
      plan: typeof parsed?.plan === "boolean" ? parsed.plan : true,
      feedback: typeof parsed?.feedback === "boolean" ? parsed.feedback : true,
      helps: typeof parsed?.helps === "boolean" ? parsed.helps : true
    };
  } catch {
    return defaultCollapsedStudyPanels;
  }
}

export async function saveStoredCollapsedStudyPanels(panels: StoredCollapsedStudyPanels) {
  await setStoredValue(collapsedStudyPanelsKey, JSON.stringify(panels));
}

export async function getStoredCustomWritingPrompts(): Promise<string[]> {
  const stored = await getStoredValue(customWritingPromptsKey);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed)
      ? parsed.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

export async function saveStoredCustomWritingPrompts(prompts: string[]) {
  const normalized = Array.from(new Set(prompts.map((prompt) => prompt.trim()).filter(Boolean))).slice(0, 12);
  await setStoredValue(customWritingPromptsKey, JSON.stringify(normalized));
}

export async function getStoredMemoryReviewSorts(): Promise<StoredMemoryReviewSorts> {
  const stored = await getStoredValue(memoryReviewSortsKey);
  if (!stored) return defaultMemoryReviewSorts;

  try {
    const parsed = JSON.parse(stored);
    return {
      due: parsed?.due === "newest" ? "newest" : "oldest",
      reviewed: parsed?.reviewed === "newest" ? "newest" : "oldest"
    };
  } catch {
    return defaultMemoryReviewSorts;
  }
}

export async function saveStoredMemoryReviewSorts(sorts: StoredMemoryReviewSorts) {
  await setStoredValue(memoryReviewSortsKey, JSON.stringify({
    due: sorts.due === "newest" ? "newest" : "oldest",
    reviewed: sorts.reviewed === "newest" ? "newest" : "oldest"
  }));
}

export async function getStoredDevotionalTextSize(): Promise<StoredDevotionalTextSize> {
  const stored = await getStoredValue(devotionalTextSizeKey);
  return stored === "large" || stored === "larger" ? stored : "normal";
}

export async function saveStoredDevotionalTextSize(size: StoredDevotionalTextSize) {
  await setStoredValue(devotionalTextSizeKey, size);
}

export async function getPinnedJournalEntries(): Promise<string[]> {
  const stored = await getStoredValue(pinnedJournalEntriesKey);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export async function savePinnedJournalEntries(ids: string[]) {
  await setStoredValue(pinnedJournalEntriesKey, JSON.stringify(Array.from(new Set(ids))));
}

export async function getCompletedPlanDays(): Promise<string[]> {
  const stored = await getStoredValue(completedPlanDaysKey);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export async function saveCompletedPlanDays(ids: string[]) {
  await setStoredValue(completedPlanDaysKey, JSON.stringify(Array.from(new Set(ids))));
}

export async function getStoredCheckinPartners(): Promise<StoredCheckinPartner[]> {
  const stored = await getStoredValue(checkinPartnersKey);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is StoredCheckinPartner => typeof item?.id === "string" && typeof item?.name === "string")
      : [];
  } catch {
    return [];
  }
}

export async function saveStoredCheckinPartners(partners: StoredCheckinPartner[]) {
  await setStoredValue(checkinPartnersKey, JSON.stringify(partners));
}

export async function getActiveCheckinPartnerId() {
  return (await getStoredValue(activeCheckinPartnerKey)) || "";
}

export async function saveActiveCheckinPartnerId(id: string) {
  await setStoredValue(activeCheckinPartnerKey, id);
}

let storageProfileId: string | null = null;
let protectPreferences = false;
export function setStorageProfile(profileId: string | null, pilot = false) { storageProfileId = profileId; protectPreferences = pilot; }
const privatePreferences = new Set([bibleBookmarksKey, checkinPartnersKey, customWritingPromptsKey]);
const devicePreferences = new Set([appearanceModeKey, bibleTranslationKey, devotionalTextSizeKey]);
function scopedKey(key: string) {
  if (devicePreferences.has(key)) return key;
  return storageProfileId ? `${key}-profile-${storageProfileId}` : null;
}

// Legacy unscoped private data is kept, but never silently assigned to an account.
export async function importLegacyDevicePreferences() {
  const keys = [pinnedJournalEntriesKey, checkinPartnersKey, activeCheckinPartnerKey, bibleReaderPositionKey, bibleReaderHistoryKey, bibleReadChaptersKey, bibleReadingPlanProgressKey, bibleBookmarksKey, customWritingPromptsKey];
  for (const key of keys) {
    const target = scopedKey(key);
    if (!target) throw new Error("Connect a profile before importing");
    const value = Platform.OS === "web" ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    if (!value) continue;
    const existing = Platform.OS === "web" ? localStorage.getItem(target) : await AsyncStorage.getItem(target);
    if (existing !== null) continue; // Never replace an account's existing data.
    if (protectPreferences && privatePreferences.has(key)) await AsyncStorage.setItem(target, await protect(target, value));
    else if (Platform.OS === "web") localStorage.setItem(target, value);
    else await AsyncStorage.setItem(target, value);
  }
}

async function getStoredValue(key: string) {
  const target = scopedKey(key);
  if (!target) return null;
  if (protectPreferences && privatePreferences.has(key)) {
    const raw = await AsyncStorage.getItem(target);
    if (!raw) return raw;
    if (raw.startsWith("bst1.")) return reveal(target, raw);
    await AsyncStorage.setItem(target, await protect(target, raw));
    return raw;
  }
  if (Platform.OS === "web") {
    try { return localStorage.getItem(target); } catch { return null; }
  }
  return await AsyncStorage.getItem(target);
}
async function setStoredValue(key: string, value: string) {
  const target = scopedKey(key);
  if (!target) return;
  if (protectPreferences && privatePreferences.has(key)) return AsyncStorage.setItem(target, await protect(target, value));
  if (Platform.OS === "web") {
    localStorage.setItem(target, value);
    return;
  }
  await AsyncStorage.setItem(target, value);
}
