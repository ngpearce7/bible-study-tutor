import { expect, test } from "vitest";
import { buildMemoryPracticeTokens, memoryPracticeProgress } from "@/data/memory";

test("standalone punctuation never becomes an empty memory blank", () => {
  const tokens = buildMemoryPracticeTokens("God.’ — Matthew 4:4", 3, 0);
  expect(tokens.map(({ text, blank }) => [text, blank])).toEqual([
    ["God.’", true],
    ["—", false],
    ["Matthew", true],
    ["4:4", true]
  ]);
});

test("punctuation does not shift the every-second-word practice pattern", () => {
  const tokens = buildMemoryPracticeTokens("God. — Matthew 4:4", 2, 0);
  expect(tokens.filter((token) => token.blank).map((token) => token.text)).toEqual(["God.", "4:4"]);
});

test("review progress counts only blanks and includes the reference before finishing", () => {
  const blanks = buildMemoryPracticeTokens("Be still. Psalm 46:10", 2, 1).filter(token => token.blank);
  expect(memoryPracticeProgress([], {})).toEqual({ correct: 0, complete: false });
  expect(memoryPracticeProgress(blanks, { 0: "Be", 1: "STILL" })).toEqual({ correct: 1, complete: false });
  expect(memoryPracticeProgress(blanks, { 1: "still", 3: "46:11" })).toEqual({ correct: 1, complete: false });
  expect(memoryPracticeProgress(blanks, { 1: "still", 3: "46:10" })).toEqual({ correct: 2, complete: true });
});
