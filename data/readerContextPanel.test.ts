// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { ReaderContext } from "../components/ReaderContext";
import { theme } from "../components/theme";
import type { Reading } from "../components/ReaderPanels";

vi.mock("react-native", () => vi.importActual("react-native-web"));

test("explores only selected anchors, retries a failed preview and returns to the source", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const selection = [1, 3];
  const verses = Array.from({ length: 17 }, (_, i) => ({
    book_name: "John",
    chapter: 10,
    verse: i + 1,
    text: "Related " + (i + 1) + ".",
  }));
  let failed = false;
  const request = vi.fn(async (url: string) => {
    if (url.startsWith("/cross-references")) return Response.json({ references: {} });
    if (!failed) {
      failed = true;
      return new Response(null, { status: 503 });
    }
    return Response.json({ verses });
  });
  vi.stubGlobal("fetch", request);
  const click = async (label: string) => {
    const btn = Array.from(host.querySelectorAll<HTMLElement>("button,[role=button]")).find(
      (b) => (b.getAttribute("aria-label") || b.textContent) === label,
    );
    expect(btn, label).toBeDefined();
    await act(async () => {
      btn!.click();
    });
  };
  try {
    await act(async () => {
      root.render(
        createElement(ReaderContext, {
          book: "Psalms",
          chapter: 23,
          translation: "web",
          limited: false,
          selection,
          verses: selection.map((verse) => ({
            verse,
            book_name: "Psalms",
            chapter: 23,
            text: "Source " + verse,
          })),
          reading: {
            palette: theme.light,
            blue: theme.brand.navy,
            accent: theme.light.bronzeText,
            text: {},
          } as Reading,
        }),
      );
    });
    const anchors = () => Array.from(host.querySelectorAll("a"));
    expect(anchors()).toHaveLength(0);
    await click("Original language");
    expect(anchors().map(a => a.href)).toEqual([
      "https://biblehub.com/interlinear/psalms/23-1.htm",
      "https://biblehub.com/lexicon/psalms/23-1.htm",
    ]);
    for (const a of anchors()) {
      expect(a.target).toBe("_blank");
      expect(a.rel).toContain("noreferrer");
      expect(a.rel).toContain("noopener");
    }
    await click("Choose verse");
    expect(host.querySelectorAll("button,[role=button]").length).toBe(3);
    await click("3");
    expect(host.textContent).toContain("Psalm 23:3");
    expect(anchors()).toHaveLength(0);
    await click("John 10:11-15");
    await click("Couldn’t load passage. Retry");
    expect(request.mock.calls.at(-1)?.[0]).toContain("John%2010?translation=web");
    expect(host.textContent).toContain("Related 15.");
    expect(host.textContent).not.toContain("Related 10.");
    await click("Read surrounding verses");
    expect(host.textContent).toContain("Related 10.");
    expect(host.textContent).toContain("Related 17.");
    expect(host.textContent).not.toContain("Related 8.");
    await click("Original language");
    expect(host.textContent).toContain("John 10:11 · Greek");
    await click("Verse 14");
    expect(anchors()[0].href).toBe("https://biblehub.com/interlinear/john/10-14.htm");
    expect(request.mock.calls.some(([url]) => url.includes("biblehub.com"))).toBe(false);
    await click("‹ Psalm 23:3");
    await click("Original language");
    expect(anchors()[1].href).toBe("https://biblehub.com/lexicon/psalms/23-3.htm");
    expect(host.textContent).toContain("Source 3");
    expect(selection).toEqual([1, 3]);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
