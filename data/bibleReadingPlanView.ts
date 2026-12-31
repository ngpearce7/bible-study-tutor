import type { BibleReadingPlan, BibleReadingPlanDay } from "@/data/bibleReadingPlanTypes";
import { bibleReadingPlanDayKey } from "@/data/bibleReadingPlanProgress";

export type BibleReadingPlanGroup = {
  id: "paused" | "custom" | "start" | "seasonal" | "books" | "life" | "story" | "whole" | "intensive";
  title: string;
  description: string;
  plans: BibleReadingPlan[];
};

export type OtherFollowedBibleReadingPlanSummary = Pick<BibleReadingPlan, "id" | "title" | "source" | "browseGroup"> & {
  reference: string;
  label: string;
  doneToday: boolean;
  doneTodayReference: string;
  doneTodayLabel: string;
  nextReadingLabel: string;
  overdue: boolean;
  completedCount: number;
  dayCount: number;
  remainingCount: number;
  progressPercent: number;
  complete: boolean;
};

export type DueBibleReadingPlanReading = {
  planId: string;
  planTitle: string;
  day: BibleReadingPlanDay;
  dateKey: string;
  overdue: boolean;
};

export function buildBibleReadingPlanView({
  builtInPlans,
  customPlans,
  followedPlanIds,
  activePlanId,
  completedDayKeys,
  startDates,
  completedPlanDates,
  selectedPlanId,
  selectedDay,
  todayDateKey,
  addDaysToDateKey
}: {
  builtInPlans: BibleReadingPlan[];
  customPlans: BibleReadingPlan[];
  followedPlanIds: string[];
  activePlanId: string;
  completedDayKeys: string[];
  startDates: Record<string, string>;
  completedPlanDates?: Record<string, string>;
  selectedPlanId: string;
  selectedDay: number;
  todayDateKey: string;
  addDaysToDateKey: (dateKey: string, days: number) => string;
}) {
  const allPlans = [...builtInPlans, ...customPlans];
  const followedPlans = followedPlanIds
    .map((planId) => allPlans.find((plan) => plan.id === planId))
    .filter((plan): plan is BibleReadingPlan => !!plan);
  const completedDaySet = new Set(completedDayKeys);
  const planIsComplete = (plan: BibleReadingPlan) =>
    plan.days.length > 0 &&
    plan.days.every((day) => completedDaySet.has(bibleReadingPlanDayKey(plan.id, day.day)));
  // The follow limit applies when adding a plan. Never hide saved plans if an
  // older or synced profile already has more than the current limit.
  const activeFollowedPlans = followedPlans.filter((plan) => !planIsComplete(plan));
  const completedFollowedPlans = allPlans
    .filter(planIsComplete)
    .sort((a, b) => {
      const aDate = completedPlanDates?.[a.id] || "";
      const bDate = completedPlanDates?.[b.id] || "";
      if (aDate !== bDate) return bDate.localeCompare(aDate);
      return a.title.localeCompare(b.title);
    });
  const followedPlanIdSet = new Set(followedPlans.map((plan) => plan.id));
  const activeFollowedPlanIdSet = new Set(activeFollowedPlans.map((plan) => plan.id));
  const selectedActivePlanId = activePlanId && activeFollowedPlanIdSet.has(activePlanId)
    ? activePlanId
    : activeFollowedPlans[0]?.id || "";
  const otherFollowedPlans = activeFollowedPlans.filter((plan) => plan.id !== selectedActivePlanId);
  const pausedPlans = allPlans.filter((plan) =>
    !followedPlanIdSet.has(plan.id) && !planIsComplete(plan) &&
    plan.days.some((day) => completedDaySet.has(bibleReadingPlanDayKey(plan.id, day.day)))
  );
  const pausedPlanIdSet = new Set(pausedPlans.map((plan) => plan.id));
  const unfollowedPlans = allPlans.filter((plan) => !followedPlanIdSet.has(plan.id) && !planIsComplete(plan) && !pausedPlanIdSet.has(plan.id));
  const unfollowedCustomPlans = unfollowedPlans.filter((plan) => plan.source === "custom");
  const unfollowedBuiltInPlans = unfollowedPlans.filter((plan) => plan.source !== "custom" && !plan.retired);
  const candidateGroups: BibleReadingPlanGroup[] = [
    {
      id: "paused",
      title: "Paused plans",
      description: "Your saved progress is here. Resume where you left off or start again from Day 1.",
      plans: pausedPlans
    },
    {
      id: "custom",
      title: "Your custom plans",
      description: "Plans you created for your own reading rhythm.",
      plans: unfollowedCustomPlans
    },
    ...([
      ["start", "Start here", "Three approachable starting points for a sustainable reading habit."],
      ["seasonal", "Seasonal reading plans", "Seven-day studies for Advent, Christmas, Holy Week and Easter. Start any time and keep your progress year-round."],
      ["books", "Bible books", "Stay with a book or collection, with room to read and reflect."],
      ["life", "Prayer and daily life", "Focused readings for prayer, wisdom, faith and difficult seasons."],
      ["story", "Bible story and people", "Selected passages and character studies that connect the wider story."],
      ["whole", "Whole-Bible journeys", "Year-long paths through every book of the Bible."],
      ["intensive", "Intensive reading", "Larger daily portions for readers who can set aside more time."]
    ] as const).map(([id, title, description]) => ({
      id, title, description, plans: unfollowedBuiltInPlans.filter(plan => plan.browseGroup === id)
    }))
  ];
  const groups = candidateGroups.filter((group) => group.plans.length > 0);
  const activePlan = allPlans.find((plan) => plan.id === selectedActivePlanId);
  const activeCompletedCount = activePlan
    ? activePlan.days.filter((day) => completedDaySet.has(bibleReadingPlanDayKey(activePlan.id, day.day))).length
    : 0;
  const activeToday = activePlan
    ? activePlan.days.find((day) => !completedDaySet.has(bibleReadingPlanDayKey(activePlan.id, day.day))) || activePlan.days[0]
    : null;
  const activeComplete = !!activePlan && activeCompletedCount === activePlan.days.length;
  const activeStartDate = activePlan ? startDates[activePlan.id] || "" : "";
  const activeSelectedDay =
    activePlan && selectedPlanId === activePlan.id && selectedDay
      ? activePlan.days.find((day) => day.day === selectedDay) || activeToday || activePlan.days[0]
      : activeToday || activePlan?.days[0] || null;
  const activeSelectedDateKey =
    activeStartDate && activeSelectedDay
      ? addDaysToDateKey(activeStartDate, activeSelectedDay.day - 1)
      : "";
  const activeTodayDateKey =
    activeStartDate && activeToday
      ? addDaysToDateKey(activeStartDate, activeToday.day - 1)
      : "";
  const getPlanDayDateKey = (plan: BibleReadingPlan, day: BibleReadingPlan["days"][number]) =>
    startDates[plan.id] ? addDaysToDateKey(startDates[plan.id], day.day - 1) : "";
  const dueReadings: DueBibleReadingPlanReading[] = activeFollowedPlans
    .map((plan) => {
      const day = plan.days.find((item) => !completedDaySet.has(bibleReadingPlanDayKey(plan.id, item.day)));
      const dateKey = day ? getPlanDayDateKey(plan, day) : "";
      return day && dateKey && dateKey <= todayDateKey
        ? { planId: plan.id, planTitle: plan.title, day, dateKey, overdue: dateKey < todayDateKey }
        : null;
    })
    .filter((reading): reading is DueBibleReadingPlanReading => reading !== null)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const getScheduledDayForToday = (plan: BibleReadingPlan) =>
    plan.days.find((day) => getPlanDayDateKey(plan, day) === todayDateKey) || null;
  const activeScheduledToday = activePlan ? getScheduledDayForToday(activePlan) : null;
  const activeDoneToday =
    !!activePlan &&
    !!activeScheduledToday &&
    completedDaySet.has(bibleReadingPlanDayKey(activePlan.id, activeScheduledToday.day));
  const otherSummaries: OtherFollowedBibleReadingPlanSummary[] = otherFollowedPlans.map((plan) => {
    const completedCount = plan.days.filter((day) => completedDaySet.has(bibleReadingPlanDayKey(plan.id, day.day))).length;
    const nextDay = plan.days.find((day) => !completedDaySet.has(bibleReadingPlanDayKey(plan.id, day.day))) || plan.days[0];
    const remainingCount = Math.max(0, plan.days.length - completedCount);
    const progressPercent = plan.days.length ? Math.round((completedCount / plan.days.length) * 100) : 0;
    const complete = plan.days.length > 0 && completedCount >= plan.days.length;
    const nextDateKey = startDates[plan.id] && nextDay ? addDaysToDateKey(startDates[plan.id], nextDay.day - 1) : "";
    const scheduledToday = getScheduledDayForToday(plan);
    const doneToday =
      !!scheduledToday &&
      completedDaySet.has(bibleReadingPlanDayKey(plan.id, scheduledToday.day));
    const overdue = !!nextDateKey && !complete && nextDateKey < todayDateKey;
    const relativeDate = formatPlanDayRelativeDate(nextDateKey, todayDateKey, addDaysToDateKey);
    const dayLabel = nextDay
      ? `${overdue ? "Overdue: " : ""}Day ${nextDay.day}${relativeDate ? ` · ${relativeDate}` : ""}`
      : "Plan";
    return {
      id: plan.id,
      title: plan.title,
      source: plan.source,
      browseGroup: plan.browseGroup,
      reference: nextDay?.reference || "",
      label: dayLabel,
      doneToday,
      doneTodayReference: scheduledToday?.reference || "",
      doneTodayLabel: scheduledToday ? `Today’s reading complete — Day ${scheduledToday.day} · ${scheduledToday.reference}` : "",
      nextReadingLabel: nextDay ? formatNextPlanReading(nextDay, nextDateKey, todayDateKey, addDaysToDateKey) : "",
      overdue,
      completedCount,
      dayCount: plan.days.length,
      remainingCount,
      progressPercent,
      complete
    };
  });

  return {
    allPlans,
    followedPlans,
    activeFollowedPlans,
    completedFollowedPlans,
    pausedPlans,
    followedPlanIdSet,
    selectedActivePlanId,
    otherFollowedPlans,
    unfollowedPlans,
    unfollowedCustomPlans,
    unfollowedBuiltInPlans,
    groups,
    completedDaySet,
    activePlan,
    dueReadings,
    activeCompletedCount,
    activeToday,
    activeComplete,
    activeStartDate,
    activeSelectedDay,
    activeSelectedDateKey,
    activeTodayDateKey,
    activeReadingDue: !!activeTodayDateKey && !activeComplete && activeTodayDateKey <= todayDateKey,
    activeScheduledToday,
    activeDoneToday,
    activeDoneTodayLabel: activeScheduledToday ? `Today’s reading complete — Day ${activeScheduledToday.day} · ${activeScheduledToday.reference}` : "",
    activeNextReadingLabel: activeToday ? formatNextPlanReading(activeToday, activeTodayDateKey, todayDateKey, addDaysToDateKey) : "",
    activeMissedFullDay: !!activeTodayDateKey && !activeComplete && activeTodayDateKey < todayDateKey,
    activeSelectedDone: !!activePlan && !!activeSelectedDay && completedDaySet.has(bibleReadingPlanDayKey(activePlan.id, activeSelectedDay.day)),
    otherSummaries
  };
}

function formatPlanDayRelativeDate(
  dateKey: string,
  todayDateKey: string,
  addDaysToDateKey: (dateKey: string, days: number) => string
) {
  if (!dateKey || !todayDateKey) return "";
  if (dateKey === todayDateKey) return "Today";
  if (dateKey === addDaysToDateKey(todayDateKey, 1)) return "Tomorrow";
  if (dateKey === addDaysToDateKey(todayDateKey, -1)) return "Yesterday";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return "";
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "long" }).format(new Date(year, month - 1, day));
}

function formatNextPlanReading(
  day: { day: number; reference: string }, dateKey: string, todayDateKey: string,
  addDaysToDateKey: (dateKey: string, days: number) => string
) {
  const relative = formatPlanDayRelativeDate(dateKey, todayDateKey, addDaysToDateKey);
  const reading = `Day ${day.day} · ${day.reference}`;
  if (dateKey && dateKey < todayDateKey) return `Still to read: ${reading} · ${relative}`;
  return `${relative || "Next reading"}: ${reading}`;
}
