import { fetchBibleApiPassage, fetchBsbPassage, forgetChapter, parseBsbPassageReference, type BibleVerse, type BibleApiTranslationId } from "./biblePassage";
import { throwIfRequestAborted } from "./network";
import { memorySeasons } from "./seasonalMemory";
import type { Season } from "./seasons";

export type MemoryTranslation = "bsb" | BibleApiTranslationId;

function range(verses: BibleVerse[], reference: string, contextEdition?: MemoryTranslation) {
  const parsed = parseBsbPassageReference(reference);
  if (!parsed?.startVerse) throw Error("Invalid memory reference");
  const { startVerse, endVerse = startVerse, chapter, bookId } = parsed;
  const selected = verses.filter(v => v.chapter === chapter && v.verse >= startVerse && v.verse <= endVerse);
  // The BSB chapter goes directly from Mark 15:27 to 15:29. Preserve the
  // provider's numbering. A memorised excerpt must always be complete.
  let index = 0;
  for (let n = startVerse; n <= endVerse; n++) {
    const verse = selected[index];
    if (contextEdition === "bsb" && bookId === "MRK" && chapter === 15 && n === 28 && verse?.verse === 29) continue;
    if (verse?.verse !== n || !verse.text.trim()) throw Error("Incomplete passage");
    index++;
  }
  if (index !== selected.length) throw Error("Incomplete passage");
  return selected;
}

function retryDelay(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer);
      reject(Object.assign(new Error("Request aborted"), { name: "AbortError" }));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, 800);
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
  });
}

async function loadChapter(chapter: string, translation: MemoryTranslation, signal: AbortSignal) {
  const fetchChapter = () => translation === "bsb" ? fetchBsbPassage(chapter, signal)
    : fetchBibleApiPassage(chapter, translation, signal);
  try {
    return await fetchChapter();
  } catch (error) {
    throwIfRequestAborted(signal);
    const status = (error as { status?: number })?.status;
    if (!(error instanceof TypeError || (error instanceof Error && error.name === "TimeoutError") ||
      status === 408 || (status && status >= 500))) throw error;
    await retryDelay(signal);
    throwIfRequestAborted(signal);
    return fetchChapter();
  }
}

export async function loadSeasonalMemory(season: Season, translation: MemoryTranslation, signal: AbortSignal) {
  const readings = memorySeasons[season].readings;
  const chapters = new Map<string, BibleVerse[]>();
  const results = [];
  for (const { reference, passage } of readings) {
    throwIfRequestAborted(signal);
    const chapter = reference.split(":")[0];
    let verses = chapters.get(chapter);
    if (!verses) {
      const result = await loadChapter(chapter, translation, signal);
      throwIfRequestAborted(signal);
      if (result.translation_id?.toLowerCase() !== translation || !result.verses) {
        forgetChapter(chapter, translation);
        throw Error("Translation unavailable");
      }
      verses = result.verses;
      chapters.set(chapter, verses);
    }
    try {
      results.push({
        reference,
        text: range(verses, reference).map(v => v.text.trim()).join(" "),
        surrounding: range(verses, passage, translation).map(v => v.verse + " " + v.text.trim()).join(" ")
      });
    } catch (error) {
      forgetChapter(chapter, translation);
      throw error;
    }
  }
  return results;
}
