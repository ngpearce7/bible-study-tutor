import { expect, test } from "vitest";
import {
  groupJournalHistory,
  includesJournalSource,
  journalReviews,
} from "./journalHistory";

test("history groups local days across a year boundary and orders older months even with pinned entries", () => {
  const now = +new Date(2027, 0, 1, 9);
  const entries = [
    new Date(2025, 11, 12),
    new Date(2026, 11, 31, 23),
    new Date(2026, 11, 26),
    new Date(2027, 0, 1, 8),
    new Date(2026, 11, 1),
    new Date(2026, 10, 16),
    new Date(2026, 11, 16),
  ].map((date, id) => ({ createdAt: +date, id }));
  const groups = groupJournalHistory(entries, now);
  expect(groups.slice(0, 3).map((group) => group.title)).toEqual([
    "Today",
    "Yesterday",
    "Past week",
  ]);
  expect(groups.map((group) => group.entries.map((row) => row.id))).toEqual([
    [3],
    [1],
    [2],
    [4, 6],
    [5],
    [0],
  ]);
});

test("complete reviews include older archived sessions and omit duplicates and completed reviews", () => {
  const rows = Array.from({ length: 19 }, (_, i) => ({
    _id: String(i),
    reviewStatus: "scheduled",
    reviewAt: i + 1,
  }));
  const active = rows.slice(0, 12);
  const archived = rows.slice(12);
  active[0] = { ...active[0], reviewStatus: "reviewed" };
  expect(journalReviews(rows.slice(0, 10), active, archived, 18)).toEqual(
    rows.slice(1, 18),
  );
});

test("filters scan only the sources that can contribute matches", () => {
  const sources = ["sessions", "drafts", "checkins", "communityPosts"] as const;
  expect(sources.filter((s) => includesJournalSource("highlights", s))).toEqual(
    ["sessions", "drafts"],
  );
  expect(sources.filter((s) => includesJournalSource("pinned", s))).toEqual([
    "sessions",
    "checkins",
    "communityPosts",
  ]);
  expect(sources.filter((s) => includesJournalSource("archive", s))).toEqual(
    sources,
  );
});

test("personal writing appears only in relevant Journal views", () => {
  for (const filter of ["all", "archive", "pinned", "personal"] as const)
    expect(includesJournalSource(filter, "personalEntries")).toBe(true);
  expect(includesJournalSource("personal", "checkins")).toBe(false);
  expect(includesJournalSource("studies", "personalEntries")).toBe(false);
});
