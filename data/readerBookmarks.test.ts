import { expect, test } from "vitest";
import { canAddReaderEntry, readerEntries, savedBookmark, withoutBookmark } from "./readerBookmarks";

const chapter = { id: "chapter", reference: "John 1", book: "John", chapter: 1, createdAt: "" };
const verse = { ...chapter, id: "verse", reference: "John 1:3", startVerse: 3, note: "Sample note" };
const range = { ...verse, id: "range", reference: "John 1:3-5", endVerse: 5, note: undefined };

test("removing the exact verse bookmark keeps notes, overlapping ranges and chapter marks", () => {
  const items = [chapter, verse, range];
  expect(savedBookmark(items, "John 1:4")).toBeUndefined();
  const next = withoutBookmark(items, savedBookmark(items, "John 1:3")!.id, "");
  expect(savedBookmark(next, "John 1:3")).toBeUndefined();
  expect(next).toEqual([chapter, { ...verse, bookmarked: false }, range]);
  expect(withoutBookmark(next, range.id, "")).toEqual([chapter, next[1]]);
  expect(withoutBookmark(next, chapter.id, "")).toEqual([next[1], range]);
});

test("removal keeps an active draft available until the editor closes", () => {
  const draft = withoutBookmark([chapter], chapter.id, chapter.id);
  expect(readerEntries(draft, chapter.id)).toHaveLength(1);
  expect(readerEntries(draft, "")).toHaveLength(0);
});

test("full libraries allow re-bookmarking notes without displacing other records", () => {
  const items = Array.from({length: 30}, (_, i) => ({ ...verse, id: String(i), reference: "John 1:" + (i + 1), bookmarked: false }));
  expect(canAddReaderEntry(items, "John 1:3")).toBe(true);
  expect(canAddReaderEntry(items, "John 1:31")).toBe(false);
});
