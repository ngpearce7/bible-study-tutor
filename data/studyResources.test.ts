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

test.each(methods)(
  "$short offers distinct, non-grading prompts for each writing task",
  (method) => {
    for (const step of method.steps) {
      const result = studyTutor(method.id, step.id, step.example, true, false)!;
      expect(result.prompts).toEqual(
        buildCoachingFeedback(method.id, step.title, step.example),
      );
      if (step.responseType === "none") {
        expect(result.prompts).toEqual([]);
        continue;
      }
      expect(result.prompts).toHaveLength(2);
      expect(new Set(result.prompts).size).toBe(2);
      expect(result.prompts.join(" ")).not.toMatch(
        /good work|good start|strong engagement|specific enough|moving ahead|word count|good application|use a phrase like/i,
      );
      for (const answer of [
        "Private sentinel",
        "Private sentinel, verse 5?",
        "Private sentinel ".repeat(5000),
      ]) {
        const prompts = studyTutor(
          method.id,
          step.id,
          answer,
          true,
          false,
        )!.prompts;
        expect(new Set(prompts)).toEqual(new Set(result.prompts));
        expect(prompts.join(" ")).not.toContain("Private sentinel");
      }
    }
  },
);

test("a quotation or citation can change the first invitation without labelling speech as application", () => {
  const plain = buildCoachingFeedback("oia", "observe", "The speaker speaks.");
  for (const answer of [
    "In verse 2 the speaker says I will trust in God.",
    "The speaker says “I will trust”",
    "Psalm 23:4 — I will fear no evil",
  ]) {
    expect(buildCoachingFeedback("oia", "observe", answer)).toEqual(
      [...plain].reverse(),
    );
    expect(
      buildCoachingFeedback("soap", "observation", answer).join(" "),
    ).not.toMatch(/moving ahead|may be application/i);
  }
});

test("generic intentions invite a concrete response without praise or a deadline", () => {
  const prompts = buildCoachingFeedback(
    "oia",
    "apply",
    "Today I will try to do better.",
  );
  expect(prompts[0]).toContain("situation");
  expect(prompts.join(" ")).not.toMatch(/good|specific enough|24 hours/i);
});

test("questions can remain open and prayer needs no particular wording or length", () => {
  const questions = buildCoachingFeedback(
    "inductive",
    "questions",
    "Who speaks? Why?",
  );
  expect(questions[0]).toContain("leave a question open");
  for (const [method, step] of [
    ["lectio", "pray"],
    ["lectio", "rest"],
    ["soap", "prayer"],
    ["hear", "respond"],
  ]) {
    expect(buildCoachingFeedback(method, step, "Help.")).toEqual(
      buildCoachingFeedback(method, step, "Lord, please help me. Amen."),
    );
  }
});

test("empty list items, invisible spacing and unknown steps produce no assessment", () => {
  expect(studyTutor("oia", "observe", " - \n• \n\u200b", true, false)).toEqual({
    words: 0,
    prompts: [],
  });
  expect(buildCoachingFeedback("oia", "unrecognised", "Private")).toEqual([]);
});
