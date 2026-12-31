import { MAX_COMPLETED_BIBLE_READING_PLAN_DAYS, MAX_ACKNOWLEDGED_BIBLE_READING_CARE_NOTES } from "./bibleReadingPlanProgress";

type Progress = {
  activePlanId: string;
  followedPlanIds?: string[];
  completedDays: string[];
  customPlans: unknown[];
  startDates?: Record<string, string>;
  completedPlanDates?: Record<string, string>;
  completionCounts?: Record<string, number>;
  acknowledgedCareNotes?: string[];
};

export function comparePlans<T extends Progress>(local: T, saved: T) {
  const device = new Set(local.completedDays);
  const cloud = new Set(saved.completedDays);
  const deviceOnly = [...device].filter(day => !cloud.has(day));
  const savedOnly = [...cloud].filter(day => !device.has(day));
  const completedDays = [...new Set([...cloud, ...device])];
  const acknowledgedCareNotes = [...new Set([...(saved.acknowledgedCareNotes ?? []), ...(local.acknowledgedCareNotes ?? [])])];
  // Never infer that two different schedules or custom plan editions are the same run.
  const compatible = local.activePlanId === saved.activePlanId &&
    JSON.stringify(local.followedPlanIds ?? []) === JSON.stringify(saved.followedPlanIds ?? []) &&
    JSON.stringify(local.customPlans) === JSON.stringify(saved.customPlans) &&
    completedDays.length <= MAX_COMPLETED_BIBLE_READING_PLAN_DAYS &&
    acknowledgedCareNotes.length <= MAX_ACKNOWLEDGED_BIBLE_READING_CARE_NOTES;
  const completedPlanDates = { ...saved.completedPlanDates };
  const completionCounts = { ...saved.completionCounts };
  for (const id of new Set(deviceOnly.map(day => day.split(":")[0]))) {
    if (!compatible || !local.startDates?.[id] || local.startDates[id] !== saved.startDates?.[id] ||
        ![saved.activePlanId, ...(saved.followedPlanIds ?? [])].includes(id)) {
      return { deviceOnly, savedOnly, combined: null };
    }
    const date = local.completedPlanDates?.[id];
    if (date && date > (completedPlanDates[id] ?? "")) completedPlanDates[id] = date;
    const count = local.completionCounts?.[id];
    if (count && count > (completionCounts[id] ?? 0)) completionCounts[id] = count;
  }
  return { deviceOnly, savedOnly, combined: deviceOnly.length
    ? { ...saved, completedDays, acknowledgedCareNotes, completedPlanDates, completionCounts } : null };
}

export function readReaderPatch<T extends { readingPlanProgress?: Progress }>(raw: string | null | undefined): T | null {
  try {
    const patch = JSON.parse(raw || "null");
    if (!patch || typeof patch !== "object" || Array.isArray(patch) || !Object.keys(patch).length) return null;
    const plan = patch.readingPlanProgress;
    if (plan && (!Array.isArray(plan.completedDays) || !plan.completedDays.every((key: unknown) => typeof key === "string") ||
        !Array.isArray(plan.customPlans) || (plan.acknowledgedCareNotes && !Array.isArray(plan.acknowledgedCareNotes)))) return null;
    return patch;
  } catch { return null; }
}
