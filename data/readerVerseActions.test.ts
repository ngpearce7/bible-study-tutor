// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { ReaderVerseActions, type ReaderSelectionActions } from "../components/ReaderVerseActions";

vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));

test("mobile tools share one selection, retain saved states and close on a new range", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const actions: ReaderSelectionActions = {
    reference: "Psalm 23:1–3", verses: [1, 2, 3],
    noted: true, bookmarked: true, memorised: true,
    study: vi.fn(), note: vi.fn(), highlight: vi.fn(), clear: vi.fn(), undo: vi.fn(),
    context: vi.fn(), compare: vi.fn(), bookmark: vi.fn(), memory: vi.fn(), print: vi.fn(),
  };
  const render = async (mobile = true) => {
    await act(async () => root.render(createElement(ReaderVerseActions, { actions, mobile, dark: true })));
  };
  const button = (label: string) => host.querySelector<HTMLElement>(`[aria-label="${label}"]`);
  const click = async (label: string) => {
    expect(button(label), label).toBeTruthy();
    await act(async () => button(label)!.click());
  };
  try {
    await render();
    expect(button("Remove bookmark for Psalm 23:1–3")?.getAttribute("aria-pressed")).toBe("true");
    await click("Remove bookmark for Psalm 23:1–3");
    expect(actions.bookmark).toHaveBeenCalledOnce();
    actions.bookmarked = false;
    await render();
    expect(button("Bookmark Psalm 23:1–3")?.getAttribute("aria-pressed")).toBe("false");
    expect(button("More verse actions")?.getAttribute("aria-expanded")).toBe("false");
    await click("More verse actions");
    expect(button("Show fewer verse actions")?.getAttribute("aria-expanded")).toBe("true");
    for (const [label, handler] of [
      ["Passage context and cross-references", actions.context], ["Compare selected verses", actions.compare],
      ["In Memory", actions.memory], ["Print", actions.print],
      ["Study", actions.study], ["Edit note", actions.note], ["Undo last selection change", actions.undo],
    ] as const) {
      await click(label);
      expect(handler).toHaveBeenCalledTimes(1);
    }
    await click("Highlight");
    expect(button("Print")).toBeNull();
    await click("Highlight selected verses gold");
    expect(actions.highlight).toHaveBeenCalledWith("gold");
    await click("Highlight");
    await click("More verse actions");
    expect(button("Highlight selected verses gold")).toBeNull();
    actions.verses = [1, 3];
    await render();
    expect(button("Print")).toBeNull();
    expect(host.textContent).toContain("including skipped verses");
    await click("Cancel Bible verse selection");
    expect(actions.clear).toHaveBeenCalledOnce();
    actions.highlight = undefined;
    await render(false);
    expect(button("More verse actions")).toBeNull();
    expect(button("Highlight")).toBeNull();
    expect(button("Compare selected verses")).toBeTruthy();
    expect(button("Print")).toBeTruthy();
    await click("Bookmark Psalm 23:1–3");
    expect(actions.bookmark).toHaveBeenCalledTimes(2);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
