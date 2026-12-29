import { expect, test } from "vitest";
import { buildMemoryBookOptions, buildMemoryBrowseSections, buildMemoryChapterOptions, type MemoryBrowseStatusFilter } from "./memory";

const verses = [
  { reference: "Psalm 40:1-3", verseText: "I waited patiently for the LORD", status: "memorized", reviewCount: 4, collections: ["Trust"], nextReviewAt: 1 },
  { reference: "Psalms 40:1", verseText: "I waited patiently", collections: ["Trust"], nextReviewAt: Date.now() + 86400000 },
  { reference: "Psalm 23:1", verseText: "The LORD is my shepherd", collections: ["Promises"] },
  { reference: "Psalm 40:2", verseText: "He lifted me", collections: ["Trust"], archivedAt: 1 }
];

function matches(query: string, status: MemoryBrowseStatusFilter = "all", chapter = "all") {
  return buildMemoryBrowseSections(verses.filter(v => !v.archivedAt), query, "Psalms", chapter, status, "Trust")
    .flatMap(section => section.verses.map(verse => verse.reference));
}

test("Psalm filters combine singular and plural references without rewriting saved verses", () => {
  expect(buildMemoryBookOptions(verses)).toEqual([{ book: "Psalms", count: 4 }]);
  expect(buildMemoryChapterOptions(verses, "Psalms").map(c => c.key)).toEqual(["Psalms:23", "Psalms:40"]);
  expect(matches("Psalms  40 : 1 – 3", "all", "Psalms:40")).toEqual(["Psalm 40:1-3"]);
  expect(matches("psalm 40", "learning", "Psalm:40")).toEqual(["Psalms 40:1"]);
});

test("search respects the collection, review status and memorisation filters", () => {
  expect(matches("  waited   Patiently  ", "due")).toEqual(["Psalm 40:1-3"]);
  expect(matches("Psalm 40", "memorized")).toEqual(["Psalm 40:1-3"]);
  expect(matches("LORD", "learning")).toEqual([]);
  expect(matches("")).toHaveLength(2);
});
