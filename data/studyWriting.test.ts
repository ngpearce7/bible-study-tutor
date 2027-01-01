import { expect, test } from "vitest";
import { fitSplit, readWritingPrefs, writingDefaults } from "./studyWriting";

test("writing defaults are safe for absent, corrupt and out-of-range device settings", () => {
  for (const raw of [
    null,
    "null",
    "bad",
    JSON.stringify({
      size: 100,
      spacing: -1,
      hidden: "true",
      count: 1,
      serif: 1,
      split: 10,
    }),
  ]) {
    expect(readWritingPrefs(raw)).toEqual(writingDefaults);
  }
});
test("only presentation preferences are read", () => {
  const style = {
    size: 20,
    spacing: 2,
    hidden: true,
    count: false,
    serif: true,
    split: 35,
  };
  expect(
    readWritingPrefs(JSON.stringify({ ...style, answer: "ignored" })),
  ).toEqual(style);
});
test("small desktop widths constrain both panes without losing the preferred split", () => {
  expect(fitSplit(35, 820)).toBe(41);
  expect(fitSplit(65, 820)).toBe(52);
  expect(fitSplit(65, 1000)).toBe(61);
  expect(fitSplit(35, 1200)).toBe(35);
  expect(fitSplit(80, 1200)).toBe(65);
  expect(fitSplit(44.7, 1200)).toBe(45);
  expect(fitSplit(65, 600)).toBe(50);
});
