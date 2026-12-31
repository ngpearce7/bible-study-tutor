// @vitest-environment jsdom
import { act, createElement as h, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { ReaderActivity } from "../components/ReaderActivity";
import { theme } from "../components/theme";
import type { Reading } from "../components/ReaderPanels";
import type { Id } from "../convex/_generated/dataModel";

vi.mock("react-native", () => vi.importActual("react-native-web"));
const { save, page } = vi.hoisted(() => ({ save: vi.fn(), page: vi.fn() }));
vi.mock("convex/react", () => ({ useMutation: () => save, usePaginatedQuery: page }));

test("activity opens references, respects locked notes and requires confirmation to remove a highlight", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const open = vi.fn();
  const removeBookmark = vi.fn();
  const profile = { profileId: "reader" as Id<"profiles"> };
  const location = { book: "John", chapter: 1, verse: 14 };
  page.mockReturnValue({ results: [{ ...location, color: "blue" }], status: "Exhausted" });
  const render = (locked: boolean) =>
    act(async () => {
      root.render(
        h(ReaderActivity, {
          profile,
          locked,
          open,
          count: 3,
          removeBookmark,
          Boundary: ({ children }) => h(Fragment, null, children),
          reading: { palette: theme.light } as Reading,
          history: [{ reference: "James 1" }],
          bookmarks: [
            { book: "Mark", chapter: 2, reference: "Mark 2", id: "one", createdAt: "", note: "private text" },
          ],
          button: (text, fn) => h("button", { onClick: fn }, text),
          segments: (items, _, select) =>
            items.map((text, i) => h("button", { key: text, onClick: () => select(i) }, text)),
        }),
      );
    });
  async function click(label: string) {
    const el = Array.from(host.querySelectorAll<HTMLElement>("button,[role=button]")).find(
      (b) => b.getAttribute("aria-label") === label || b.textContent === label,
    );
    expect(el, label).toBeDefined();
    await act(async () => el!.click());
  }
  try {
    await render(true);
    await click("Blue");
    expect(page.mock.lastCall?.[1]).toEqual({ ...profile, color: "blue" });
    await click("Read John 1:14");
    expect(open).toHaveBeenCalledWith("John 1:14");
    await click("Edit highlight for John 1:14");
    await click("Remove");
    await click("Cancel");
    expect(save).not.toHaveBeenCalled();
    await click("Edit highlight for John 1:14");
    await click("Remove");
    await click("Remove highlight from John 1:14?");
    expect(save).toHaveBeenCalledWith({ ...profile, book: "John", chapter: 1, verses: [14], color: null });
    await click("Edit highlight for John 1:14");
    await click("Highlight selected verses gold");
    expect(save).toHaveBeenLastCalledWith({
      ...profile,
      book: "John",
      chapter: 1,
      verses: [14],
      color: "gold",
    });
    await click("Saved");
    expect(host.textContent).not.toContain("private text");
    await click("Remove bookmark for Mark 2");
    expect(removeBookmark).toHaveBeenCalledWith("one");
    await click("Mark 2");
    expect(open).toHaveBeenLastCalledWith("Mark 2");
    await render(false);
    expect(host.textContent).toContain("private text");
    await click("Recent");
    await click("James 1");
    expect(open).toHaveBeenLastCalledWith("James 1");
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
