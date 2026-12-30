import { expandPlanReadingReferences } from "./biblePassage";
import { normalizeBibleBookName } from "./bibleLibrary";

export function historyScope(book: string, chapter: number, verses: number[]) {
  const numbers = [...new Set(verses)].sort((a, b) => a - b);
  const ranges: string[] = [];
  for (let i = 0; i < numbers.length; i++) {
    const start = numbers[i];
    while (numbers[i + 1] === numbers[i] + 1) i++;
    ranges.push(start === numbers[i] ? String(start) : start + "–" + numbers[i]);
  }
  const label = normalizeBibleBookName(book) + " " + chapter + (ranges.length ? ":" + ranges.join(", ") : "");
  function matches(reference?: string) {
    // Bound numeric ranges before expanding user-entered chapter spans.
    if (!reference || /\d{4}/.test(reference)) return false;
    return expandPlanReadingReferences(reference.replace(/[–—]/g, "-").replace(/\s*:\s*/g, ":")).some(
      (part) =>
        part.book === normalizeBibleBookName(book) &&
        part.chapter === chapter &&
        (!numbers.length || numbers.some((n) => n >= (part.startVerse ?? 1) && n <= (part.endVerse ?? 176))),
    );
  }
  return { label, matches };
}
