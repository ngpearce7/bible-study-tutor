import { afterEach, expect, test, vi } from "vitest";
import { fetchBibleApiPassage, fetchBsbPassage, readerSources } from "./biblePassage";
import { groupReaderParagraphs, readerLayout } from "./readerLayout";

vi.mock("@/data/reliabilityMetrics", () => ({ trackReliabilityMetric: () => undefined }));
afterEach(() => vi.unstubAllGlobals());

test("Psalm title stays visible without editorial headings or a change to saved text", async () => {
  const content = [
    { type: "heading", content: ["The LORD Is My Shepherd"] },
    { type: "verse", number: 1, content: [
      { descriptive: true, text: "A Psalm of David." },
      { poem: 1, text: "The LORD is my shepherd;" }, { noteId: 50 },
      { poem: 2, text: "I shall not want." },
    ] },
    { type: "verse", number: 2, content: ["He makes me lie down in green pastures;"] },
    { type: "heading", content: ["Another section"] },
    { type: "line_break" },
    { type: "verse", number: 3, content: ["He restores my soul;"] },
  ];
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ chapter: { content } })));
  const chapter = await fetchBsbPassage("Psalms 23", new AbortController().signal);
  const first = chapter.verses![0];
  expect(readerLayout(first, "BSB", true)).toMatchObject({
    superscription: "A Psalm of David.", headings: ["The LORD Is My Shepherd"],
    text: "The LORD is my shepherd;\n\u2003I shall not want.",
  });
  expect(readerLayout(first, "BSB", false)).toMatchObject({ superscription: "A Psalm of David.", headings: [] });
  expect(first.text).toBe("A Psalm of David. The LORD is my shepherd; I shall not want.");
  const range = await fetchBsbPassage("Psalms 23:2-3", new AbortController().signal);
  expect(range.verses!.map(v => readerLayout(v, "BSB", true).headings)).toEqual([[], ["Another section"]]);
});

test("speech and note fragments stay together, explicit breaks and closing descriptions stay in order", () => {
  const verse = { book_name: "Test", chapter: 1, verse: 1, text: "A B C D" };
  readerSources.set(verse, { headings: [], pieces: [
    { text: "A", poem: 1 }, { noteId: 4 }, { text: "B", poem: 1 },
    { lineBreak: true }, { text: "C", poem: 1 }, { text: "D", descriptive: true },
  ] });
  expect(readerLayout(verse, "BSB", true)).toMatchObject({ text: "A B\nC\nD", superscription: "" });
});

test.each([
  ["web", "A Psalm by David.", "Yahweh is my shepherd:\nI shall lack nothing.", "Yahweh is my shepherd:\n\u2003I shall lack nothing."],
  ["kjv", "A Psalm of David.", "The LORD\nis my shepherd; I shall not want.", "The LORD is my shepherd; I shall not want."],
] as const)("uses %s Psalm titles and respects translation-specific breaks", async (id, title, text, expected) => {
  const verses = [{ book_name: "Psalms", chapter: 23, verse: 1, text }];
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ verses })));
  const chapter = await fetchBibleApiPassage("Psalms 23", id, new AbortController().signal);
  expect(readerLayout(chapter.verses![0], id, false)).toMatchObject({ superscription: title, text: expected });
});

test("paragraphs keep chapter boundaries, section headings and poetry separate", () => {
  const rows = [1, 2, 3, 4, 5, 1, 2].map((number, i) => {
    const verse = { book_name: "John", chapter: i < 5 ? 1 : 2, verse: number, text: "Verse " + number };
    const layout = readerLayout(verse, "BSB", true);
    if (i === 2) layout.headings = ["A new section"];
    if (i === 3) layout.poetry = true;
    return { verse, layout };
  });
  const groups = groupReaderParagraphs(rows);
  expect(groups.map(group => group.length)).toEqual([2, 1, 1, 1, 2]);
  expect(groups.flat()).toEqual(rows);
});
