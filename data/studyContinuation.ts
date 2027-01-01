import { methods } from "./methods";
export function pickResumeStepIndex(
  answers: { stepId?: string; stepTitle?: string; answer: string }[],
  requestedIndex: number,
  methodId: string,
) {
  const selectedMethod = methods.find((item) => item.id === methodId) || methods[0];
  const currentIndexForSavedAnswer = (savedIndex: number) => {
    const saved = answers[savedIndex];
    if (!saved) return -1;
    const byId = saved.stepId ? selectedMethod.steps.findIndex((step) => step.id === saved.stepId) : -1;
    if (byId >= 0) return byId;
    const byTitle = saved.stepTitle
      ? selectedMethod.steps.findIndex((step) => step.title === saved.stepTitle)
      : -1;
    return byTitle >= 0 ? byTitle : Math.min(savedIndex, selectedMethod.steps.length - 1);
  };

  // A saved prompt may be blank because the user just advanced to it.
  const requested = answers[requestedIndex];
  if (
    requested &&
    selectedMethod.steps.some((step) => step.id === requested.stepId || step.title === requested.stepTitle)
  )
    return currentIndexForSavedAnswer(requestedIndex);
  if (answers[requestedIndex]?.answer?.trim()) return Math.max(0, currentIndexForSavedAnswer(requestedIndex));

  for (let index = Math.min(requestedIndex, answers.length - 1); index >= 0; index -= 1) {
    if (answers[index]?.answer?.trim()) return Math.max(0, currentIndexForSavedAnswer(index));
  }

  const firstAnswered = answers.findIndex((item) => item.answer.trim());
  return Math.max(0, currentIndexForSavedAnswer(firstAnswered));
}

export type DraftTarget = {
  id: string;
  passage: string;
  methodId: string;
  reference: string;
  index: number;
  updatedAt: number;
};

// Keep only navigation metadata. The workspace subscription restores the latest
// revision and checks this device for unsynced changes before enabling saves.
export function draftTargets(
  rows: (
    | {
        _id: string;
        profileId: string;
        journalArchived?: boolean;
        methodId: string;
        passage: string;
        passageReference?: string;
        stepIndex: number;
        updatedAt: number;
      }
    | { _id: string }
  )[],
  profileId: string,
): DraftTarget[] {
  return rows.flatMap((row) => {
    if (
      !("stepIndex" in row) ||
      !profileId ||
      row.profileId !== profileId ||
      row.journalArchived ||
      !row.passage?.trim()
    )
      return [];
    const method = methods.find((m) => m.id === row.methodId);
    if (!method) return [];
    return [
      {
        id: row._id,
        passage: row.passage,
        methodId: row.methodId,
        reference: row.passageReference || row.passage,
        index: method.steps[row.stepIndex] ? row.stepIndex : 0,
        updatedAt: row.updatedAt,
      },
    ];
  });
}

export function draftSummary(target: DraftTarget) {
  const method = methods.find((m) => m.id === target.methodId)!;
  return (
    method.short +
    " · Step " +
    (target.index + 1) +
    " of " +
    method.steps.length +
    " · " +
    method.steps[target.index].title
  );
}
