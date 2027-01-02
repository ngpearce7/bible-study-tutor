export type Guide = {
  title: string;
  lead: string;
  how: [string, string][];
  hint: string;
  chips: string[];
};
export type Example = Guide & {
  sample: [string, string][];
  why: string;
  wrong: string;
  better: string;
  reason: string;
  goal: string;
};

// Each technique has separate wording for a personal passage and the worked passage.
type Technique = { heading: string; personal: string; guided: string };
export type LessonCopy = {
  title: string;
  question: string;
  how: [Technique, Technique, Technique];
  sample: [reference: string, text: string][];
  why: string;
  wrong: string;
  better: string;
  reason: string;
  hint: string;
  focusHint: string;
  goal: string;
  chips: [string, string, string];
  focusChips: [string, string, string];
};
