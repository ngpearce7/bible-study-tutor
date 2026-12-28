import { expect, it } from "vitest";
import { communityReferences, selectCommunityVerses } from "./communityScripture";
import { bibleBooks } from "./bibleLibrary";

const refs = (text: string) => communityReferences(text).map(match => match.passage.reference);

it("recognises all books and preserves the exact spans in the original post", () => {
  for (const name of bibleBooks) expect(communityReferences(name + " 1:1")[0]?.passage.book).toBe(name);
  const text = "🙏 See 1 Jn. 4:7–8, John 3:16 and Psalm 23. Again, John 3:16.";
  expect(refs(text)).toEqual(["1 John 4:7-8", "John 3:16", "Psalm 23", "John 3:16"]);
  for (const { offset, label } of communityReferences(text)) expect(text.slice(offset, offset + label.length)).toBe(label);
});

it("avoids partial references, invalid chapters and ordinary text", () => {
  expect(refs("It is 2 days. It is 5:30, John 0:1, John 22:3, Mark 4:0, Romans 8:9-2, John 2-4, John 3:16–4:2, BookJohn 2:3")).toEqual([]);
  expect(refs("John 3:16: a familiar verse")).toEqual(["John 3:16"]);
  expect(refs("Song of Solomon 2:1 — Ps 119:105—106")).toEqual(["Song of Solomon 2:1", "Psalm 119:105-106"]);
});

it("selects only the requested verses and rejects truncated ranges", () => {
  const rows = [1, 2, 3].map(verse => ({ verse, book_name: "John", chapter: 1, text: String(verse) }));
  const select = (ref: string) => selectCommunityVerses(communityReferences(ref)[0].passage, rows);
  expect(select("John 1")).toEqual(rows);
  expect(select("John 1:2-3")).toEqual(rows.slice(1));
  expect(select("John 1:2-5")).toEqual([]);
  expect(select("John 1:4")).toEqual([]);
});
