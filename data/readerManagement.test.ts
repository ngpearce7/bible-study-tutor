// @vitest-environment jsdom
import { act, createElement as h, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { ReaderManagement } from "../components/BibleReaderNavigator";

vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
vi.mock("../components/EncryptionBadge", () => ({ EncryptionBadge: () => null }));

function managementProps(locked: boolean, noteOnly: boolean, save = vi.fn()): ComponentProps<typeof ReaderManagement> {
  const noop = () => {};
  return {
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
}

test("the desktop verse editor targets the selected note without exposing the library or locked drafts", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const save = vi.fn();
  const render = async (locked: boolean, noteOnly: boolean) => {
    const props = managementProps(locked, noteOnly, save);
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

test("reader plans show progress and open only actionable readings", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const active = vi.fn();
  const followed = vi.fn();
  const props = managementProps(true, false);
  props.darkMode = true;
  props.phoneLayout = true;
  props.activeBibleReadingPlan = { id: "christmas-witnesses", title: "Christmas", source: "built-in", days: Array(7) };
  props.activeBibleReadingPlanToday = { day: 6, reference: "John 1:1-13" };
  props.activeBibleReadingPlanCompletedCount = 5;
  props.onOpenActivePlanReading = active;
  props.onOpenFollowedPlanReading = followed;
  props.otherActiveBibleReadingPlans = [{
    id: "personal", title: "Personal", source: "custom", reference: "Psalm 23", label: "Day 1",
    complete: false, completedCount: 0, dayCount: 2, remainingCount: 2, progressPercent: 0,
    overdue: false, doneToday: false, doneTodayLabel: "", doneTodayReference: "", nextReadingLabel: ""
  }];
  try {
    await act(async () => root.render(h(ReaderManagement, props)));
    expect(host.querySelectorAll('[role="progressbar"]')).toHaveLength(2);
    expect(host.textContent).toContain("5/7");
    const actions = () => host.querySelectorAll<HTMLElement>('[aria-label^="Open "][aria-label*="reading"]');
    await act(async () => actions().forEach(button => button.click()));
    expect(active).toHaveBeenCalledOnce();
    expect(followed).toHaveBeenCalledWith("personal");
    await act(async () => root.render(h(ReaderManagement, {
      ...props, activeBibleReadingPlanDoneToday: true, activeBibleReadingPlanNextReadingLabel: "Day 6 tomorrow",
      otherActiveBibleReadingPlans: [{ ...props.otherActiveBibleReadingPlans![0], complete: true, completedCount: 2 }]
    })));
    expect(actions()).toHaveLength(0);
    expect(host.textContent).toContain("Day 6 tomorrow");
    expect(host.textContent).toContain("Plan complete");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
