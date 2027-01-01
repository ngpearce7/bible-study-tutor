import type { StudyStep } from "./methods";

export type StudyResponse = {
  stepId: string;
  stepTitle: string;
  answer: string;
};

export function earlierStudyAnswers(
  steps: StudyStep[],
  responses: StudyResponse[],
  current: number,
) {
  if (!steps[current]) return [];
  return responses.slice(0, current).filter(({ stepId, answer }, index) => {
    const step = steps[index];
    if (step.id !== stepId || step.responseType !== "text") return false;
    // Empty editor paragraphs and list items can still contain markup.
    return !!answer
      .replace(
        /<\/?(?:p|br|div|span|em|strong|b|i|u|ul|ol|li|mark|blockquote)\b[^>]*>/gi,
        "",
      )
      .replace(/&nbsp;|&#160;|&#xa0;|[\s\u200B-\u200D\uFEFF]/gi, "");
  });
}
