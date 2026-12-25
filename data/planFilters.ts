import type { BibleReadingPlan } from "./bibleReadingPlanTypes";
import { displayBibleBookName } from "./bibleLibrary";

export const emptyPlanFilters = { query: "", duration: "", time: "", book: "", topic: "" };
export type PlanFilters = typeof emptyPlanFilters;
export type FilterKey = Exclude<keyof PlanFilters, "query">;
export const durations = ["1–7 days", "8–30 days", "31–90 days", "91+ days"];
export const dailyTimes = ["Up to 10 min", "11–20 min", "21–30 min", "31+ min"];

export function planSearchEntry(plan: BibleReadingPlan, estimate: string) {
  const books = new Set<string>();
  for (const day of plan.days) {
    books.add(displayBibleBookName(day.readerBook));
    for (const passage of day.reference.split(";")) {
      const book = passage.trim().match(/^(.+?)\s+\d/)?.[1];
      if (book) books.add(displayBibleBookName(book));
    }
  }
  const days = plan.days.length;
  // Group by the upper end of the reading estimate, excluding optional reflection.
  const range = estimate.match(/(\d+)\s*(?:[–-]\s*(\d+))?\s*min/i);
  const minutes = range ? Number(range[2] || range[1]) : null;
  const topic = plan.category || (plan.source === "custom" ? "Custom" : "");
  return {
    books, topic,
    duration: durations[days <= 7 ? 0 : days <= 30 ? 1 : days <= 90 ? 2 : 3],
    time: minutes === null ? "" : dailyTimes[minutes <= 10 ? 0 : minutes <= 20 ? 1 : minutes <= 30 ? 2 : 3],
    text: [plan.title, plan.description, topic, ...books].join(" ").toLowerCase().replace(/’/g, "'")
  };
}

export function matchesPlan(entry: ReturnType<typeof planSearchEntry>, filters: PlanFilters) {
  return (!filters.book || entry.books.has(filters.book)) &&
    (!filters.topic || entry.topic === filters.topic) &&
    (!filters.duration || entry.duration === filters.duration) &&
    (!filters.time || entry.time === filters.time) &&
    filters.query.toLowerCase().replace(/’/g, "'").trim().split(/\s+/).every(word => entry.text.includes(word));
}
