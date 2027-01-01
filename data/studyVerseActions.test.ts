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
