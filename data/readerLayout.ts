import { readerSources, type BibleVerse } from "./biblePassage";
import { flattenBsbVerseContent } from "./bibleLibrary";
import titles from "./psalmTitles.json";

type Line = { kind: "body" | "heading" | "description"; level: number; parts: string[] };

export function readerLayout(verse: BibleVerse, translation: string, showHeadings: boolean) {
  const source = readerSources.get(verse);
  const headings = showHeadings ? source?.headings ?? [] : [];
  const descriptions: string[] = [];
  const edition = translation.toLowerCase();
  const psalm = /^Psalms?$/i.test(verse.book_name);
  if (psalm && verse.verse === 1 && (edition === "web" || edition === "kjv")) {
    const table: Record<number, string> = titles[edition];
    const title = table[verse.chapter];
    if (title && !verse.text.startsWith(title)) descriptions.push(title);
  }

  const lines: Line[] = [];
  let newLine = false;
  let poetry = psalm;
  for (const piece of source?.pieces ?? [verse.text]) {
    const item = typeof piece === "string" ? { text: piece } : piece;
    if (item.lineBreak) newLine = true;
    if (item.heading) {
      if (showHeadings) lines.push({ kind: "heading", level: 0, parts: [item.heading] });
      newLine = true;
      continue;
    }
    if (!item.text?.trim()) continue;
    if (item.descriptive && !lines.length) {
      descriptions.push(item.text);
      continue;
    }
    const level = item.poem ?? 0;
    if (level) poetry = true;
    const kind = item.descriptive ? "description" : "body";
    const last = lines[lines.length - 1];
    // Notes and speech markers can split one poetic line into several runs.
    if (!newLine && last && last.level === level && last.kind === kind) last.parts.push(item.text);
    else lines.push({ kind, level, parts: [item.text] });
    newLine = false;
  }
  const body = lines.map(line => ({
    kind: line.kind,
    text: (line.level > 1 ? " " : "") + (edition === "bsb" ? flattenBsbVerseContent(line.parts) : line.parts.join(" ")),
  }));
  return {
    headings,
    superscription: flattenBsbVerseContent(descriptions),
    poetry,
    body,
    text: body.map(line => line.text).join("\n"),
  };
}

type ReaderRow = { verse: BibleVerse; layout: ReturnType<typeof readerLayout> };

export function groupReaderParagraphs(rows: ReaderRow[]) {
  const groups: ReaderRow[][] = [];
  for (const row of rows) {
    const previous = groups[groups.length - 1];
    const { headings, superscription, poetry } = row.layout;
    if (
      !previous ||
      previous[0].verse.chapter !== row.verse.chapter ||
      previous[0].verse.book_name !== row.verse.book_name ||
      headings.length ||
      superscription ||
      poetry ||
      previous[0].layout.poetry
    )
      groups.push([row]);
    else previous.push(row);
  }
  return groups;
}
