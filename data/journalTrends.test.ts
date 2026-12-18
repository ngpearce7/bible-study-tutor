import { expect, test } from "vitest";
import { journalPercent, journalTrends } from "./journalTrends";

const row = (day: string, enabled: number) => ({
  day, capturedAt: Date.parse(day), signups: 2, signupActivations: 1, activations: 2, deactivations: 1,
  snapshot: { accounts: 10, enabled, pending: 1, passwordLinked: 0, writingSync: 2 }
});
const now = Date.parse("2027-01-31T23:55:00Z");

test("daily windows use UTC and missing snapshots are not counted as zero adoption", () => {
  const rows = [row("2027-01-01", 1), row("2027-01-02", 2), row("2027-01-24", 3), row("2027-01-25", 4),
    { ...row("2027-01-31", 5), snapshot: undefined }];
  const week = journalTrends(rows, now, "7");
  expect(week.points.map(p => p.day)).toEqual(["2027-01-25"]);
  expect(week.totals).toEqual({ signups: 4, signupActivations: 2, activations: 4, deactivations: 2 });
  expect(journalTrends(rows, now, "30").points.map(p => p.day)).toEqual(["2027-01-02", "2027-01-24", "2027-01-25"]);
  expect(journalPercent(0, 0)).toBe("—");
  expect(journalPercent(2, 3)).toBe("66.7%");
});

test("12 months shows the latest snapshot per calendar month and sums all transitions", () => {
  const rows = [row("2026-01-31", 1), row("2026-02-01", 2), row("2026-12-01", 3), row("2026-12-29", 4), row("2027-01-01", 5)];
  const year = journalTrends(rows, now, "12m");
  expect(year.points.map(p => p.snapshot?.enabled)).toEqual([2, 4, 5]);
  expect(year.totals.activations).toBe(8);
});
