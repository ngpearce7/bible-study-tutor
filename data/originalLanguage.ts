import {
  bibleBooks,
  BIBLE_CHAPTER_COUNTS,
  NEW_TESTAMENT_BOOKS,
  normalizeBibleBookName,
} from "./bibleLibrary";
import { bibleHubBookSlug } from "./studyHelp";

function verseLanguage(book: string, chapter: number, verse: number) {
  if (NEW_TESTAMENT_BOOKS.includes(book)) return "Greek";
  // Daniel switches mid-verse. Genesis gives the place name in both languages.
  if (
    (book === "Daniel" && chapter === 2 && verse === 4) ||
    (book === "Genesis" && chapter === 31 && verse === 47)
  )
    return "Hebrew and Aramaic";
  if (book === "Daniel" && ((chapter === 2 && verse > 4) || (chapter >= 3 && chapter <= 7))) return "Aramaic";
  if (
    book === "Ezra" &&
    ((chapter === 4 && verse >= 8) ||
      chapter === 5 ||
      (chapter === 6 && verse <= 18) ||
      (chapter === 7 && verse >= 12 && verse <= 26))
  )
    return "Aramaic";
  if (book === "Jeremiah" && chapter === 10 && verse === 11) return "Aramaic";
  return "Hebrew";
}

export function originalLanguage(book: string, chapter: number, verse: number) {
  if (
    !bibleBooks.includes(book) ||
    !Number.isInteger(chapter) ||
    chapter < 1 ||
    chapter > BIBLE_CHAPTER_COUNTS[book] ||
    !Number.isInteger(verse) ||
    verse < 1 ||
    verse > 176
  )
    return null;
  const path = `${bibleHubBookSlug(book)}/${chapter}-${verse}.htm`;
  return {
    reference: `${normalizeBibleBookName(book)} ${chapter}:${verse}`,
    language: verseLanguage(book, chapter, verse),
    interlinear: "https://biblehub.com/interlinear/" + path,
    lexicon: "https://biblehub.com/lexicon/" + path,
  };
}
