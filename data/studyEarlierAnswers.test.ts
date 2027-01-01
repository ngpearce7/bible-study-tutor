import { expect, test } from "vitest";
import { methods } from "./methods";
import { earlierStudyAnswers } from "./studyEarlierAnswers";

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
