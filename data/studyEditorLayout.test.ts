import { test, expect } from "vitest";
import { editorScrollDelta, numberStudyLines } from "./studyEditorLayout";

test("keeps a selection above the keyboard and below the toolbar without moving visible text", () => {
  expect(editorScrollDelta(360, 395, 395, 90, 350)).toBe(45);
  expect(editorScrollDelta(70, 110, 70, 90, 350)).toBe(-20);
  expect(editorScrollDelta(130, 160, 160, 90, 350)).toBe(0);
  expect(editorScrollDelta(60, 470, 60, 90, 350)).toBe(-30);
  expect(editorScrollDelta(60, 470, 470, 90, 350)).toBe(120);
  expect(editorScrollDelta(60, 470, 470, 90, 80)).toBe(0);
});
test("native numbered lists preserve blank lines and replace existing list markers", () => {
  expect(numberStudyLines("")).toBe("1. ");
  expect(numberStudyLines("- One\n\n2. Two\nJohn 1:3")).toBe(
    "1. One\n\n2. Two\n3. John 1:3",
  );
});
