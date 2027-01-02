import { clearStudyCopy, currentStudyCopy, pendingStudyCopies, selectStudyCopy, writeStudyCopy } from "./privateStorage";

export type PassageMarkupRecord = {
  key: string;
  kind: "notice" | "question" | "truth" | "apply";
  label: string;
  note?: string;
  reference: string;
  verse: number;
};
export type StudyMethodState = {
  focusText: string;
  focusVerseKeys: string[];
  evidenceVerseKeys: string[];
  reviewReadActionTomorrow: boolean;
};
export type StudyRecoveryDraft = {
  baseRevision?: string;
  version: 1;
  profileId: string;
  studyKey: string;
  passage: string;
  methodId: string;
  stepIndex: number;
  answers: Record<string, string>;
  passageMarkups: PassageMarkupRecord[];
  shareNote: string;
  skippedStepTitles: string[];
  skippedStepIds: string[];
  methodState: StudyMethodState;
  updatedAt: number;
};

export function normalizeStudyMethodState(value: unknown): StudyMethodState {
  const state = value && typeof value === "object" ? value as Partial<StudyMethodState> : {};
  const cleanKeys = (keys: unknown) => Array.isArray(keys)
    ? keys.filter((key): key is string => typeof key === "string").slice(0, 40)
    : [];
  return {
    focusText: typeof state.focusText === "string" ? state.focusText.slice(0, 1200) : "",
    focusVerseKeys: cleanKeys(state.focusVerseKeys),
    evidenceVerseKeys: cleanKeys(state.evidenceVerseKeys),
    reviewReadActionTomorrow: state.reviewReadActionTomorrow === true
  };
}

export function studyRecoveryStorageKey(profileId: string, currentStudyKey: string) {
  return `bible-study-tutor-study-recovery-${profileId}-${currentStudyKey}`;
}

export function readStudyRecoveryDraft(profileId: string, currentStudyKey: string, restore = false): StudyRecoveryDraft | null {
  const key = studyRecoveryStorageKey(profileId, currentStudyKey);
  const stored = currentStudyCopy(key);
  if (!stored && restore) {
    for (const copy of pendingStudyCopies(key)) {
      const draft = parseStudyRecovery(copy.value, profileId, currentStudyKey);
      if (!draft) continue;
      selectStudyCopy(key, copy.slot);
      return draft;
    }
  }
  return parseStudyRecovery(stored, profileId, currentStudyKey);
}

function parseStudyRecovery(stored: string | undefined, profileId: string, currentStudyKey: string): StudyRecoveryDraft | null {
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored);
    if (
      parsed?.version !== 1 ||
      parsed?.profileId !== profileId ||
      parsed?.studyKey !== currentStudyKey ||
      typeof parsed?.passage !== "string" ||
      typeof parsed?.methodId !== "string" ||
      !Number.isFinite(parsed?.stepIndex) ||
      !parsed?.answers ||
      typeof parsed.answers !== "object" ||
      !Array.isArray(parsed?.passageMarkups) ||
      typeof parsed?.updatedAt !== "number"
    ) return null;

    return {
      version: 1,
      profileId,
      studyKey: currentStudyKey,
      baseRevision: typeof parsed.baseRevision === "string" ? parsed.baseRevision : undefined,
      passage: parsed.passage.slice(0, 160),
      methodId: parsed.methodId.slice(0, 80),
      stepIndex: Math.max(0, Math.min(20, Math.round(parsed.stepIndex))),
      answers: Object.fromEntries(Object.entries(parsed.answers).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
      passageMarkups: parsed.passageMarkups.slice(0, 300),
      shareNote: typeof parsed?.shareNote === "string" ? parsed.shareNote : "",
      skippedStepTitles: Array.isArray(parsed?.skippedStepTitles)
        ? parsed.skippedStepTitles.filter((title: unknown): title is string => typeof title === "string").slice(0, 20)
        : [],
      skippedStepIds: Array.isArray(parsed?.skippedStepIds)
        ? parsed.skippedStepIds.filter((id: unknown): id is string => typeof id === "string").slice(0, 20)
        : [],
      methodState: normalizeStudyMethodState(parsed?.methodState),
      updatedAt: parsed.updatedAt
    };
  } catch {
    return null;
  }
}

export function saveStudyRecoveryDraft(draft: StudyRecoveryDraft) {
  return writeStudyCopy(studyRecoveryStorageKey(draft.profileId, draft.studyKey), JSON.stringify(draft));
}

export function clearStudyRecoveryDraft(profileId: string, currentStudyKey: string, savedThrough?: number) {
  if (savedThrough !== undefined) {
    const latest = readStudyRecoveryDraft(profileId, currentStudyKey);
    if (latest && latest.updatedAt > savedThrough) return;
  }
  clearStudyCopy(studyRecoveryStorageKey(profileId, currentStudyKey));
}
