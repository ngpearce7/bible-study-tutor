import { expect, test } from "vitest";
import { planDayPage } from "./planDayPage";
import { emptyPlanFilters, matchesPlan, planSearchEntry } from "./planFilters";
import type { BibleReadingPlan } from "./bibleReadingPlanTypes";

test.each([true, false])("the selected day stays inside the visible window (phone %s)", phone => {
  for (const length of [1, 9, 10, 15, 16, 21, 365]) {
    for (let day = 1; day <= length; day++) {
      const { size, start, earlier, later } = planDayPage(length, day, phone);
      expect(day > start && day <= start + size).toBe(true);
      if (earlier) expect(planDayPage(length, earlier, phone).later).toBe(start + 1);
      else expect(start).toBe(0);
      if (later) expect(planDayPage(length, later, phone).earlier).toBe(start + 1);
      else expect(start + size).toBeGreaterThanOrEqual(length);
    }
  }
});

test("paging a long plan selects a new range, including its partial final page", () => {
  expect(planDayPage(365, 1, true).later).toBe(10);
  expect(planDayPage(365, 10, true).earlier).toBe(1);
  expect(planDayPage(365, 1, false).later).toBe(16);
  expect(planDayPage(365, 365, false)).toMatchObject({ start: 360, earlier: 346, later: null });
});

const plan: BibleReadingPlan = {
  id: "test", title: "God’s care", category: "Prayer", source: "built-in", description: "A week of wisdom",
  days: Array.from({length: 7}, (_, i) => ({ day: i+1, title: "Read", reference: "Psalm 1; 1 John 3:1-2",
    readerBook: "Psalms", readerChapter: 1, studyReference: "Psalm 1" }))
};

test("filters combine across fields and include secondary passages without confusing John with 1 John", () => {
  const entry = planSearchEntry(plan, "About 5–10 minutes reading; allow 20–30 for reflection");
  const filters = { query: "GOD'S wisdom", duration: "1–7 days", time: "Up to 10 min", topic: "Prayer", book: "1 John" };
  expect(matchesPlan(entry, filters)).toBe(true);
  expect(matchesPlan(entry, { ...filters, book: "Psalms" })).toBe(true);
  for (const change of [{ book: "John" }, { time: "11–20 min" }, { duration: "8–30 days" }, { topic: "Care" }, { query: "Romans" }]) {
    expect(matchesPlan(entry, { ...filters, ...change })).toBe(false);
  }
  expect(matchesPlan(entry, emptyPlanFilters)).toBe(true);
});

test("custom plan estimates accept plain hyphens", () => {
  expect(planSearchEntry({ ...plan, source: "custom", category: undefined }, "10-15 minutes"))
    .toMatchObject({ time: "11–20 min", topic: "Custom" });
});
