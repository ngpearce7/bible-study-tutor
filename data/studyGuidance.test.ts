import { expect, test } from "vitest";
import { methods } from "./methods";
import { buildCoachingFeedback, buildStudyWritingPrompts } from "./studyGuidance";

test.each(methods)("$short has starters for each writing step and preserves custom prompts", method => {
  for (const step of method.steps) {
    const defaults = buildStudyWritingPrompts(method.id, step.id);
    expect(defaults.length > 0).toBe(step.responseType === "text");
    expect(buildStudyWritingPrompts(method.id, step.id, ["My note", "My note"])).toEqual([...defaults, "My note"]);
    expect(buildCoachingFeedback(method.id, step.title, "")).toEqual([]);
    if (step.responseType === "text") {
      expect(buildCoachingFeedback(method.id, step.title, step.example).length).toBeGreaterThan(0);
    }
  }
});

test("Inductive questions and coaching both model the two-question exercise", () => {
  const step = methods.find(m => m.id === "inductive")!.steps.find(s => s.id === "questions")!;
  expect(step.example.match(/\?/g)).toHaveLength(2);
  expect(step.example).toMatch(/\b(How|Why)\b/);
  for (const answer of ["What happened?", step.example]) {
    expect(buildCoachingFeedback("inductive", step.title, answer).join(" ")).toContain("two questions");
  }
});

test("Lectio reflection checks the surrounding passage even when a phrase is named", () => {
  for (const answer of ["I feel unsettled", "I notice a phrase in verse 2"]) {
    expect(buildCoachingFeedback("lectio", "Meditate", answer).join(" ")).toContain("surrounding verses");
  }
  expect(buildStudyWritingPrompts("lectio", "meditate")).toContain("In light of these verses, I want to pray...");
});
