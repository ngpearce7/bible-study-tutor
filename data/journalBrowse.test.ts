import { expect, test } from "vitest";
import {
  localJournalDay,
  journalMonth,
  findJournalBooks,
} from "./journalBrowse";
const day = (y: number, m: number, d: number) => +new Date(y, m - 1, d, 23, 58);
const item = (timestamp: number, status = "Study") => ({
  dateKey: localJournalDay(timestamp),
  timestamp,
  status,
});
test("calendar uses local days, complete Sunday weeks and variable lengths", () => {
  for (const [y, m, days, weeks] of [
    [2024, 2, 29, 5],
    [2026, 2, 28, 4],
    [2026, 8, 31, 6],
    [2026, 11, 30, 5],
    [2027, 1, 31, 6],
  ]) {
    const result = journalMonth(day(y, m, 1), []);
    expect(result.weeks).toHaveLength(weeks);
    expect(result.weeks.every((w) => w.length === 7)).toBe(true);
    expect(result.weeks.flat().filter((c) => c.inMonth)).toHaveLength(days);
    expect(new Set(result.weeks.flat().map((c) => c.dateKey)).size).toBe(
      weeks * 7,
    );
  }
});
test("today and type indicators respect month boundaries and distinct types", () => {
  const today = day(2024, 2, 29);
  const result = journalMonth(
    today,
    [
      item(today),
      item(today),
      item(today, "Personal"),
      item(day(2024, 3, 1), "Draft"),
      item(day(2020, 1, 5)),
    ],
    today,
  );
  expect(result.total).toBe(3);
  expect(result.types).toEqual(["Study", "Personal"]);
  expect(result.weeks.flat().find((d) => d.today)).toMatchObject({
    count: 3,
    dateKey: "2024-02-29",
    kinds: ["Study", "Personal"],
  });
  expect(
    result.weeks.flat().find((d) => d.dateKey === "2024-03-01"),
  ).toMatchObject({ inMonth: false, count: 1 });
  expect(result.months.map((n) => localJournalDay(n))).toEqual([
    "2024-03-01",
    "2024-02-01",
    "2020-01-01",
  ]);
});
test("Scripture search narrows the available books and chapters without mutating the source", () => {
  const chapters = [1, 23].map((chapter) => ({
    chapter,
    entryCount: 2,
    verseCount: 5,
  }));
  const sections = [
    { title: "Old Testament", books: [{ book: "Psalms", chapters }] },
    { title: "New Testament", books: [{ book: "1 John", chapters }] },
  ];
  expect(findJournalBooks(sections, "  psAL ")[0].books[0].book).toBe("Psalms");
  expect(findJournalBooks(sections, "Psalm 23")[0].books[0].chapters).toEqual([
    chapters[1],
  ]);
  expect(findJournalBooks(sections, "1 John 1:3")[0].books[0].chapters).toEqual(
    [chapters[0]],
  );
  expect(findJournalBooks(sections, "Psalm 22")).toEqual([]);
  expect(findJournalBooks(sections, "")).toBe(sections);
  expect(chapters).toHaveLength(2);
});
