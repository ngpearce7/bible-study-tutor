import { expect, test, vi } from "vitest";
import { parseBsbPassageReference } from "./biblePassage";
import { methods } from "./methods";
import { isVerseWithinReference } from "./studyContext";

vi.mock("react-native", () => ({ Platform: { OS: "web" } }));
vi.mock("@/data/reliabilityMetrics", () => ({ trackReliabilityMetric: () => undefined }));

const readings = [
  ["oia", "Mark 1:29-39", "Mark 1:35-39", "read observe interpret apply"],
  ["soap", "Psalm 23:1-6", "Psalm 23:1", "scripture observation application prayer"],
  ["inductive", "Romans 8:1-4", "Romans 8:1-4", "context divide details questions summarize respond"],
  ["lectio", "Psalm 131:1-3", "Psalm 131:2", "read meditate pray rest"],
  ["read", "James 1:19-27", "James 1:22-25", "read explore apply do"],
  ["hear", "Psalm 23:1-6", "Psalm 23:4", "highlight explain apply respond"],
  ["coma", "Philippians 4:2-9", "Philippians 4:6-7", "context observation meaning application"],
];

test.each(readings)("%s keeps saved step IDs and supplies the full example reading", (id, reading, focus, ids) => {
  const method = methods.find((item) => item.id === id)!;
  expect(method.steps.map((step) => step.id)).toEqual(ids.split(" "));
  expect(method.detail?.examplePassage).toBe(reading);
  expect(method.detail?.exampleFocus).toBe(focus);
  expect(method.detail?.exampleQuestion).toMatch(/\?$/);
  expect(method.detail?.watchFor.trim()).toBeTruthy();
  for (const step of method.steps) expect(step.example.trim()).toBeTruthy();
  const range = parseBsbPassageReference(focus)!;
  for (let verse = range.startVerse!; verse <= (range.endVerse ?? range.startVerse!); verse++) {
    expect(
      isVerseWithinReference({ book_name: range.bookName, chapter: range.chapter, verse, text: "" }, reading),
    ).toBe(true);
  }
});
