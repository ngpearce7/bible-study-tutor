import { test, expect, vi } from "vitest";
import { bibleBooks } from "./bibleBooks";
import { methods } from "./methods";
vi.mock("@/data/reliabilityMetrics", () => ({
  trackReliabilityMetric: () => undefined,
}));
import { genrePrompt, genres, suggestGenre } from "./studyGenre";

test("all books have a starting guide", () => {
  for (const book of bibleBooks)
    expect(genres, book).toContain(suggestGenre(book + " 1"));
});

test.each([
  ["Ps 23:1–6", "Poetry"],
  ["Genesis 12", "Narrative"],
  ["Ex 15:1-18", "Poetry"],
  ["Exodus 15:22-27", "Narrative"],
  ["John 14–16", "Teaching"],
  ["Deuteronomy 6:4-9", "Law"],
  ["Dan 6", "Narrative"],
  ["Daniel 7", "Apocalyptic"],
  ["Rev 2:1-7", "Letters"],
  ["Rev 5", "Apocalyptic"],
  ["Luke 10:25–37", "Parables"],
  ["Luke 10:38-42", "Narrative"],
  ["Isaiah 40", "Prophecy"],
  ["Job 4", "Wisdom"],
  ["Matthew 5:1-7:29", "Teaching"],
  ["1 Cor 13", "Letters"],
  ["Daniel 6–7", undefined],
  ["", undefined],
  ["Unknown passage", undefined],
  ["John 22", undefined],
  ["Luke 10:37-25", undefined],
])("%s suggests %s", (ref, genre) => expect(suggestGenre(ref!)).toBe(genre));

test.each(methods)("$short has guidance for every form and step", (method) => {
  expect(suggestGenre(method.detail!.examplePassage)).toBe(
    (
      {
        oia: "Narrative",
        soap: "Poetry",
        lectio: "Poetry",
        hear: "Poetry",
      } as Record<string, string>
    )[method.id] ?? "Letters",
  );
  for (const genre of genres) {
    const prompts = method.steps.map((step) =>
      genrePrompt(genre, method.id, step.id),
    );
    expect(new Set(prompts).size).toBe(method.steps.length);
    for (const prompt of prompts) expect(prompt.length).toBeGreaterThan(50);
  }
});
