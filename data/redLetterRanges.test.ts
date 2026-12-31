import index from "../public/bible-red-letters.json";
import { describe, expect, it } from "vitest";
import { redLetterRanges } from "./redLetterRanges";

describe("reader speech markings", () => {
  it.each([
    ["BSB", "Jesus turned and saw them following. “What do you want?” He asked. They said to Him, “Rabbi” (which means Teacher), “where are You staying?”", "“What do you want?”"],
    ["web", "Jesus turned, and saw them following, and said to them, “What are you looking for?” They said to him, “Rabbi” (which is to say, being interpreted, Teacher), “where are you staying?”", "“What are you looking for?”"],
    ["kjv", "Then Jesus turned, and saw them following, and saith unto them, What seek ye? They said unto him, Rabbi, (which is to say, being interpreted, Master,) where dwellest thou?", "What seek ye?"],
  ])("separates speech from narration and other speakers in %s", (id, text, expected) => {
    const verse = { book_name: "John", chapter: 1, verse: 38, text };
    expect(redLetterRanges(index, id, verse).map(([a, b]) => text.slice(a, b))).toEqual([expected]);
    expect(redLetterRanges(index, id, { ...verse, text: "Different wording" })).toEqual([]);
  });

  it("leaves the narrator between two quotations in the normal colour", () => {
    const text = "“Woman, what is that to you and to Me?” Jesus replied. “My hour has not yet come.”";
    const ranges = redLetterRanges(index, "BSB", { book_name: "John", chapter: 2, verse: 4, text });
    expect(ranges.map(([a, b]) => text.slice(a, b))).toEqual([
      "“Woman, what is that to you and to Me?”",
      "“My hour has not yet come.”",
    ]);
  });

  it("distinguishes a whole quotation from narration and unknown editions", () => {
    const verse = { book_name: "John", chapter: 14, verse: 1, text: "“Do not let your hearts be troubled. You believe in God; believe in Me as well." };
    expect(redLetterRanges(index, "bsb", verse)).toEqual([[0, verse.text.length]]);
    expect(redLetterRanges(index, "other", verse)).toEqual([]);
    expect(redLetterRanges(index, "bsb", { ...verse, chapter: 1, text: "In the beginning was the Word" })).toEqual([]);
  });
});
