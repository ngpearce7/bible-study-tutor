// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { ReaderPanels, type Reading } from "../components/ReaderPanels";
import { theme } from "../components/theme";
import { bibleBooks, normalizeBibleBookName } from "./bibleLibrary";
import { parseReaderJump } from "./readerNavigation";
import { loadBookIntroduction as nativeGuide } from "./bookIntroductions.native";
import guides from "../public/bible-introductions.json";

vi.mock("./deviceKey", () => ({ getCachedDeviceKey: () => null }));
vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));

test("all books have unique, book-specific introductions and valid study ranges", async () => {
  expect(Object.keys(guides)).toEqual(bibleBooks);
  expect(new Set(Object.values(guides).map((g) => g.setting)).size).toBe(66);
  for (const [book, g] of Object.entries(guides)) {
    expect(g.outline.length).toBeGreaterThanOrEqual(3);
    expect(g.genre).toBeTruthy();
    const ref = parseReaderJump(normalizeBibleBookName(book) + " " + g.reference);
    expect(ref, book).toMatchObject({ book, valid: true });
    expect(ref?.end).toBeGreaterThan(ref?.start || 0);
    expect(await nativeGuide(book, new AbortController().signal)).toEqual(g);
  }
});

test("browsing another book and previewing its passage preserves the active reader", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const navigate = vi.fn(),
    close = vi.fn(),
    read = { John: [1], Ephesians: [2] };
  const request = vi.fn(async (url: string) => {
    if (url === "/bible-introductions.json") return Response.json(guides);
    return Response.json({
      verses: Array.from({ length: 10 }, (_, i) => ({
        book_name: "Ephesians",
        chapter: 2,
        verse: i + 1,
        text: "Verse " + (i + 1),
      })),
    });
  });
  vi.stubGlobal("fetch", request);
  const click = async (label: string) => {
    const b = Array.from(document.querySelectorAll<HTMLElement>("button,[role=button]")).find(
      (b) => b.getAttribute("aria-label") === label,
    );
    expect(b, label).toBeDefined();
    await act(async () => b!.click());
  };
  try {
    await act(async () =>
      root.render(
        createElement(ReaderPanels, {
          book: "John",
          chapter: 1,
          translation: "kjv",
          panel: "Browse Bible",
          read,
          selection: [3],
          passage: null,
          limited: false,
          close,
          openRecent: navigate,
          selectTranslation: navigate,
          onKeyword: navigate,
          compare: navigate,
          translations: [],
          history: [],
          reading: {
            palette: theme.light,
            phone: true,
            blue: "#244a70",
            accent: "#855120",
            size: 18,
            text: { lineHeight: 24 },
          } as Reading,
        }),
      ),
    );
    await click("Ephesians");
    await click("Introduction to Ephesians");
    for (const paragraph of guides.Ephesians.setting.split("\n\n")) {
      expect(document.body.textContent).toContain(paragraph);
    }
    await click("Expand all");
    expect(document.body.textContent).toContain("Connections with earlier Scripture");
    expect(document.body.textContent).toContain(guides.Ephesians.outline[0].text);
    expect(document.body.textContent).toContain("Sources and further reading");
    expect(request).toHaveBeenCalledTimes(1);
    await click("Read Ephesians 2:1-10 · KJV");
    expect(request.mock.calls[1][0]).toContain("Ephesians%202%3A1-10?translation=kjv");
    expect(document.body.textContent).toContain("Verse 10");
    await click("Hide passage");
    expect(document.body.textContent).toContain(guides.Ephesians.outline[0].text);
    await click("Collapse all");
    expect(document.body.textContent).not.toContain(guides.Ephesians.outline[0].text);
    await click("‹ Back to chapters");
    expect(document.body.textContent).toContain("1 of 6 read");
    expect(read).toEqual({ John: [1], Ephesians: [2] });
    expect(navigate).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

test("Psalms follows all five divisions and uses valid Scripture links", () => {
  const p = guides.Psalms;
  expect(p.outline.map((o) => o.range)).toEqual([
    "Psalms 1–41",
    "Psalms 42–72",
    "Psalms 73–89",
    "Psalms 90–106",
    "Psalms 107–150",
  ]);
  const references = new Set(p.outline.map((o) => o.reference));
  for (const part of [...p.sections, ...p.outline]) {
    for (const match of part.text.matchAll(/\[([^\]]+)\]/g)) references.add(match[1]);
  }
  references.add("Psalm 23");
  expect(references.size).toBe(41);
  for (const ref of references) expect(parseReaderJump(ref)?.valid, ref).toBe(true);
  for (const source of p.sources) expect(new URL(source.url).protocol).toBe("https:");
});

test("all guides have distinct disclosures, sources and working reader links", () => {
  for (const [book, guide] of Object.entries(guides)) {
    expect(guide, book).not.toHaveProperty("question");
    expect(guide.sections, book).toHaveLength(5);
    expect(guide.outlineIntro, book).toBeTruthy();
    const keys = [...guide.sections.map((s) => s.title), ...guide.outline.map((o) => o.label)];
    expect(new Set(keys).size, book).toBe(keys.length);
    for (const part of guide.outline) {
      expect(part.range && part.title && part.text, book).toBeTruthy();
      expect(parseReaderJump(part.reference), part.reference).toMatchObject({ valid: true, book });
    }
    for (const prose of [guide.setting, ...[...guide.sections, ...guide.outline].map((s) => s.text)]) {
      for (const [, ref] of prose.matchAll(/\[([^\]]+)\]/g)) {
        expect(parseReaderJump(ref)?.valid, book + " links to " + ref).toBe(true);
      }
    }
    expect(guide.sources.length, book).toBeGreaterThanOrEqual(3);
    for (const source of guide.sources) {
      expect(source.title && source.note, book).toBeTruthy();
      expect(new URL(source.url).protocol).toBe("https:");
    }
  }
});

test("passage previews include the events and examples described in the introductions", () => {
  const passages = (book: keyof typeof guides) => {
    const guide = guides[book];
    return [...guide.sections, ...guide.outline].flatMap(({ text }) =>
      Array.from(text.matchAll(/\[([^\]]+)\]/g), (match) => match[1]),
    );
  };
  for (const book of ["Hosea", "Matthew"] as const) {
    expect(passages(book)).toEqual(expect.arrayContaining(["Matthew 2:13–15", "Matthew 2:19–23"]));
  }
  expect(passages("Ezra")).toEqual(expect.arrayContaining(["Ezra 10:18–19", "Ezra 10:44"]));
  expect(passages("Judges")).toEqual(expect.arrayContaining(["Judges 19:22–28", "Judges 20:4–7"]));
  expect(passages("Joshua")).toEqual(expect.arrayContaining(["Joshua 6:20–25", "Joshua 7:16–21"]));
  expect(passages("1 Corinthians")).toEqual(expect.arrayContaining(["Exodus 16:13–18", "Exodus 17:1–7"]));
  expect(passages("James")).toEqual(
    expect.arrayContaining(["James 2:20–26", "Joshua 2:1–7", "Joshua 2:15–21", "Romans 4:1–5"]),
  );
  expect(passages("Romans")).toContain("James 2:14–26");
});
