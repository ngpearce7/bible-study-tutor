import { bibleBooks, BIBLE_BOOK_ALIASES, BIBLE_CHAPTER_COUNTS, normalizeBibleBookName } from "./bibleLibrary";
import type { BibleVerse } from "./biblePassage";

export type CommunityReference = {
  book: string;
  chapter: number;
  reference: string;
  start?: number;
  end?: number;
};

const books = new Map(Object.entries(BIBLE_BOOK_ALIASES));
const fullNames = new Set([...bibleBooks, "Psalm"].map(name => name.toLowerCase()));
for (const name of [...bibleBooks, "Psalm"]) books.set(name.toLowerCase(), name);
const names = [...books.keys()].sort((a, b) => b.length - a.length).map(key => key.replaceAll(" ", "\\s*"));
// Match only a complete single-chapter reference. Never send surrounding post text to a Bible provider.
const pattern = new RegExp(
  String.raw`\b(${names.join("|")})\.?[ \t]*(\d{1,3})(?:[ \t]*:[ \t]*(\d{1,3})(?:[ \t]*[-–—][ \t]*(\d{1,3}))?)?\b(?![ \t]*(?:[-–—][ \t]*\d|:[ \t]*\d))`,
  "gi"
);
const compactBooks = new Map([...books].map(([key, name]) => [key.replaceAll(" ", ""), name]));

export function communityReferences(text: string) {
  const results: { offset: number; label: string; passage: CommunityReference }[] = [];
  for (const match of text.matchAll(pattern)) {
    const [label, rawBook, number, first, last] = match;
    const key = rawBook.toLowerCase().replace(/\s+/g, " ");
    // Avoid ordinary phrases like “is 2” or “am 5” being read as chapters.
    if (!first && !fullNames.has(key)) continue;
    if (["is", "am", "ex"].includes(rawBook)) continue;
    const name = compactBooks.get(key.replaceAll(" ", ""));
    if (!name) continue;
    const book = name === "Psalm" ? "Psalms" : name;
    const chapter = Number(number);
    const start = first ? Number(first) : undefined;
    const end = last ? Number(last) : start;
    if (!chapter || chapter > BIBLE_CHAPTER_COUNTS[book] || start === 0 || (end ?? 0) < (start ?? 0)) continue;
    const reference = normalizeBibleBookName(book) + " " + chapter + (start ? ":" + start + (end !== start ? "-" + end : "") : "");
    results.push({ offset: match.index!, label, passage: { book, chapter, reference, start, end } });
  }
  return results;
}

export function selectCommunityVerses(passage: CommunityReference, verses: BibleVerse[]) {
  if (!passage.start) return verses;
  const start = passage.start;
  const end = passage.end ?? start;
  const selected = verses.filter(v => v.verse >= start && v.verse <= end);
  // An out-of-range citation must not silently turn into a shorter saved passage.
  return selected[0]?.verse === start && selected.at(-1)?.verse === end ? selected : [];
}
