import type { BibleVerse } from "./biblePassage";

// Verse numbering sometimes differs. Never align by array position or fill a
// missing verse with text from another edition.
export function compareRows(columns: BibleVerse[][], chapter: number, selection: number[], limited: boolean) {
  const maps = columns.map(
    (verses) =>
      new Map(verses.filter((v) => v.chapter === chapter && v.verse > 0).map((v) => [v.verse, v.text])),
  );
  const numbers = selection.length
    ? selection
    : limited
      ? [...maps[0].keys()]
      : maps.flatMap((m) => [...m.keys()]);
  return [...new Set(numbers)]
    .sort((a, b) => a - b)
    .map((number) => ({
      number,
      texts: maps.map((m) => m.get(number)),
    }));
}
