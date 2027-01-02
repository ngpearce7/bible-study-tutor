import { expect, test } from "vitest";
import { methods } from "./methods";
import { earlierStudyAnswers, studyConnection } from "./studyEarlierAnswers";

test.each(methods)(
  "$short shows only earlier writing steps in method order, including after navigating back",
  ({ steps }) => {
    const responses = steps.map((step) => ({
      stepId: step.id,
      stepTitle: step.title,
      answer: "<p><strong>" + step.id + "</strong></p>",
    }));
    for (let index = steps.length - 1; index >= 0; index--) {
      expect(earlierStudyAnswers(steps, responses, index)).toEqual(
        responses.filter(
          (_, i) => i < index && steps[i].responseType === "text",
        ),
      );
    }
  },
);

test("excludes skipped, empty or mismatched responses and preserves text verbatim", () => {
  const { steps } = methods.find((m) => m.id === "oia")!;
  const responses = steps.map((step) => ({
    stepId: step.id,
    stepTitle: step.title,
    answer: "",
  }));
  const index = steps.findIndex((step) => step.id === "observe");
  for (const answer of [
    "",
    "  ",
    "<p><br></p>",
    "<ul><li>&nbsp;\u200B</li></ul>",
  ]) {
    responses[index].answer = answer;
    expect(earlierStudyAnswers(steps, responses, index + 1)).toEqual([]);
  }
  responses[index].answer = "2 < 3";
  expect(earlierStudyAnswers(steps, responses, index + 1)).toEqual([
    responses[index],
  ]);
  responses[index].stepId = "other";
  expect(earlierStudyAnswers(steps, responses, index + 1)).toEqual([]);
});

test.each(methods)(
  "$short links every earlier writing task to the current one, including skipped intervening steps",
  (method) => {
    for (const [index, current] of method.steps.entries()) {
      const seen = new Set<string>();
      for (const [i, prior] of method.steps.entries()) {
        const link = studyConnection(method.id, prior.id, current.id);
        if (
          i >= index ||
          prior.responseType !== "text" ||
          current.responseType !== "text"
        ) {
          expect(link).toBeUndefined();
          continue;
        }
        expect(link, prior.id + " to " + current.id).toBeDefined();
        const [question, starter] = link!;
        expect(question).toContain("?");
        expect(starter).toMatch(/^[^…]+…$/);
        expect(seen.has(starter)).toBe(false);
        seen.add(starter);
      }
      if (current.responseType === "text") {
        for (const lesson of [current.lesson.general, current.lesson.guided]) {
          for (const chip of lesson.chips) expect(chip).not.toMatch(/….+…/);
        }
      }
    }
  },
);

test("a skipped step never displaces or supplies content for an earlier connection", () => {
  const steps = methods.find((method) => method.id === "oia")!.steps;
  const responses = steps.map((step) => ({
    stepId: step.id,
    stepTitle: step.title,
    answer: step.id === "observe" ? "Private observation" : "<p><br></p>",
  }));
  const earlier = earlierStudyAnswers(steps, responses, 3);
  expect(earlier.map((item) => item.stepId)).toEqual(["observe"]);
  const connection = studyConnection("oia", earlier[0].stepId, "apply")!;
  expect(connection[0]).toContain("context");
  expect(connection.join(" ")).not.toContain("Private observation");
  expect(studyConnection("read", "observe", "apply")).toBeUndefined();
});
