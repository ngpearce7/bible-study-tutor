import { expect, test, vi } from "vitest";
import { studyExcerpts, toggleStudyPins } from "./studyVerseActions";

vi.mock("@/data/reliabilityMetrics", () => ({ trackReliabilityMetric: () => undefined }));

test("distinct selections never misquote intervening verses or merge chapters", () => {
  const verses = [1, 2, 4, 1].map((verse, i) => ({
    book_name: "John",
    chapter: i === 3 ? 2 : 1,
    verse,
    text: "Line " + i,
  }));
  expect(studyExcerpts(verses, "WEB")).toEqual([
    { reference: "John 1:1–2", text: "Line 0 Line 1" },
    { reference: "John 1:4", text: "Line 2" },
    { reference: "John 2:1", text: "Line 3" },
  ]);
  expect(studyExcerpts([], "WEB")).toEqual([]);
});

test("pins accumulate without duplicates and unpin only the chosen verses", () => {
  const initial = ["a", "b"];
  const combined = toggleStudyPins(initial, ["b", "c"]);
  expect(combined).toEqual(["a", "b", "c"]);
  expect(toggleStudyPins(combined, ["a", "c"])).toEqual(["b"]);
  expect(initial).toEqual(["a", "b"]);
});

test("Psalm citations use the singular without changing source verse keys", () => {
  const verses = [3, 4].map(verse => ({ book_name: "Psalms", chapter: 23, verse, text: "Line" }));
  expect(studyExcerpts(verses, "WEB")[0].reference).toBe("Psalm 23:3–4");
  expect(verses[0].book_name).toBe("Psalms");
});
