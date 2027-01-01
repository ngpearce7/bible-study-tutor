import { expect, test } from "vitest";
import { methods } from "./methods";
import { draftSummary, draftTargets, pickResumeStepIndex } from "./studyContinuation";
import { relatedStudyHistory } from "./journalReferences";
import { communityReferences } from "./communityScripture";

const row = {
  _id: "draft",
  profileId: "me",
  passage: "John 15:1-11",
  methodId: "oia",
  stepIndex: 2,
  updatedAt: 20,
};
test("only active drafts owned by the current profile produce navigation metadata", () => {
  const result = draftTargets(
    [
      { ...row, profileId: "other" },
      { ...row, journalArchived: true },
      { ...row, methodId: "removed" },
      { _id: "personal" },
      Object.assign({}, row, { answers: ["private"], shareNote: "private" }),
    ],
    "me",
  );
  expect(result).toEqual([
    { id: "draft", passage: row.passage, reference: row.passage, methodId: "oia", index: 2, updatedAt: 20 },
  ]);
  expect(draftSummary(result[0])).toContain("Step 3 of 4 · Interpret");
  expect(draftTargets([row], "")).toEqual([]);
});
test.each(methods)("$short resumes the saved prompt even if it is blank", (method) => {
  const answers = method.steps.map((step, index) => ({
    stepId: step.id,
    stepTitle: step.title,
    answer: index === 1 ? "first answer" : "",
  }));
  for (let i = 0; i < answers.length; i++) expect(pickResumeStepIndex(answers, i, method.id)).toBe(i);
  expect(pickResumeStepIndex(answers, 99, method.id)).toBe(1);
  expect(pickResumeStepIndex([], 2, method.id)).toBe(0);
});
test("restores legacy steps by title when the original step order changed", () => {
  expect(pickResumeStepIndex([{ stepTitle: "Interpret", answer: "" }], 0, "oia")).toBe(2);
});
test("related studies include overlap, personal references and memory while excluding the current draft, unrelated and archived records", () => {
  const ref = communityReferences("John 15:1-11")[0].passage;
  const memory = {
    _id: "memory",
    reference: "John 15:11-13",
    profileId: "me",
    verseText: "test",
    translationName: "BSB",
    updatedAt: 50,
  };
  const pages = {
    sessions: [
      { ...row, _id: "past", passage: "John 15", completedAt: 30 },
      { ...row, _id: "other", profileId: "other" },
      { ...row, _id: "archived", journalArchived: true },
    ],
    drafts: [row, { ...row, _id: "another", methodId: "soap" }],
    personalEntries: [{ _id: "reflection", profileId: "me", note: "See John 15:2", createdAt: 40 }],
    checkins: [{ ...row, _id: "unrelated", mood: "Encouragement" }],
  };
  const items = relatedStudyHistory(ref, pages, "me", "draft", [
    memory,
    { ...memory, archivedAt: 10 },
    { ...memory, profileId: "other" },
    { ...memory, reference: "John 15:12" },
  ]);
  expect(items.map((item) => item.row._id)).toEqual(["memory", "reflection", "past", "another"]);
});
