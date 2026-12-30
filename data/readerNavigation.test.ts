import { expect, test, vi } from "vitest";
import { editVerseSelection, jumpVerses, parseReaderJump } from "./readerNavigation";

test.each([
  ["Ps 23", "Psalms", 23, undefined, undefined],
  ["Eph 2:8–10", "Ephesians", 2, 8, 10],
  ["1 Cor 13", "1 Corinthians", 13, undefined, undefined],
  ["John 3:16", "John", 3, 16, 16],
  ["Romans 8:1-4", "Romans", 8, 1, 4],
] as const)("recognises %s", (text, book, chapter, start, end) => {
  expect(parseReaderJump(text)).toMatchObject({ valid: true, book, chapter, start, end });
});
test.each(["love", "draw near", "what is faith?", "1 John"])("keeps %s in keyword search", (text) =>
  expect(parseReaderJump(text)).toBeNull(),
);
test.each(["John 0", "John 22", "Romans 8:0", "Eph 2:10-8"])("rejects %s", (text) =>
  expect(parseReaderJump(text)?.valid).toBe(false),
);
test("never silently shortens a jump beyond the chapter", () => {
  const rows = [1, 2, 3].map((verse) => ({ book_name: "John", chapter: 1, verse, text: "sample" }));
  expect(jumpVerses(rows, 2, 3)).toEqual(rows.slice(1));
  expect(jumpVerses(rows, 2, 4)).toEqual([]);
});
vi.mock("react-native", () => ({ Platform: { OS: "web" } }));

test.each([
  [[], 0, 5, [5], 5],
  [[5], 5, 2, [2, 3, 4, 5], 2],
  [[2, 3, 4], 2, 6, [2, 3, 4, 5, 6], 6],
  [[2, 3, 4], 4, 3, [2, 4], 4],
  [[2, 3], 3, 3, [2], 2],
  [[4], 4, 4, [], 0],
  [[], 8, 2, [2], 2],
] as [number[], number, number, number[], number][])(
  "edits %j from %i with verse %i",
  (current, anchor, verse, verses, next) => {
    const snapshot = [...current];
    expect(editVerseSelection(current, anchor, verse)).toEqual({ verses, anchor: next });
    expect(current).toEqual(snapshot);
  },
);
