import type { BibleVerse } from "./biblePassage";
import { displayBibleBookName } from "./bibleLibrary";
import { buildCoachingFeedback } from "./studyGuidance";

export function languageChapters(verses: BibleVerse[]) {
  const groups = new Map<
    string,
    { book: string; chapter: number; numbers: number[] }
  >();
  for (const { book_name, chapter, verse } of verses) {
    const book = displayBibleBookName(book_name);
    const key = book + " " + chapter;
    const group = groups.get(key) ?? { book, chapter, numbers: [] as number[] };
    if (!group.numbers.includes(verse)) group.numbers.push(verse);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function studyTutor(
  method: string,
  stepIdOrTitle: string,
  answer: string,
  enabled: boolean,
  locked: boolean,
) {
  if (!enabled || locked) return null;
  const value = answer
    .replace(/[\u200B\uFEFF]/g, "")
    .replace(/^[^\S\r\n]*[-•][^\S\r\n]*$/gm, "")
    .trim();
  return {
    words: value ? value.split(/\s+/).length : 0,
    prompts: buildCoachingFeedback(method, stepIdOrTitle, value),
  };
}
