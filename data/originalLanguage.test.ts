import { expect, test } from "vitest";
import { bibleBooks } from "./bibleLibrary";
import { originalLanguage } from "./originalLanguage";

test("constructs verse links from canonical locations only", () => {
  for (const book of bibleBooks) {
    expect(originalLanguage(book, 1, 1)?.lexicon).toMatch(/^https:\/\/biblehub\.com\/lexicon\/[a-z1-3_]+\/1-1.htm$/);
  }
  expect(originalLanguage("Song of Solomon", 1, 1)?.interlinear).toContain("/songs/1-1.htm");
  expect(originalLanguage("1 John", 2, 3)?.lexicon).toContain("/1_john/2-3.htm");
  expect(originalLanguage("John?notes", 1, 1)).toBeNull();
  expect(originalLanguage("John", 22, 1)).toBeNull();
  expect(originalLanguage("John", 1, 0)).toBeNull();
});

test("distinguishes Aramaic passages and mixed verses", () => {
  const language = (book: string, chapter: number, verse: number) => originalLanguage(book, chapter, verse)?.language;
  expect(language("Genesis", 31, 47)).toBe("Hebrew and Aramaic");
  expect(language("Daniel", 2, 4)).toBe("Hebrew and Aramaic");
  expect(language("Daniel", 2, 5)).toBe("Aramaic");
  expect(language("Daniel", 8, 1)).toBe("Hebrew");
  expect(language("Jeremiah", 10, 11)).toBe("Aramaic");
  for (const [chapter, verse] of [[4, 8], [5, 1], [6, 18], [7, 12], [7, 26]]) {
    expect(language("Ezra", chapter, verse)).toBe("Aramaic");
  }
  for (const [chapter, verse] of [[4, 7], [6, 19], [7, 11], [7, 27]]) {
    expect(language("Ezra", chapter, verse)).toBe("Hebrew");
  }
});
