import { expect, test } from "vitest";
import { compareRows } from "./readerComparison";

const verse = (verse: number, text: string, chapter = 1) => ({ book_name: "Mark", chapter, verse, text });
const editions = [
  [verse(2, "b"), verse(4, "d")],
  [verse(3, "C"), verse(4, "D"), verse(4, "wrong chapter", 2)],
  [verse(2, "two"), verse(4, "four")],
];

test("keeps verse numbers aligned across missing verses and different chapter lengths", () => {
  expect(compareRows(editions, 1, [], false)).toEqual([
    { number: 2, texts: ["b", undefined, "two"] },
    { number: 3, texts: [undefined, "C", undefined] },
    { number: 4, texts: ["d", "D", "four"] },
  ]);
});
test("compares only explicitly selected verses without altering selection", () => {
  const selected = [4, 2];
  expect(compareRows(editions, 1, selected, false).map((v) => v.number)).toEqual([2, 4]);
  expect(selected).toEqual([4, 2]);
});
test("keeps plan and linked readings within the displayed text", () => {
  expect(compareRows(editions, 1, [], true).map((v) => v.number)).toEqual([2, 4]);
});
