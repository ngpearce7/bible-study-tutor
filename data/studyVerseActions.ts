import { normalizeBibleBookName } from "./bibleLibrary";
import type { BibleVerse } from "./biblePassage";
import { readerLayout } from "./readerLayout";

export type ScriptureExcerpt = { reference: string; text: string };
export type StudyInsert = (excerpts: ScriptureExcerpt[]) => boolean;

// Work in passage order. Never quote across a gap as though the missing verse was selected.
export function studyExcerpts(
  verses: BibleVerse[],
  translation: string,
): ScriptureExcerpt[] {
  const groups: BibleVerse[][] = [];
  for (const verse of verses) {
    const group = groups[groups.length - 1];
    const last = group?.[group.length - 1];
    if (
      last &&
      last.book_name === verse.book_name &&
      last.chapter === verse.chapter &&
      last.verse + 1 === verse.verse
    ) {
      group.push(verse);
    } else {
      groups.push([verse]);
    }
  }
  return groups.map((group) => {
    const first = group[0];
    const end = group.length === 1 ? "" : "–" + group[group.length - 1].verse;
    return {
      reference:
        normalizeBibleBookName(first.book_name) + " " + first.chapter + ":" + first.verse + end,
      text: group
        .map((verse) => readerLayout(verse, translation, false).text.trim())
        .join(" "),
    };
  });
}

export function toggleStudyPins(current: string[], selected: string[]) {
  return selected.every((key) => current.includes(key))
    ? current.filter((key) => !selected.includes(key))
    : Array.from(new Set([...current, ...selected]));
}
