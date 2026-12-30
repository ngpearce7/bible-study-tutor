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
  expect(new Set(Object.values(guides).map((g) => g.question)).size).toBe(66);
  for (const [book, g] of Object.entries(guides)) {
    expect(g.outline.length).toBeGreaterThanOrEqual(3);
    expect(g.question).toContain("?");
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
          openLibrary: navigate,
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
    expect(document.body.textContent).toContain(guides.Ephesians.question);
    expect(request).toHaveBeenCalledTimes(1);
    await click("Read Ephesians 2:1-10 · KJV");
    expect(request.mock.calls[1][0]).toContain("Ephesians%202%3A1-10?translation=kjv");
    expect(document.body.textContent).toContain("Verse 10");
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
