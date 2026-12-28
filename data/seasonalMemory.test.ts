// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { memorySeasons } from "./seasonalMemory";
import { seasonalReadingPlans } from "./seasonalReadingPlans";
import { seasonalPlanIds, type Season } from "./seasons";
import { loadSeasonalMemory } from "./seasonalMemoryLoader";
import { fetchBibleApiPassage, fetchBsbPassage, parseBsbPassageReference } from "./biblePassage";
import { SeasonalMemory } from "../components/SeasonalMemory";

vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("./biblePassage", async importOriginal => ({
  ...await importOriginal<typeof import("./biblePassage")>(),
  fetchBibleApiPassage: vi.fn(async (chapter, id) => fixture(chapter, id)),
  fetchBsbPassage: vi.fn(async chapter => fixture(chapter, "BSB"))
}));

function fixture(ref: string, translation_id: string) {
  const { bookName, chapter } = parseBsbPassageReference(ref)!;
  const verses = Array.from({ length: 80 }, (_, i) => ({
    book_name: bookName, chapter, verse: i + 1, text: "Verse" + (i + 1)
  }));
  return { reference: ref, translation_id, translation_name: translation_id, translation_note: "", verses, text: "" };
}

test.each(Object.keys(memorySeasons) as Season[])("%s excerpts and surrounding texts fit their plan", async season => {
  const { readings } = memorySeasons[season];
  const plan = seasonalReadingPlans.find(item => item.id === seasonalPlanIds[season])!;
  expect(new Set(readings.map(x => x.reference)).size).toBe(4);
  for (const translation of ["bsb", "web", "kjv"] as const) {
    const loaded = await loadSeasonalMemory(season, translation, new AbortController().signal);
    for (const [i, item] of readings.entries()) {
      const part = parseBsbPassageReference(item.reference)!;
      const passage = parseBsbPassageReference(item.passage)!;
      expect(passage.bookName).toBe(part.bookName);
      expect(passage.chapter).toBe(part.chapter);
      expect(part.startVerse).toBeGreaterThanOrEqual(passage.startVerse!);
      expect(part.endVerse ?? part.startVerse).toBeLessThanOrEqual(passage.endVerse!);
      const day = plan.days.map(d => parseBsbPassageReference(d.reference)!).find(d =>
        d.bookName === part.bookName && d.chapter === part.chapter && d.startVerse! <= part.startVerse! && d.endVerse! >= (part.endVerse ?? part.startVerse)!);
      expect(day).toBeDefined();
      expect(loaded[i].text.split(" ")[0]).toBe("Verse" + part.startVerse);
      expect(loaded[i].text.split(" ").at(-1)).toBe("Verse" + (part.endVerse ?? part.startVerse));
    }
  }
});

test("a missing verse or wrong translation prevents an import", async () => {
  const missing = fixture("Luke 1", "bsb");
  missing.verses.splice(31, 1);
  vi.mocked(fetchBsbPassage).mockResolvedValueOnce(missing);
  await expect(loadSeasonalMemory("advent", "bsb", new AbortController().signal)).rejects.toThrow("Incomplete");
  vi.mocked(fetchBibleApiPassage).mockResolvedValueOnce(fixture("Luke 1", "web"));
  await expect(loadSeasonalMemory("advent", "kjv", new AbortController().signal)).rejects.toThrow("Translation");
});

test("Memory previews context and only submits excerpts after confirmation", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const onOpen = vi.fn();
  const onSave = vi.fn().mockResolvedValue("Christmas");
  const click = async (text: string) => {
    const button = Array.from(host.querySelectorAll<HTMLElement>('[role="button"]')).find(el => el.textContent?.includes(text));
    expect(button, text).toBeDefined();
    await act(async () => button!.click());
  };
  try {
    await act(async () => root.render(el(SeasonalMemory, { initial: "advent", dark: true, translation: "bsb", verses: [], collections: [], onSave, onOpen, onDismiss: vi.fn() })));
    expect(host.textContent).toContain("Luke 1:31");
    await click("Christmas");
    await click("Read Matthew 1");
    expect(host.textContent).toContain("How does Joseph respond");
    expect(onSave).not.toHaveBeenCalled();
    await click("Add all verses");
    expect(onSave).not.toHaveBeenCalled();
    expect(host.querySelector("input")?.value).toBe("Christmas");
    await click("Create and add");
    expect(onSave.mock.calls[0][0]).toBe("Christmas");
    expect(onSave.mock.calls[0][2][0]).toEqual({ reference: "Luke 2:10-11", text: "Verse10 Verse11" });
    expect(onOpen).toHaveBeenCalledWith("Christmas");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

test("a single passage can be saved to All Verses, an existing collection or a new one without leaving Explore", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const onOpen = vi.fn();
  const onSave = vi.fn(async (name: string) => name);
  const click = async (text: string) => {
    const button = Array.from(host.querySelectorAll<HTMLElement>('[role="button"]')).find(el => el.textContent === text);
    expect(button, text).toBeDefined();
    await act(async () => button!.click());
  };
  try {
    await act(async () => root.render(el(SeasonalMemory, { initial: "christmas", dark: false, translation: "bsb",
      verses: [], collections: [{ name: "Hope" }], onSave, onOpen, onDismiss: vi.fn() })));
    await click("Add verse");
    await click("Cancel");
    expect(onSave).not.toHaveBeenCalled();
    await click("Add verse");
    await click("Save verse");
    const excerpt = [{ reference: "Luke 2:10-11", text: "Verse10 Verse11" }];
    expect(onSave).toHaveBeenLastCalledWith("", "christmas", excerpt, "all");
    await click("Add verse");
    await click("Hope");
    await click("Save verse");
    expect(onSave).toHaveBeenLastCalledWith("Hope", "christmas", excerpt, "existing");
    await click("Add verse");
    await click("New collection");
    const input = host.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "  Good   news ");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await click("Create and add");
    expect(onSave).toHaveBeenLastCalledWith("Good news", "christmas", excerpt, "new");
    expect(onOpen).not.toHaveBeenCalled();
    expect(host.textContent).toContain("Saved to Good news.");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

test.each(["Christmas", memorySeasons.christmas.name])("reuse %s for the set and allow dismissing the panel", async name => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const onSave = vi.fn().mockResolvedValue(name);
  const onDismiss = vi.fn().mockRejectedValueOnce(Error("offline")).mockResolvedValue(undefined);
  const click = async (text: string) => {
    const button = Array.from(host.querySelectorAll<HTMLElement>('[role="button"]')).find(el => el.textContent === text);
    expect(button, text).toBeDefined();
    await act(async () => button!.click());
  };
  try {
    await act(async () => root.render(el(SeasonalMemory, { initial: "christmas", dark: false, translation: "bsb",
      verses: [], collections: [{ name }], onSave, onOpen: vi.fn(), onDismiss })));
    await click("Add all verses");
    expect(host.textContent).toContain("✓ " + name);
    expect(onSave).not.toHaveBeenCalled();
    await click("Add to collection");
    expect(onSave).toHaveBeenCalledWith(name, "christmas", expect.any(Array), undefined, true);
    expect(onSave.mock.calls[0][2]).toHaveLength(4);
    await click("Dismiss");
    expect(host.textContent).toContain("Couldn’t hide");
    await click("Dismiss");
    expect(onDismiss).toHaveBeenCalledTimes(2);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
