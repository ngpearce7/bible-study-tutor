import { fetchBibleApiPassage, fetchBsbPassage, parseBsbPassageReference, type BibleVerse, type BibleApiTranslationId } from "./biblePassage";
import { memorySeasons } from "./seasonalMemory";
import type { Season } from "./seasons";

export type MemoryTranslation = "bsb" | BibleApiTranslationId;

function range(verses: BibleVerse[], reference: string) {
  const parsed = parseBsbPassageReference(reference);
  if (!parsed?.startVerse) throw Error("Invalid memory reference");
  const end = parsed.endVerse ?? parsed.startVerse;
  const selected = verses.filter(v => v.chapter === parsed.chapter && v.verse >= parsed.startVerse! && v.verse <= end);
  if (selected.length !== end - parsed.startVerse + 1 ||
      selected.some((v, i) => v.verse !== parsed.startVerse! + i || !v.text.trim())) throw Error("Incomplete passage");
  return selected;
}

// Load each chapter once so the memory text and its surrounding verses come from the same edition.
export async function loadSeasonalMemory(season: Season, translation: MemoryTranslation, signal: AbortSignal) {
  const readings = memorySeasons[season].readings;
  const chapters = new Map<string, BibleVerse[]>();
  for (const chapter of new Set(readings.map(item => item.reference.split(":")[0]))) {
    const passage = translation === "bsb" ? await fetchBsbPassage(chapter, signal)
      : await fetchBibleApiPassage(chapter, translation, signal);
    if (passage.translation_id.toLowerCase() !== translation || !passage.verses) throw Error("Translation unavailable");
    chapters.set(chapter, passage.verses);
  }
  return readings.map(({ reference, passage }) => {
    const verses = chapters.get(reference.split(":")[0])!;
    return {
      reference,
      text: range(verses, reference).map(v => v.text.trim()).join(" "),
      surrounding: range(verses, passage).map(v => v.verse + " " + v.text.trim()).join(" ")
    };
  });
}
