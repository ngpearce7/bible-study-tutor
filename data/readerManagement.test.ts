// @vitest-environment jsdom
import { act, createElement as h, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { ReaderManagement } from "../components/BibleReaderNavigator";

vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
vi.mock("../components/EncryptionBadge", () => ({ EncryptionBadge: () => null }));

test("the desktop verse editor targets the selected note without exposing the library or locked drafts", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const save = vi.fn();
  const render = async (locked: boolean, noteOnly: boolean) => {
    const noop = () => {};
    const props: ComponentProps<typeof ReaderManagement> = {
      darkMode: false, phoneLayout: false, historyCollapsed: false,
      bookmarksExpanded: false, bookmarkNotesOnly: false, bookmarkSearch: "",
      visibleBookmarks: [], filteredBookmarksCount: 0, readerBook: "John", readerChapter: 1,
      activeBibleReadingPlanComplete: false,
      onOpenPlansTab: noop, onOpenActivePlanReading: noop, onOpenFollowedPlanReading: noop,
      onToggleHistoryCollapsed: noop, onClearHistory: noop, onOpenHistoryItem: noop,
      onToggleBookmarksCollapsed: noop, onBookmarkSearchChange: noop, onToggleBookmarkNotesOnly: noop,
      onOpenBookmark: noop, onOpenBookmarkNote: noop, onRemoveBookmark: noop,
      onBookmarkNoteDraftChange: noop, onDeleteBookmarkNote: noop, onCancelBookmarkNote: noop,
      onToggleBookmarksExpanded: noop, onSelectChapter: noop, onClearReadBook: noop, onClearReadingProgress: noop,
      locked, noteOnly, styles: {}, history: [], readChapters: {}, readChapterCount: 0,
      bookmarks: [{ id: "first", reference: "John 1:1" }, { id: "second", reference: "John 1:2" }],
      activeBookmarkNoteId: "second", bookmarkNoteDraft: "Sample draft", onSaveBookmarkNote: save,
      bookmarksCollapsed: true, activeBibleReadingPlanCompletedCount: 0
    };
    await act(async () => root.render(h(ReaderManagement, props)));
  };
  try {
    await render(false, true);
    expect(host.querySelector("textarea")?.value).toBe("Sample draft");
    expect(host.textContent).toContain("John 1:2");
    expect(host.textContent).not.toContain("Browse plans");
    const buttons = Array.from(host.querySelectorAll<HTMLElement>("button,[role=button]"));
    await act(async () => buttons.find(b => b.textContent === "Save note")!.click());
    expect(save).toHaveBeenCalledWith("second");
    await render(true, true);
    expect(host.innerHTML).toBe("");
    await render(false, false);
    expect(host.textContent).toContain("Browse plans");
    expect(host.textContent).not.toContain("Bible reader");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
