import { BIBLE_CHAPTER_COUNTS, displayBibleBookName } from "./bibleLibrary";
import {
  fetchBibleApiPassage,
  fetchBsbPassage,
  parseBsbPassageReference,
  type BibleVerse,
} from "./biblePassage";

export function parseReaderJump(text: string) {
  const parsed = parseBsbPassageReference(text.replace(/[–—]/g, "-"));
  if (!parsed) return null;
  const { bookName, chapter, startVerse: start, endVerse } = parsed;
  const book = displayBibleBookName(bookName);
  const end = endVerse ?? start;
  const valid =
    chapter >= 1 &&
    chapter <= BIBLE_CHAPTER_COUNTS[book] &&
    (start === undefined || (start > 0 && end! >= start && end! <= 176));
  return { book, chapter, start, end, valid, reference: text.trim() };
}

export async function readerChapterVerses(
  book: string,
  chapter: number,
  translation: "bsb" | "web" | "kjv",
  signal: AbortSignal,
) {
  const ref = book + " " + chapter;
  const data =
    translation === "bsb"
      ? await fetchBsbPassage(ref, signal)
      : await fetchBibleApiPassage(ref, translation, signal);
  if (!data.verses?.length) throw new Error("Chapter unavailable");
  return data.verses;
}

export function jumpVerses(verses: BibleVerse[], start: number, end = start) {
  const selected = verses.filter((v) => v.verse >= start && v.verse <= end);
  return selected[0]?.verse === start && selected.at(-1)?.verse === end ? selected : [];
}

// Keep selection edits independent of bookmarks, highlights and reading progress.
export function editVerseSelection(current: number[], anchor: number, verse: number) {
  const start = current.includes(anchor) ? anchor : (current.at(-1) ?? verse);
  const verses = current.includes(verse)
    ? current.filter((n) => n !== verse)
    : [
        ...new Set([
          ...current,
          ...Array.from({ length: Math.abs(start - verse) + 1 }, (_, i) => Math.min(start, verse) + i),
        ]),
      ].sort((a, b) => a - b);
  return { verses, anchor: verses.includes(verse) ? verse : (verses.at(-1) ?? 0) };
}
