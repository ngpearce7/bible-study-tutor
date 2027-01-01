import { expect, test } from "vitest";
import { methods } from "./methods";
import { originalLanguage } from "./originalLanguage";
import { languageChapters, studyTutor } from "./studyResources";
import { buildCoachingFeedback } from "./studyGuidance";

test("language tools use canonical book names and only the selected verses, grouped by chapter", () => {
  const verses = [
    ["Psalm", 23, 1],
    ["Psalms", 23, 3],
    ["Psalm", 23, 3],
    ["Psalms", 24, 1],
  ] as const;
  const groups = languageChapters(
    verses.map(([book_name, chapter, verse]) => ({
      book_name,
      chapter,
      verse,
      text: "private fixture",
    })),
  );
  expect(groups).toEqual([
    { book: "Psalms", chapter: 23, numbers: [1, 3] },
    { book: "Psalms", chapter: 24, numbers: [1] },
  ]);
  for (const group of groups)
    for (const v of group.numbers)
      expect(originalLanguage(group.book, group.chapter, v)?.reference).toBe(
        "Psalm " + group.chapter + ":" + v,
      );
  expect(languageChapters([])).toEqual([]);
});

test.each(methods)(
  "$short coaching respects privacy and existing prompts",
  (method) => {
    for (const step of method.steps) {
      const answer = "I noticed verse 2.";
      expect(studyTutor(method.id, step.title, answer, true, true)).toBeNull();
      expect(
        studyTutor(method.id, step.title, answer, false, false),
      ).toBeNull();
      expect(studyTutor(method.id, step.title, "  ", true, false)).toEqual({
        words: 0,
        prompts: [],
      });
      expect(studyTutor(method.id, step.title, answer, true, false)).toEqual({
        words: 4,
        prompts: buildCoachingFeedback(method.id, step.title, answer),
      });
    }
  },
);
