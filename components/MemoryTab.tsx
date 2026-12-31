// @ts-nocheck
import { EncryptionBadge } from "@/components/EncryptionBadge";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { COMMON_MEMORY_REVIEW_OPTIONS, MORE_MEMORY_REVIEW_OPTIONS, buildMemoryBrowseSections, buildMemoryCollectionCards, formatMemoryHistoryDate, getMemoryVerseCollections, isMemoryVerseDue, memoryHistoryEventIcon, memoryHistoryEventLabel, memoryPracticeLabel, memoryReviewDateLabel, memoryVerseProgressDetail, memoryVerseProgressMessage, memoryPracticeProgress, reviewPresetForStoredRhythm } from "@/data/memory";
import { AppButton, Card, colors } from "@/components/ui";
import { StableMemoryInput } from "./StableMemoryInput";
import MemoryDialog from "./MemoryDialog";
import { MemoryBlank } from "@/components/MemoryBlank";
import { theme } from "./theme";
import { SeasonalMemory } from "./SeasonalMemory";
import { CollectionVerseSummary, MemoryCollectionTools } from "./MemoryCollectionTools";
import { collectionProgress, orderCollection, type CollectionOrder } from "@/data/memoryCollectionView";
import { MemoryHistoryPanel } from "@/components/MemoryHistoryPanel";

// Keep the dialogs in the same lazy bundle as the Memory tab.
export { default as MemoryDialog, MemoryVerseActionDialog } from "./MemoryDialog";

export function MemoryTab(props: any) {
  const previousPractice = useRef("");
  const practiceTitle = useRef<Text>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const previous = previousPractice.current;
    const id = props.activeMemoryVerseId;
    previousPractice.current = id;
    if (!id && !previous) return;
    const frame = requestAnimationFrame(() => {
      if (id) {
        // Steps 2 and 3 already focus the first blank.
        if (props.memoryPracticeLevel === 1) practiceTitle.current?.focus();
        return;
      }
      const card = document.getElementById("memory-card-" + previous);
      const target = card?.querySelector('[aria-label^="Practice "], [aria-label="Practice"], [aria-label="Review now"]') ??
        card?.querySelector('[role="button"]') ?? document.getElementById("memory-navigation");
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [props.activeMemoryVerseId, props.memoryPracticeLevel]);

  const PracticeGrid = Platform.OS === "web" && props.phoneLayout ? StableMemoryInput : View;
  const [collectionMenuName, setCollectionMenuName] = useState("");
  const [renameCollectionFrom, setRenameCollectionFrom] = useState("");
  const [renameCollectionDraft, setRenameCollectionDraft] = useState("");
  const [renameCollectionError, setRenameCollectionError] = useState("");
  const [renamingCollection, setRenamingCollection] = useState(false);
  const [deleteCollectionName, setDeleteCollectionName] = useState("");
  const [deleteCollectionMode, setDeleteCollectionMode] = useState<"keep-verses" | "delete-exclusive-verses">("keep-verses");
  const [deletingCollection, setDeletingCollection] = useState(false);
  const [deleteCollectionError, setDeleteCollectionError] = useState("");
  const [pendingSharedReview, setPendingSharedReview] = useState<{ verses: any[]; preset: string; bulk: boolean } | null>(null);
  const [rememberSharedReviewWarning, setRememberSharedReviewWarning] = useState(false);
  const sharedReviewWarningSkippedForProfile = useRef("");
  const [reorderMode, setReorderMode] = useState(false);
  const reorderModeRef = useRef(false);
  const [draftCollectionOrder, setDraftCollectionOrder] = useState<string[]>([]);
  const [dragOverCollection, setDragOverCollection] = useState("");
  const [dragPreview, setDragPreview] = useState<{ name: string; x: number; y: number; width: number; height: number; offsetX: number; offsetY: number } | null>(null);
  const pointerDrag = useRef({ name: "", x: 0, y: 0, moved: false });
  const webDragPointerId = useRef<number | null>(null);
  const webDragCleanup = useRef<(() => void) | null>(null);
  const webDragUpdate = useRef<(source: string, x: number, y: number) => void>(() => {});
  const webDragFinish = useRef<() => void>(() => {});
  const dragTarget = useRef("");
  const lastDragTarget = useRef("");
  const collectionRefs = useRef<Record<string, any>>({});
  const collectionBounds = useRef<Record<string, { x: number; y: number; width: number; height: number }>>({});
  const CollectionWrapper = Platform.OS === "web" ? "div" : View;
  const CollectionGrid = Platform.OS === "web" ? "div" : View;
  const {
    activeMemoryCollectionDueCount,
    activeProfileId,
    activeMemoryCollectionName,
    activeMemoryMeditationVerseId,
    activeMemoryReviewQueueCount,
    activeMemoryReviewQueueIndex,
    activeMemoryVerseId,
    addMemoryPanelOpen,
    addMemoryVerseCollection,
    bulkReviewOptionsExpanded,
    clearMemoryBrowseFilters,
    closeMemoryMeditation,
    collectionMemoryVerseId,
    communitySubView,
    compactLayout,
    continueMemoryPractice,
    currentBrowseMemoryVerses,
    deleteMemoryCollection,
    currentBrowseReviewPreset,
    requestMemoryVerseAction,
    restoreArchivedMemoryVerse,
    dueMemoryCount,
    dueMemoryReviewSort,
    expandedMemoryFilterBook,
    expandedMemoryVerseIds,
    expandedReviewOptionsVerseId,
    firstName,
    focusMemoryBlankAfter,
    friendlyName,
    historyMemoryVerseId,
    memoryFinishRef,
    memoryBlankInputRefs,
    memoryBlankTokens,
    memoryBookCounts,
    memoryBookFilter,
    memoryBookSections,
    memoryBrowseFilterSummary,
    memoryBrowseFiltersOpen,
    memoryBrowseSections,
    memoryBrowseStatusFilter,
    memoryChapterFilter,
    memoryChaptersByBook,
    memoryCollectionDraft,
    memoryCollectionFilter,
    memoryCollectionsHome,
    memoryCollectionOptions,
    memoryCollectionNames,
    memoryCollectionOrder,
    memoryCollectionPickerOpen,
    memoryDarkMode,
    memoryFilterMobileMenu,
    memoryHintLevels,
    memoryHintsVisible,
    memoryHistoryEncouragement,
    memoryHistoryExpanded,
    memoryHistoryItems,
    memoryHistorySummary,
    memoryMeditationCarry,
    memoryMeditationPhrase,
    memoryMeditationPrayer,
    memoryMeditationReflection,
    memoryMeditationStep,
    memoryMilestoneGoalIds,
    memoryMilestonePickerOpen,
    memoryMilestoneStatus,
    memoryMilestones,
    memoryMoreVerseId,
    correctBlanks,
    memoryPracticeAllCorrect,
    memoryPracticeAnswers,
    memorySaving,
    memoryPracticeLevel,
    memoryPracticeResult,
    memoryPracticeText,
    memoryPracticeTokens,
    memorySearch,
    memoryStatus,
    memoryToolbarMoreOpen,
    memoryVerses,
    memoryView,
    memoryWeeklyScripture,
    memoryWeeklySummary,
    moveMemoryPracticeStep,
    neglectedMemoryVerses,
    openMemoryCollectionBuilder,
    openMemoryPrintOptions,
    phoneLayout,
    phoneMemoryFocusMode,
    removeMemoryVerseCollection,
    renameMemoryCollection,
    repeatMemoryPracticeStep,
    reviewScheduleVerseId,
    ResumeButton,
    reviewedMemoryReviewSort,
    reviewedTodayCount,
    saveMemoryMeditation,
    saveMemoryVerseCollections,
    saveMemoryCollectionOrder,
    scheduleFilteredMemoryReview,
    scheduleMemoryVerseReview,
    sharedReviewWarningDismissed,
    saveSharedReviewWarningDismissed,
    resetSharedReviewWarningDismissed,
    selectMemoryFilterBook,
    selectMemoryFilterChapter,
    setActiveMemoryVerseId,
    setAddMemoryPanelOpen,
    setBulkReviewOptionsExpanded,
    setCollectionMemoryVerseId,
    setDueMemoryReviewSort,
    setExpandedMemoryVerseIds,
    setExpandedReviewOptionsVerseId,
    setHistoryMemoryVerseId,
    setMemoryBrowseFiltersOpen,
    setMemoryBrowseStatusFilter,
    setMemoryCollectionDraft,
    setMemoryCollectionFilter,
    setMemoryCollectionsHome,
    setMemoryCollectionPickerOpen,
    setMemoryFilterMobileMenu,
    setMemoryHintsVisible,
    setMemoryHistoryExpanded,
    setMemoryMeditationCarry,
    setMemoryMeditationPhrase,
    setMemoryMeditationPrayer,
    setMemoryMeditationReflection,
    setMemoryMeditationStep,
    setMemoryMilestonePickerOpen,
    setMemoryMoreVerseId,
    setMemorySearch,
    setMemoryToolbarMoreOpen,
    setMemoryView,
    setReviewScheduleVerseId,
    setReviewedMemoryReviewSort,
    setTab,
    shortBibleTranslationName,
    showMoreMemoryHint,
    startDueMemoryReviewQueue,
    startMemoryMeditation,
    startMemoryPractice,
    stopMemoryReviewQueue,
    styles,
    toggleMemoryMilestoneGoal,
    updateMemoryPracticeAnswer,
    visibleMemoryHistoryItems,
    visibleMemorySections
  } = props;

  const savedMemoryVerses = (memoryVerses || []).filter((verse: any) => !verse.archivedAt);
  const activeCollectionName = memoryCollectionFilter === "all" ? "All Verses" : memoryCollectionFilter;
  const collectionDueCount = activeMemoryCollectionDueCount;
  const progress = useMemo(() => collectionProgress(memoryVerses || [], memoryCollectionFilter),
    [memoryVerses, memoryCollectionFilter]);
  const collectionSavedCount = progress.total;
  const collectionCards = buildMemoryCollectionCards(memoryVerses || [], reorderMode ? draftCollectionOrder : memoryCollectionOrder, memoryCollectionNames);
  const customCollectionNames = collectionCards.filter((collection) => collection.key.startsWith("custom:")).map((collection) => collection.name);

  useEffect(() => () => webDragCleanup.current?.(), []);

  function requestReviewScheduleChange(verses: any[], preset: string, bulk = false) {
    const shared = verses.filter((verse: any) => getMemoryVerseCollections(verse).length > 1);
    if (shared.length && !sharedReviewWarningDismissed && sharedReviewWarningSkippedForProfile.current !== String(activeProfileId)) {
      setRememberSharedReviewWarning(false);
      setPendingSharedReview({ verses, preset, bulk });
      return;
    }
    if (bulk) scheduleFilteredMemoryReview(preset);
    else scheduleMemoryVerseReview(verses[0], preset);
  }

  function confirmSharedReviewChange() {
    if (!pendingSharedReview) return;
    if (rememberSharedReviewWarning) {
      sharedReviewWarningSkippedForProfile.current = String(activeProfileId);
      saveSharedReviewWarningDismissed();
    }
    if (pendingSharedReview.bulk) scheduleFilteredMemoryReview(pendingSharedReview.preset);
    else scheduleMemoryVerseReview(pendingSharedReview.verses[0], pendingSharedReview.preset);
    setPendingSharedReview(null);
  }

  function chooseMemoryCollection(name: string) {
    clearMemoryBrowseFilters(name);
  }

  function moveCollection(source: string, target: string) {
    if (!source || !target || source === target) return;
    const next = [...customCollectionNames];
    const from = next.indexOf(source);
    const to = next.indexOf(target);
    if (from < 0 || to < 0) return;
    next.splice(from, 1);
    next.splice(to, 0, source);
    setDraftCollectionOrder(next);
  }

  function startCollectionReorder() {
    if (customCollectionNames.length < 2 || reorderModeRef.current) return;
    setDraftCollectionOrder(customCollectionNames);
    reorderModeRef.current = true;
    setReorderMode(true);
  }

  function finishCollectionReorder() {
    if (!reorderModeRef.current) return;
    if (draftCollectionOrder.join("\u0000") !== buildMemoryCollectionCards(memoryVerses || [], memoryCollectionOrder, memoryCollectionNames)
      .filter((collection) => collection.key.startsWith("custom:"))
      .map((collection) => collection.name).join("\u0000")) {
      saveMemoryCollectionOrder(draftCollectionOrder);
    }
    reorderModeRef.current = false;
    setReorderMode(false);
    finishCollectionDrag();
  }

  function collectionAtPointer(x: number, y: number) {
    if (typeof document === "undefined") return "";
    return document.elementFromPoint(x, y)?.closest("[data-memory-collection]")?.getAttribute("data-memory-collection") || "";
  }

  function finishCollectionDrag() {
    webDragCleanup.current?.();
    webDragCleanup.current = null;
    webDragPointerId.current = null;
    pointerDrag.current = { name: "", x: 0, y: 0, moved: false };
    dragTarget.current = "";
    lastDragTarget.current = "";
    setDragOverCollection("");
    setDragPreview(null);
  }

  function previewCollectionMove(source: string, target: string) {
    setDragOverCollection(target && target !== source ? target : "");
    if (!target) {
      lastDragTarget.current = "";
      return;
    }
    if (target === source) return;
    if (lastDragTarget.current === target) return;
    lastDragTarget.current = target;
    moveCollection(source, target);
  }

  webDragUpdate.current = (source: string, x: number, y: number) => {
    if (pointerDrag.current.name !== source) return;
    if (Math.hypot(x - pointerDrag.current.x, y - pointerDrag.current.y) > 8) pointerDrag.current.moved = true;
    if (!pointerDrag.current.moved) return;
    setDragPreview((current) => current ? { ...current, x: x - current.offsetX, y: y - current.offsetY } : null);
    previewCollectionMove(source, collectionAtPointer(x, y));
  };
  webDragFinish.current = finishCollectionDrag;

  function startWebCollectionDrag(event: any, name: string) {
    if (event.isPrimary === false || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    event.stopPropagation();
    finishCollectionDrag();
    const pointerId = event.pointerId;
    const rect = event.currentTarget.closest("[data-memory-collection]")?.getBoundingClientRect();
    if (!rect) return;
    webDragPointerId.current = pointerId;
    pointerDrag.current = { name, x: event.clientX, y: event.clientY, moved: false };
    setDragPreview({ name, x: rect.left, y: rect.top, width: rect.width, height: rect.height, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top });

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== webDragPointerId.current) return;
      moveEvent.preventDefault();
      webDragUpdate.current(name, moveEvent.clientX, moveEvent.clientY);
    };
    const onEnd = (endEvent: PointerEvent) => {
      if (endEvent.pointerId !== webDragPointerId.current) return;
      webDragUpdate.current(name, endEvent.clientX, endEvent.clientY);
      webDragFinish.current();
    };
    const onCancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId === webDragPointerId.current) webDragFinish.current();
    };
    const onBlur = () => webDragFinish.current();
    const onVisibilityChange = () => { if (document.hidden) webDragFinish.current(); };
    window.addEventListener("pointermove", onMove, { capture: true, passive: false });
    window.addEventListener("pointerup", onEnd, true);
    window.addEventListener("pointercancel", onCancel, true);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);
    webDragCleanup.current = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onEnd, true);
      window.removeEventListener("pointercancel", onCancel, true);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }

  function measureNativeCollections() {
    collectionBounds.current = {};
    customCollectionNames.forEach((name) => collectionRefs.current[name]?.measureInWindow?.((x: number, y: number, width: number, height: number) => {
      collectionBounds.current[name] = { x, y, width, height };
    }));
  }

  function nativeCollectionAtPointer(x: number, y: number) {
    return customCollectionNames.find((name) => {
      const bounds = collectionBounds.current[name];
      return bounds && x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height;
    }) || "";
  }

  async function confirmCollectionRename() {
    const name = renameCollectionDraft.trim().replace(/\s+/g, " ");
    if (!name || name.length > 40) {
      setRenameCollectionError("Enter a name of up to 40 characters.");
      return;
    }
    if (["all verses", "due for review"].includes(name.toLowerCase())) {
      setRenameCollectionError("That name is reserved. Choose another name.");
      return;
    }
    if (memoryCollectionOptions.some((collection: any) => collection.name !== renameCollectionFrom && collection.name.toLowerCase() === name.toLowerCase())) {
      setRenameCollectionError("A collection with that name already exists.");
      return;
    }
    if (name === renameCollectionFrom) {
      setRenameCollectionFrom("");
      return;
    }
    setRenamingCollection(true);
    setRenameCollectionError("");
    try {
      await renameMemoryCollection(renameCollectionFrom, name);
      setRenameCollectionFrom("");
    } catch (error: any) {
      setRenameCollectionError(String(error?.message || "Could not rename this collection. Please try again."));
    } finally {
      setRenamingCollection(false);
    }
  }

  const collectionVersesToDelete = deleteCollectionName
    ? (memoryVerses || []).filter((verse: any) => getMemoryVerseCollections(verse).includes(deleteCollectionName))
    : [];
  const exclusiveCollectionVerses = collectionVersesToDelete.filter((verse: any) =>
    getMemoryVerseCollections(verse).filter((name: string) => name !== deleteCollectionName).length === 0
  );

  function closeCollectionDialog() {
    if (renamingCollection || deletingCollection) return;
    setCollectionMenuName("");
    setRenameCollectionFrom("");
    setDeleteCollectionName("");
  }

  async function confirmCollectionDelete() {
    if (deleteCollectionMode === "delete-exclusive-verses" && exclusiveCollectionVerses.some((verse: any) => verse.hasPrivateNote)) {
      setDeleteCollectionName("");
      props.onUnlockNotes();
      return;
    }
    if (!deleteCollectionName || deletingCollection) return;
    setDeletingCollection(true);
    setDeleteCollectionError("");
    try {
      await deleteMemoryCollection(deleteCollectionName, exclusiveCollectionVerses.length ? deleteCollectionMode : "keep-verses", collectionVersesToDelete.map((verse: any) => verse._id), exclusiveCollectionVerses.map((verse: any) => verse._id));
      setDeleteCollectionName("");
    } catch (error: any) {
      setDeleteCollectionError(String(error?.message || "Could not delete this collection. Please try again."));
    } finally {
      setDeletingCollection(false);
    }
  }


  const palette = memoryDarkMode ? theme.dark : theme.light;
  const accent = memoryDarkMode ? theme.dark.bronze : theme.brand.navy;
  const bronze = memoryDarkMode ? theme.dark.bronze : theme.light.bronzeText;
  const onCollections = memoryView === "browse" && memoryCollectionsHome;
  const inCollection = memoryView === "browse" && !memoryCollectionsHome && !phoneMemoryFocusMode;
  const filtersActive = memoryBookFilter !== "all" || memoryChapterFilter !== "all" || memoryBrowseStatusFilter !== "all";
  function resetCollectionFilters() {
    clearMemoryBrowseFilters(memoryCollectionFilter);
  }
  function clearSearchAndFilters() {
    setMemorySearch("");
    resetCollectionFilters();
  }
  const [collectionOrder, setCollectionOrder] = useState<CollectionOrder>("Review date");
  useEffect(() => { setCollectionOrder("Review date"); }, [memoryCollectionFilter, memoryCollectionsHome, activeProfileId]);
  const statusCounts = useMemo(() => {
    if (!inCollection) return { total: 0, due: 0 };
    if (!memorySearch.trim() && memoryBookFilter === "all" && memoryChapterFilter === "all") {
      return { total: collectionSavedCount, due: collectionDueCount };
    }
    // Count against the search and chapter filters before applying a status chip.
    const matching = buildMemoryBrowseSections((memoryVerses || []).filter(verse => !verse.archivedAt),
      memorySearch.trim().toLowerCase(), memoryBookFilter, memoryChapterFilter, "all", memoryCollectionFilter)
      .flatMap(section => section.verses);
    return { total: matching.length, due: matching.filter(isMemoryVerseDue).length };
  }, [inCollection, collectionSavedCount, collectionDueCount, memoryVerses, memorySearch, memoryBookFilter, memoryChapterFilter, memoryCollectionFilter]);
  const displaySections = inCollection && visibleMemorySections.length ? [{
    title: "Collection", verses: orderCollection(visibleMemorySections.flatMap(section => section.verses), collectionOrder)
  }] : visibleMemorySections;
  const reviewingSet = activeMemoryReviewQueueCount > 0 && activeMemoryReviewQueueIndex >= 0;
  const mobilePractice = phoneLayout && phoneMemoryFocusMode;
  const [answersChecked, setAnswersChecked] = useState(false);
  useEffect(() => setAnswersChecked(false), [activeMemoryVerseId, memoryPracticeLevel]);
  const reviewProgress = reviewingSet && (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Verses reviewed in this set"
      aria-valuemin={0} aria-valuemax={activeMemoryReviewQueueCount} aria-valuenow={activeMemoryReviewQueueIndex}
      accessibilityValue={{ min: 0, max: activeMemoryReviewQueueCount, now: activeMemoryReviewQueueIndex }}
      style={{ backgroundColor: palette.line, height: 5, borderRadius: 4, overflow: "hidden" }}>
      <View style={{ height: 5, backgroundColor: accent, width: (100 * activeMemoryReviewQueueIndex / activeMemoryReviewQueueCount) + "%" }} />
    </View>
  );
  const saveFailed = memoryPracticeResult === "save-error";
  const toggleHints = () => setMemoryHintsVisible(visible => !visible);

  // Inputs submit themselves. Leave Enter on buttons, links and dialogs alone.
  useEffect(() => {
    if (Platform.OS !== "web" || !activeMemoryVerseId || !memoryPracticeAllCorrect || memorySaving) return;
    function advance(event: KeyboardEvent) {
      if (event.target !== document.body || event.defaultPrevented || event.key !== "Enter" ||
          event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      continueMemoryPractice();
    }
    window.addEventListener("keydown", advance);
    return () => window.removeEventListener("keydown", advance);
  }, [activeMemoryVerseId, memoryPracticeAllCorrect, memorySaving, continueMemoryPractice]);

  const hasLibrary = !!memoryVerses?.length || memoryCollectionOptions.length > 0;
  const caughtUp = savedMemoryVerses.length > 0 && !dueMemoryCount;
  const draggedCollection = dragPreview && collectionCards.find(item => item.name === dragPreview.name);
  const folderStyle = [
    styles.memoryCollectionFolder,
    { backgroundColor: palette.surface, borderColor: palette.line },
    phoneLayout && styles.phoneMemoryCollectionFolder
  ];

  function collectionContents(collection: typeof collectionCards[number]) {
    const all = collection.key === "all";
    return (
      <>
        <View style={[styles.memoryCollectionIcon, { backgroundColor: all ? (memoryDarkMode ? theme.dark.raised : theme.light.soft) : (memoryDarkMode ? theme.dark.selected : "#faf3ea") }]}>
          <Ionicons name={all ? "albums-outline" : "folder-outline"} size={20} color={all ? accent : bronze} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ color: palette.ink, fontWeight: "700", fontSize: 15 }}>{collection.name}</Text>
          <Text style={{ color: palette.muted, fontSize: 13 }}>{collection.count} verse{collection.count === 1 ? "" : "s"}</Text>
        </View>
        {collection.dueCount > 0 && (all || !reorderMode) && (
          <Text style={[styles.memoryDueBadge, { color: bronze, backgroundColor: memoryDarkMode ? theme.dark.selected : "#faf3ea" }]}>
            {collection.dueCount} due
          </Text>
        )}
        {all && <Ionicons name="chevron-forward" size={18} color={palette.muted} />}
      </>
    );
  }

  return (
    <View style={[styles.layout, styles.memoryLayout, compactLayout && styles.stackedLayout, communitySubView === "history" && styles.focusLayout, memoryDarkMode && styles.accountDarkLayout]}>
      <Card style={[styles.mainCard, styles.memoryMainCard, phoneLayout && { padding: inCollection || phoneMemoryFocusMode ? 12 : 16 }, compactLayout && styles.fluidCard, communitySubView === "history" && styles.focusMainCard, memoryDarkMode && styles.accountDarkMainCard]}>
        {mobilePractice ? (
          <View style={styles.mobilePracticeRow}>
            <Text numberOfLines={2} style={{ flex: 1, color: palette.muted, fontWeight: "600" }}>{activeCollectionName}</Text>
            {props.contextHelpControl}
            <Pressable accessibilityRole="button" disabled={memorySaving}
              onPress={reviewingSet ? stopMemoryReviewQueue : () => setActiveMemoryVerseId("")}
              style={[styles.memoryReviewQueueStopButton, memoryDarkMode && styles.homeDarkResumeButton]}>
              <Text style={[styles.memoryReviewQueueStopText, memoryDarkMode && styles.homeDarkResumeButtonText]}>{reviewingSet ? "End review" : "Close"}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.phoneMemoryHeaderRow, !phoneLayout && styles.memoryDesktopHeaderRow]}>
            <Text accessibilityRole="header" style={{ flex: 1, color: palette.ink, fontSize: 24, fontWeight: "700" }}>Memory</Text>
            {!activeMemoryVerseId && props.contextHelpControl}
            {!phoneMemoryFocusMode && (memoryVerses || []).length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={addMemoryPanelOpen ? "Hide add memory verse options" : "Add memory verses"}
                aria-expanded={addMemoryPanelOpen}
                onPress={() => { setMemoryToolbarMoreOpen(false); setAddMemoryPanelOpen(open => !open); }}
                style={[styles.phoneMemoryHeaderAddButton, !phoneLayout && styles.memoryHeaderAddButton, memoryDarkMode && styles.homeDarkIconBubble]}
              >
                <Ionicons name={addMemoryPanelOpen ? "close-circle-outline" : "add-circle-outline"} size={24} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                {!phoneLayout && <Text style={[styles.memoryHeaderAddLabel, memoryDarkMode && styles.accountDarkText]}>Add verses</Text>}
              </Pressable>
            )}
            {!phoneMemoryFocusMode && hasLibrary && (
              <Pressable
                accessibilityRole="button"
                aria-expanded={memoryToolbarMoreOpen}
                accessibilityLabel={memoryToolbarMoreOpen ? "Hide memory options" : "Show memory options"}
                onPress={() => { setAddMemoryPanelOpen(false); setMemoryToolbarMoreOpen(open => !open); }}
                style={styles.phoneMemoryHeaderAddButton}
              >
                <Ionicons name="ellipsis-horizontal" size={21} color={accent} />
              </Pressable>
            )}
          </View>
        )}
        {addMemoryPanelOpen && !phoneMemoryFocusMode && (
          <View style={[styles.phoneMemoryHeaderAddPanel, styles.memoryAddMenuPanel, memoryDarkMode && styles.accountDarkInsetBox]}>
            <View style={styles.phoneAddMemoryActions}>
              <AppButton label="Find in Bible" onPress={() => { setAddMemoryPanelOpen(false); setTab("bible"); }} style={styles.phoneMemoryAddActionButton} />
              <AppButton label="Open Study" variant="secondary" onPress={() => { setAddMemoryPanelOpen(false); setTab("study"); }} style={[styles.phoneMemoryAddActionButton, memoryDarkMode && styles.homeDarkResumeButton]} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
            </View>
          </View>
        )}
        {!phoneLayout && reviewingSet && (
          <View style={[styles.memoryFocusBanner, { marginBottom: 12 }, memoryDarkMode && styles.memoryDarkFocusBanner]}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text accessibilityLiveRegion="polite" style={{ color: palette.ink, fontWeight: "700" }}>
                Verse {activeMemoryReviewQueueIndex + 1} of {activeMemoryReviewQueueCount}
              </Text>
              <Text style={{ color: palette.muted, fontSize: 13 }} numberOfLines={2}>{activeCollectionName} · {activeMemoryReviewQueueIndex} reviewed</Text>
              {reviewProgress}
            </View>
            <Pressable accessibilityRole="button" disabled={memorySaving} onPress={stopMemoryReviewQueue}
              style={[styles.memoryReviewQueueStopButton, memoryDarkMode && styles.homeDarkResumeButton]}>
              <Text style={[styles.memoryReviewQueueStopText, memoryDarkMode && styles.homeDarkResumeButtonText]}>Stop</Text>
            </Pressable>
          </View>
        )}
        {!hasLibrary ? (
          <View style={[styles.emptyJournalBox, memoryDarkMode && styles.accountDarkSection]}>
            <Ionicons name="sparkles-outline" size={24} color={memoryDarkMode ? "#d4a768" : colors.coral} />
            <Text style={[styles.emptyJournalTitle, memoryDarkMode && styles.accountDarkTitle]}>No memory verses yet</Text>
            <Text style={[styles.emptyJournalText, memoryDarkMode && styles.accountDarkMutedText]}>{firstName ? `${firstName}, open the Bible, select one or more verses, then tap Memory. You can also save verses while studying.` : "Open the Bible, select one or more verses, then tap Memory. You can also save verses while studying."}</Text>
            <View style={styles.emptyMemoryActions}>
              <AppButton label="Open Bible" onPress={() => setTab("bible")} />
              <AppButton label="Open Study" variant="secondary" onPress={() => setTab("study")} style={memoryDarkMode && styles.homeDarkResumeButton} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
              <AppButton label="Create collection" variant="secondary" onPress={openMemoryCollectionBuilder} style={memoryDarkMode && styles.homeDarkResumeButton} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
            </View>
          </View>
        ) : (
          <View style={[styles.memoryList, inCollection && phoneLayout && { gap: 10 }]}>
            {!phoneMemoryFocusMode && (
              <>
                {memoryToolbarMoreOpen && (
                  <View style={[styles.phoneMemoryToolbarMoreMenu, memoryDarkMode && styles.accountDarkInsetBox]}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        setMemoryToolbarMoreOpen(false);
                        openMemoryPrintOptions();
                      }}
                      style={styles.phoneMemoryMoreMenuItem}
                    >
                      <Ionicons name="print-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                      <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>Print cards</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        setMemoryToolbarMoreOpen(false);
                        openMemoryCollectionBuilder();
                      }}
                      style={styles.phoneMemoryMoreMenuItem}
                    >
                      <Ionicons name="albums-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                      <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>New collection</Text>
                    </Pressable>
                    {onCollections && !reorderMode && customCollectionNames.length > 1 && (
                      <Pressable accessibilityRole="button" onPress={() => {
                        setMemoryToolbarMoreOpen(false);
                        startCollectionReorder();
                      }} style={styles.phoneMemoryMoreMenuItem}>
                        <Ionicons name="reorder-three-outline" size={18} color={accent} />
                        <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>Reorder collections</Text>
                      </Pressable>
                    )}
                    {sharedReviewWarningDismissed && (
                      <Pressable accessibilityRole="button" onPress={() => {
                        sharedReviewWarningSkippedForProfile.current = "";
                        resetSharedReviewWarningDismissed();
                        setMemoryToolbarMoreOpen(false);
                      }} style={styles.phoneMemoryMoreMenuItem}>
                        <Ionicons name="information-circle-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                        <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>Show shared review reminder</Text>
                      </Pressable>
                    )}
                  </View>
                )}
                <View style={[styles.memoryModeToolbar, phoneLayout && styles.phoneMemoryModeToolbar, inCollection && phoneLayout && { marginTop: 2 }]}>
                  <View style={[styles.memoryViewToggle, styles.memoryModeToggle, memoryDarkMode && styles.accountDarkSegmentedRow]}>
                    {[
                      ["browse", "Verses"],
                      ["history", "History"],
                      ["archive", "Archive"]
                    ].map(([key, label]) => (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        nativeID={memoryView === key ? "memory-navigation" : undefined}
                        accessibilityState={{ selected: memoryView === key }}
                        aria-pressed={memoryView === key}
                        onPress={() => {
                          setMemoryToolbarMoreOpen(false);
                          setAddMemoryPanelOpen(false);
                          if (reorderModeRef.current) finishCollectionReorder();
                          setMemorySearch("");
                          setMemoryBrowseFiltersOpen(false);
                          if (key === "browse") {
                            clearMemoryBrowseFilters();
                            setMemoryCollectionsHome(true);
                          }
                          setMemoryView(key as MemoryView);
                        }}
                        style={[styles.memoryViewButton, memoryView === key && styles.activeMemoryViewButton, memoryDarkMode && memoryView === key && styles.accountDarkActiveSegment]}
                      >
                        <Text style={[styles.memoryViewText, memoryDarkMode && styles.accountDarkMutedText, memoryView === key && styles.activeMemoryViewText, memoryDarkMode && memoryView === key && styles.studyDarkAccentText]}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </>
            )}
            {!phoneMemoryFocusMode && onCollections && (
              <View style={[styles.memoryDailyReview, !phoneLayout && styles.memoryDailyReviewWide, { backgroundColor: caughtUp
                ? (memoryDarkMode ? "#20362e" : "#e8f5ed")
                : (memoryDarkMode ? theme.dark.raised : theme.light.soft) }]}>
                <View style={[{ gap: 4 }, !phoneLayout && { flex: 1 }]}>
                  <Text accessibilityRole="header" style={{ fontSize: 19, fontWeight: "700", color: palette.ink }}>
                    {dueMemoryCount > 0 ? `${dueMemoryCount} verse${dueMemoryCount === 1 ? "" : "s"} due for review`
                      : caughtUp ? "All caught up" : "No verses due for review"}
                  </Text>
                  <Text style={{ fontSize: 14, color: palette.muted }}>{savedMemoryVerses.length} saved · {reviewedTodayCount} reviewed today</Text>
                  {!!memoryStatus && (
                    <Text accessibilityLiveRegion="polite" style={{ color: palette.ink }}>
                      {memoryStatus}
                    </Text>
                  )}
                </View>
                {dueMemoryCount > 0 && (
                  <AppButton label="Review all due verses" onPress={() => startDueMemoryReviewQueue()} style={phoneLayout && { marginTop: 9, width: "100%" }} />
                )}
              </View>
            )}
            {!phoneMemoryFocusMode && memoryView !== "browse" && (
              <Text style={{ color: palette.muted, fontSize: 14 }}>{savedMemoryVerses.length} saved · {dueMemoryCount} due now · {reviewedTodayCount} reviewed today</Text>
            )}
            {!phoneMemoryFocusMode && memoryView === "history" && (
              <Suspense fallback={<Card style={[styles.memoryHistorySummaryBox, memoryDarkMode && styles.accountDarkMainCard]}><Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>Loading memory history...</Text></Card>}>
                <MemoryHistoryPanel
                  styles={styles}
                  darkMode={memoryDarkMode}
                  phoneLayout={phoneLayout}
                  historySummary={memoryHistorySummary}
                  todayEncouragement={memoryHistoryEncouragement}
                  weeklySummary={memoryWeeklySummary}
                  weeklyScripture={memoryWeeklyScripture}
                  neglectedVerses={neglectedMemoryVerses}
                  milestones={memoryMilestones}
                  milestoneGoalIds={memoryMilestoneGoalIds}
                  milestonePickerOpen={memoryMilestonePickerOpen}
                  milestoneStatus={memoryMilestoneStatus}
                  historyItems={memoryHistoryItems}
                  visibleHistoryItems={visibleMemoryHistoryItems}
                  historyExpanded={memoryHistoryExpanded}
                  onPracticeVerse={startMemoryPractice}
                  onToggleMilestonePicker={() => setMemoryMilestonePickerOpen((current) => !current)}
                  onToggleMilestoneGoal={toggleMemoryMilestoneGoal}
                  onToggleHistoryExpanded={() => setMemoryHistoryExpanded((expanded) => !expanded)}
                />
              </Suspense>
            )}
            {!phoneMemoryFocusMode && memoryView === "browse" && (
              <>
                {memoryCollectionsHome && <View style={[styles.memoryCollectionsHeader, styles.memoryLibraryHeading]}>
                    <Text accessibilityRole="header" style={{ color: palette.ink, fontWeight: "700", fontSize: 18 }}>My collections</Text>
                  {reorderMode ? (
                      <AppButton label="Done" onPress={finishCollectionReorder} />
                    ) : (
                      <Pressable accessibilityRole="button" accessibilityLabel="New collection" onPress={openMemoryCollectionBuilder} style={styles.memoryNewCollection}>
                        <Ionicons name="add" size={18} color={accent} />
                        <Text style={{ color: accent, fontSize: 14, fontWeight: "700" }}>New collection</Text>
                      </Pressable>
                  )}
                </View>}
                {memoryCollectionsHome && reorderMode && (
                  <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>Drag a handle to reorder. All Verses stays first.</Text>
                )}
                {!memoryCollectionsHome && (
                  <View style={{ gap: 6 }}>
                    <Pressable accessibilityRole="button" accessibilityLabel="My collections" onPress={() => {
                      clearMemoryBrowseFilters();
                      setMemorySearch("");
                      setMemoryCollectionsHome(true);
                    }} style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, minHeight: 44 }}>
                      <Ionicons name="chevron-back" size={18} color={accent} />
                      <Text style={{ color: accent, fontWeight: "600" }}>My collections</Text>
                    </Pressable>
                    <View style={[styles.memoryDailyReview, !phoneLayout && styles.memoryDailyReviewWide, phoneLayout && { padding: 14, gap: 14 },
                      { backgroundColor: memoryDarkMode ? theme.dark.raised : theme.light.soft }]}>
                      <View style={[{ gap: 12 }, !phoneLayout && { flex: 1 }]}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                          <Ionicons name={memoryCollectionFilter === "all" ? "albums-outline" : "folder-outline"} size={23} color={bronze} />
                          <View style={{ flex: 1, gap: 4 }}>
                            <Text accessibilityRole="header" style={{ fontSize: 21, fontWeight: "700", color: palette.ink }}>{activeCollectionName}</Text>
                            <Text style={{ color: palette.muted }}>{collectionSavedCount} {collectionSavedCount === 1 ? "verse" : "verses"} · {collectionDueCount ? collectionDueCount + " due for review" : "None due"}</Text>
                            {!!memoryStatus && <Text accessibilityLiveRegion="polite" style={{ color: palette.muted }}>{memoryStatus}</Text>}
                          </View>
                          {memoryCollectionFilter !== "all" && <Pressable accessibilityRole="button"
                            accessibilityLabel={"Manage " + activeCollectionName} onPress={() => setCollectionMenuName(activeCollectionName)}
                            style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
                            <Ionicons name="ellipsis-horizontal" size={20} color={accent} />
                          </Pressable>}
                        </View>
                        {progress.total > 0 && (
                          <View style={{ gap: 6, maxWidth: 460, marginLeft: phoneLayout ? 0 : 33 }}>
                            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: "600", flexShrink: 1 }}>
                                {progress.memorised} of {progress.total} memorised
                              </Text>
                              <Text style={{ color: accent, fontSize: 13, fontWeight: "700" }}>{progress.label}</Text>
                            </View>
                            <View accessible accessibilityRole="progressbar" accessibilityLabel={activeCollectionName + " memorisation progress"}
                              aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.memorised}
                              aria-valuetext={progress.memorised + " of " + progress.total + " memorised"}
                              style={{ height: 6, borderRadius: 3, backgroundColor: memoryDarkMode ? "#ffffff30" : "#10233b20" }}>
                              <View style={{ height: 6, borderRadius: 3, width: `${progress.percent}%`, backgroundColor: accent }} />
                            </View>
                          </View>
                        )}
                      </View>
                      {collectionDueCount > 0 && <AppButton
                        label={memoryCollectionFilter === "all" ? "Review all due verses" : "Review all due in " + activeCollectionName}
                        onPress={() => startDueMemoryReviewQueue(memoryCollectionFilter)}
                        style={phoneLayout && { width: "100%", marginTop: 6 }} />}
                    </View>
                  </View>
                )}
                {memoryCollectionsHome && (
                  <CollectionGrid style={Platform.OS === "web"
                    ? { display: "grid", gridTemplateColumns: phoneLayout ? "minmax(0, 1fr)" : "repeat(2, minmax(0, 1fr))", gap: phoneLayout ? 0 : 10 }
                    : [styles.memoryCollectionFolderGrid, phoneLayout && { gap: 0 }]}>
                    {collectionCards.map((collection: any) => {
                      const isCustom = collection.key.startsWith("custom:");
                      const customIndex = customCollectionNames.indexOf(collection.name);
                      return (
                        <CollectionWrapper
                          key={collection.key}
                          style={Platform.OS === "web"
                            ? { ...(styles.memoryCollectionWrapper as any), width: "100%", height: "100%" }
                            : [styles.memoryCollectionWrapper, phoneLayout && { width: "100%" }]}
                          data-memory-collection={isCustom ? collection.name : undefined}
                          onContextMenu={Platform.OS === "web" && isCustom ? (event: any) => {
                            event.preventDefault();
                            startCollectionReorder();
                          } : undefined}
                        >
                          <Pressable
                            ref={(node: any) => { if (isCustom) collectionRefs.current[collection.name] = node; }}
                            accessibilityRole="button"
                            accessibilityLabel={`${reorderMode ? "Reordering" : "Open"} ${collection.name}, ${collection.count} verse${collection.count === 1 ? "" : "s"}${collection.dueCount ? `, ${collection.dueCount} due` : ""}`}
                            accessibilityState={{ disabled: reorderMode }}
                            disabled={reorderMode}
                            onLongPress={isCustom && !reorderMode ? startCollectionReorder : undefined}
                            onPress={() => {
                              if (reorderModeRef.current) return;
                              clearMemoryBrowseFilters();
                              setMemorySearch("");
                              if (isCustom) setMemoryCollectionFilter(collection.name);
                              setMemoryCollectionsHome(false);
                            }}
                            style={[folderStyle, Platform.OS === "web" && { height: "100%" }, isCustom && { paddingRight: 46 },
                              reorderMode && isCustom && styles.memoryCollectionEditing,
                              dragOverCollection === collection.name && styles.memoryCollectionDropTarget,
                              dragPreview?.name === collection.name && styles.memoryCollectionDraggingPlaceholder]}
                          >
                            {collectionContents(collection)}
                          </Pressable>
                          {isCustom && !reorderMode && (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`More options for ${collection.name}`}
                              onPress={() => setCollectionMenuName(collection.name)}
                              style={styles.memoryCollectionMenuButton}
                            >
                              <Ionicons name="ellipsis-horizontal" size={19} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                            </Pressable>
                          )}
                          {reorderMode && isCustom && (Platform.OS === "web" ? (
                            <div
                              role="button"
                              tabIndex={0}
                              aria-label={`Drag ${collection.name} to reorder. Use arrow keys to move it.`}
                              style={{ ...(styles.memoryCollectionDragHandle as any), ...(memoryDarkMode ? styles.accountDarkInsetBox as any : {}), touchAction: "none", cursor: "grab" }}
                              onKeyDown={(event: any) => {
                                if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                                  event.preventDefault();
                                  moveCollection(collection.name, customCollectionNames[customIndex - 1]);
                                } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                                  event.preventDefault();
                                  moveCollection(collection.name, customCollectionNames[customIndex + 1]);
                                }
                              }}
                              onPointerDown={(event: any) => startWebCollectionDrag(event, collection.name)}
                            ><Ionicons name="reorder-three-outline" size={22} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} /></div>
                          ) : (
                            <View
                              accessibilityRole="adjustable"
                              accessibilityLabel={`Reorder ${collection.name}. Drag to move, or use accessibility actions.`}
                              accessibilityActions={[{ name: "decrement", label: "Move earlier" }, { name: "increment", label: "Move later" }]}
                              onAccessibilityAction={(event: any) => {
                                if (event.nativeEvent.actionName === "decrement") moveCollection(collection.name, customCollectionNames[customIndex - 1]);
                                if (event.nativeEvent.actionName === "increment") moveCollection(collection.name, customCollectionNames[customIndex + 1]);
                              }}
                              onStartShouldSetResponder={() => true}
                              onMoveShouldSetResponder={() => true}
                              onResponderGrant={(event: any) => {
                                measureNativeCollections();
                                pointerDrag.current = { name: collection.name, x: event.nativeEvent.pageX, y: event.nativeEvent.pageY, moved: false };
                              }}
                              onResponderMove={(event: any) => {
                                if (pointerDrag.current.name !== collection.name) return;
                                const x = event.nativeEvent.pageX;
                                const y = event.nativeEvent.pageY;
                                if (Math.hypot(x - pointerDrag.current.x, y - pointerDrag.current.y) > 8) pointerDrag.current.moved = true;
                                if (pointerDrag.current.moved) {
                                  dragTarget.current = nativeCollectionAtPointer(x, y);
                                  previewCollectionMove(collection.name, dragTarget.current);
                                }
                              }}
                              onResponderRelease={() => {
                                finishCollectionDrag();
                              }}
                              onResponderTerminate={finishCollectionDrag}
                              style={[styles.memoryCollectionDragHandle, memoryDarkMode && styles.accountDarkInsetBox]}
                            ><Ionicons name="reorder-three-outline" size={22} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} /></View>
                          ))}
                        </CollectionWrapper>
                      );
                    })}
                    {Platform.OS === "web" && draggedCollection && pointerDrag.current.moved && (
                      <div aria-hidden="true" style={{ position: "fixed", left: dragPreview.x, top: dragPreview.y, width: dragPreview.width, height: dragPreview.height, zIndex: 600, pointerEvents: "none", filter: "drop-shadow(0 12px 16px rgba(17, 39, 60, 0.2))" }}>
                        <View style={[folderStyle, styles.memoryCollectionEditing, { height: "100%", paddingRight: 46 }]}>
                          {collectionContents(draggedCollection)}
                        </View>
                      </div>
                    )}
                  </CollectionGrid>
                )}
                {!memoryCollectionsHome && (
                <>
                <MemoryCollectionTools dark={memoryDarkMode} phone={phoneLayout}
                  search={memorySearch} setSearch={setMemorySearch}
                  filtersOpen={memoryBrowseFiltersOpen} toggleFilters={() => setMemoryBrowseFiltersOpen(open => !open)}
                  filtersActive={filtersActive} resetFilters={resetCollectionFilters}
                  filterSummary={memoryBrowseFilterSummary} status={memoryBrowseStatusFilter}
                  order={collectionOrder} setOrder={setCollectionOrder}
                  dueSort={dueMemoryReviewSort} upcomingSort={reviewedMemoryReviewSort}
                  setDueSort={setDueMemoryReviewSort} setUpcomingSort={setReviewedMemoryReviewSort} />
                {memoryBrowseFiltersOpen && (
                <View style={[styles.memoryDiscoverBlock, styles.phoneMemoryBrowseFiltersPanel, memoryDarkMode && styles.accountDarkSection]}>
                  <View style={styles.memoryBrowseFilterHeader}>
                    <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Filter saved verses</Text>
                    <Pressable accessibilityRole="button" onPress={() => setMemoryBrowseFiltersOpen(false)} style={{ minHeight: 44, justifyContent: "center" }}>
                      <Text style={[styles.memoryBrowseClearText, memoryDarkMode && styles.studyDarkAccentText]}>Done</Text>
                    </Pressable>
                  </View>
                  <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Status</Text>
                  <View style={styles.filterRow}>
                    {[
                      ["all", `All (${statusCounts.total})`],
                      ["due", `Due (${statusCounts.due})`],
                      ["learning", `Upcoming (${statusCounts.total - statusCounts.due})`],
                      ["memorized", "Memorised"]
                    ].map(([key, label]) => (
                      <Pressable
                        key={key}
                        accessibilityRole="button" aria-pressed={memoryBrowseStatusFilter === key}
                        onPress={() => {
                          setMemoryBrowseStatusFilter(key as MemoryBrowseStatusFilter);
                          setMemoryBrowseFiltersOpen(false);
                        }}
                        style={[styles.filterChip, { minHeight: 44, justifyContent: "center" }, memoryDarkMode && styles.printDarkOptionChip, memoryBrowseStatusFilter === key && styles.activeFilterChip]}
                      >
                        <Text style={[styles.filterText, memoryDarkMode && styles.accountDarkMutedText, memoryBrowseStatusFilter === key && styles.activeFilterText]}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={[styles.memoryFilterByLabel, memoryDarkMode && styles.accountDarkMutedText]}>Filter by:</Text>
                  <Pressable
                    accessibilityRole="button"
                    aria-expanded={memoryCollectionPickerOpen}
                    onPress={() => setMemoryCollectionPickerOpen((open) => !open)}
                    style={[styles.memoryCollectionSelect, memoryDarkMode && styles.accountDarkInput]}
                  >
                    <View style={styles.memoryHistoryTextBlock}>
                      <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>{activeMemoryCollectionName}</Text>
                      <Text style={[styles.memoryHistoryDate, memoryDarkMode && styles.accountDarkMutedText]}>
                        {memoryCollectionFilter === "all" ? "Filter saved verses by theme" : `${activeMemoryCollectionDueCount} due for review`}
                      </Text>
                    </View>
                    <Ionicons name={memoryCollectionPickerOpen ? "chevron-up-outline" : "chevron-down-outline"} size={18} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                  </Pressable>
                  {memoryCollectionPickerOpen && (
                    <View style={[styles.memoryCollectionPickerPanel, memoryDarkMode && styles.accountDarkInsetBox]}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          chooseMemoryCollection("all");
                        }}
                        style={styles.memoryCollectionPickerItem}
                      >
                        <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>All verses</Text>
                        <Text style={[styles.memoryHistoryDate, memoryDarkMode && styles.accountDarkMutedText]}>{savedMemoryVerses.length} saved verses</Text>
                      </Pressable>
                      {memoryCollectionOptions.map((collection) => (
                        <Pressable
                          key={collection.name}
                          accessibilityRole="button"
                          onPress={() => {
                            chooseMemoryCollection(collection.name);
                          }}
                          style={styles.memoryCollectionPickerItem}
                        >
                          <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>{collection.name}</Text>
                          <Text style={[styles.memoryHistoryDate, memoryDarkMode && styles.accountDarkMutedText]}>{collection.count} verse{collection.count === 1 ? "" : "s"}</Text>
                        </Pressable>
                      ))}
                      {memoryCollectionOptions.length === 0 && (
                        <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>Add a verse to a collection from its More menu.</Text>
                      )}
                    </View>
                  )}
                  <Text style={[styles.memoryFilterByLabel, memoryDarkMode && styles.accountDarkMutedText]}>Filter by:</Text>
                  {memoryBookSections.length === 0 ? (
                    <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>Saved verses will appear here by book and chapter.</Text>
                  ) : phoneLayout ? (
                    <View style={styles.mobileReaderPicker}>
                      {memoryBookSections.map((section) => (
                        <View key={section.id || section.title} style={styles.mobileReaderDropdown}>
                          <Pressable
                            accessibilityRole="button" aria-expanded={memoryFilterMobileMenu === section.id}
                            onPress={() => setMemoryFilterMobileMenu((current) => current === section.id ? null : section.id)}
                            style={[styles.mobileReaderDropdownButton, memoryDarkMode && styles.accountDarkInsetBox]}
                          >
                            <Text style={[styles.mobileReaderDropdownText, memoryDarkMode && styles.accountDarkTitle]}>{section.title}</Text>
                            <Ionicons name={memoryFilterMobileMenu === section.id ? "chevron-up-outline" : "chevron-down-outline"} size={16} color={memoryDarkMode ? "#bbb8b4" : colors.muted} />
                          </Pressable>
                          {memoryFilterMobileMenu === section.id && (
                            <View style={styles.mobileReaderBookList}>
                              {section.books.map((book) => {
                                const bookCount = memoryBookCounts.get(book) || 0;
                                const chapters = memoryChaptersByBook.get(book) || [];
                                const bookSelected = memoryBookFilter === book;
                                const bookExpanded = expandedMemoryFilterBook === book;
                                return (
                                  <View key={book} style={[styles.mobileReaderBookBlock, bookExpanded && styles.expandedMobileReaderBookBlock]}>
                                    <Pressable
                                      accessibilityRole="button" aria-expanded={bookExpanded} accessibilityLabel={book}
                                      onPress={() => selectMemoryFilterBook(book)}
                                      style={[styles.mobileReaderBookOption, styles.memoryBookFilterOption, memoryDarkMode && styles.printDarkOptionChip, bookSelected && styles.activeMobileReaderBookOption]}
                                    >
                                      <Text style={[styles.mobileReaderBookText, memoryDarkMode && styles.accountDarkMutedText, bookSelected && styles.activeMobileReaderBookText]}>{book}</Text>
                                      <Text style={[styles.memoryBookCountText, memoryDarkMode && styles.accountDarkMutedText, bookSelected && styles.activeMobileReaderBookText]}>{bookCount}</Text>
                                    </Pressable>
                                    {bookExpanded && (
                                      <View style={[styles.mobileReaderChapterPanel, memoryDarkMode && styles.accountDarkSection]}>
                                        <Text style={[styles.readerBookSectionTitle, memoryDarkMode && styles.studyDarkAccentText]}>{book}</Text>
                                        <View style={styles.mobileReaderChapterGrid}>
                                          <Pressable
                                            accessibilityRole="button" accessibilityLabel={"All chapters in " + book}
                                            onPress={() => selectMemoryFilterChapter(book, "all")}
                                            style={[styles.memoryChapterAllSquare, memoryDarkMode && styles.printDarkOptionChip, bookSelected && memoryChapterFilter === "all" && styles.activeMobileReaderChapterSquare]}
                                          >
                                            <Text style={[styles.mobileReaderChapterText, memoryDarkMode && styles.accountDarkMutedText, bookSelected && memoryChapterFilter === "all" && styles.activeMobileReaderChapterText]}>All</Text>
                                          </Pressable>
                                          {chapters.map((chapter) => (
                                            <Pressable
                                              key={chapter.key}
                                              accessibilityRole="button" accessibilityLabel={chapter.label} aria-pressed={memoryChapterFilter === chapter.key}
                                              onPress={() => selectMemoryFilterChapter(book, chapter.key)}
                                              style={[styles.mobileReaderChapterSquare, memoryDarkMode && styles.printDarkOptionChip, memoryBookFilter === book && memoryChapterFilter === chapter.key && styles.activeMobileReaderChapterSquare]}
                                            >
                                              <Text style={[styles.mobileReaderChapterText, memoryDarkMode && styles.accountDarkMutedText, memoryBookFilter === book && memoryChapterFilter === chapter.key && styles.activeMobileReaderChapterText]}>{chapter.chapter || "-"}</Text>
                                              <Text style={[styles.memoryChapterCountText, memoryDarkMode && styles.accountDarkMutedText, memoryBookFilter === book && memoryChapterFilter === chapter.key && styles.activeMobileReaderChapterText]}>{chapter.count}</Text>
                                            </Pressable>
                                          ))}
                                        </View>
                                      </View>
                                    )}
                                  </View>
                                );
                              })}
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.readerBookSections}>
                      {memoryBookSections.map((section) => (
                        <View key={section.title} style={styles.readerBookSection}>
                          <Text style={[styles.readerBookSectionTitle, memoryDarkMode && styles.studyDarkAccentText]}>{section.title}</Text>
                          <View style={styles.desktopReaderBookList}>
                            {section.books.map((book) => {
                              const bookCount = memoryBookCounts.get(book) || 0;
                              const chapters = memoryChaptersByBook.get(book) || [];
                              const bookSelected = memoryBookFilter === book;
                              const bookExpanded = expandedMemoryFilterBook === book;
                              return (
                                <View key={book} style={[styles.desktopReaderBookBlock, bookExpanded && styles.expandedDesktopReaderBookBlock]}>
                                  <Pressable
                                    accessibilityRole="button" aria-expanded={bookExpanded} accessibilityLabel={book}
                                    onPress={() => selectMemoryFilterBook(book)}
                                    style={[styles.readerBookChip, styles.memoryBookFilterOption, memoryDarkMode && styles.printDarkOptionChip, bookSelected && styles.activeReaderBookChip]}
                                  >
                                    <Text style={[styles.readerBookText, memoryDarkMode && styles.accountDarkMutedText, bookSelected && styles.activeReaderBookText]}>{book}</Text>
                                    <Text style={[styles.memoryBookCountText, memoryDarkMode && styles.accountDarkMutedText, bookSelected && styles.activeReaderBookText]}>{bookCount}</Text>
                                  </Pressable>
                                  {bookExpanded && (
                                    <View style={[styles.desktopReaderChapterPanel, memoryDarkMode && styles.accountDarkSection]}>
                                      <View style={styles.desktopReaderChapterHeader}>
                                        <Text style={[styles.readerBookSectionTitle, memoryDarkMode && styles.studyDarkAccentText]}>{book}</Text>
                                        <Text style={[styles.readerChapterCountText, memoryDarkMode && styles.accountDarkMutedText]}>{chapters.length} saved chapter{chapters.length === 1 ? "" : "s"}</Text>
                                      </View>
                                      <View style={styles.desktopReaderChapterGrid}>
                                        <Pressable
                                          accessibilityRole="button" accessibilityLabel={"All chapters in " + book}
                                          onPress={() => selectMemoryFilterChapter(book, "all")}
                                          style={[styles.memoryChapterAllSquare, memoryDarkMode && styles.printDarkOptionChip, bookSelected && memoryChapterFilter === "all" && styles.activeMobileReaderChapterSquare]}
                                        >
                                          <Text style={[styles.mobileReaderChapterText, memoryDarkMode && styles.accountDarkMutedText, bookSelected && memoryChapterFilter === "all" && styles.activeMobileReaderChapterText]}>All</Text>
                                        </Pressable>
                                        {chapters.map((chapter) => (
                                          <Pressable
                                            key={chapter.key}
                                            accessibilityRole="button" accessibilityLabel={chapter.label} aria-pressed={memoryChapterFilter === chapter.key}
                                            onPress={() => selectMemoryFilterChapter(book, chapter.key)}
                                            style={[styles.mobileReaderChapterSquare, memoryDarkMode && styles.printDarkOptionChip, memoryBookFilter === book && memoryChapterFilter === chapter.key && styles.activeMobileReaderChapterSquare]}
                                          >
                                            <Text style={[styles.mobileReaderChapterText, memoryDarkMode && styles.accountDarkMutedText, memoryBookFilter === book && memoryChapterFilter === chapter.key && styles.activeMobileReaderChapterText]}>{chapter.chapter || "-"}</Text>
                                            <Text style={[styles.memoryChapterCountText, memoryDarkMode && styles.accountDarkMutedText, memoryBookFilter === book && memoryChapterFilter === chapter.key && styles.activeMobileReaderChapterText]}>{chapter.count}</Text>
                                          </Pressable>
                                        ))}
                                      </View>
                                    </View>
                                  )}
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                  {currentBrowseMemoryVerses.some((verse: any) => !verse.archivedAt) && (
                    <View style={[styles.memoryBulkReviewBox, memoryDarkMode && styles.accountDarkInsetBox]}>
                      <View style={styles.reviewScheduleHeader}>
                        <View style={styles.memoryHistoryTextBlock}>
                          <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Change review schedule</Text>
                          <Text style={[styles.memoryHistoryDate, memoryDarkMode && styles.accountDarkMutedText]}>
                            Applies to {currentBrowseMemoryVerses.filter((verse: any) => !verse.archivedAt).length} filtered verse{currentBrowseMemoryVerses.filter((verse: any) => !verse.archivedAt).length === 1 ? "" : "s"}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.filterRow}>
                        {COMMON_MEMORY_REVIEW_OPTIONS.map((option) => (
                          <Pressable
                            key={option.id}
                            accessibilityRole="button"
                            onPress={() => requestReviewScheduleChange(currentBrowseMemoryVerses.filter((verse: any) => !verse.archivedAt), option.id, true)}
                            style={[styles.filterChip, memoryDarkMode && styles.printDarkOptionChip, currentBrowseReviewPreset === option.id && styles.activeFilterChip]}
                          >
                            <Text style={[styles.filterText, memoryDarkMode && styles.accountDarkMutedText, currentBrowseReviewPreset === option.id && styles.activeFilterText]}>{option.label}</Text>
                          </Pressable>
                        ))}
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setBulkReviewOptionsExpanded((expanded) => !expanded)}
                        style={styles.memoryMoreReviewOptionsButton}
                      >
                        <Text style={[styles.memoryBrowseClearText, memoryDarkMode && styles.studyDarkAccentText]}>
                          {bulkReviewOptionsExpanded ? "Hide review options" : "More review options"}
                        </Text>
                        <Ionicons name={bulkReviewOptionsExpanded ? "chevron-up-outline" : "chevron-down-outline"} size={15} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                      </Pressable>
                      {bulkReviewOptionsExpanded && (
                        <View style={styles.filterRow}>
                          {MORE_MEMORY_REVIEW_OPTIONS.map((option) => (
                            <Pressable
                              key={option.id}
                              accessibilityRole="button"
                              onPress={() => requestReviewScheduleChange(currentBrowseMemoryVerses.filter((verse: any) => !verse.archivedAt), option.id, true)}
                              style={[styles.filterChip, memoryDarkMode && styles.printDarkOptionChip, currentBrowseReviewPreset === option.id && styles.activeFilterChip]}
                            >
                              <Text style={[styles.filterText, memoryDarkMode && styles.accountDarkMutedText, currentBrowseReviewPreset === option.id && styles.activeFilterText]}>{option.label}</Text>
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </View>
                  )}
                </View>
                )}
                </>
                )}
              </>
            )}
            {memoryView === "archive" && (
              <View style={[styles.journalSearchBox, memoryDarkMode && styles.accountDarkInput]}>
                <Ionicons name="search-outline" size={18} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                <TextInput accessibilityLabel="Search archived verses" value={memorySearch} onChangeText={setMemorySearch} placeholder="Search archived verses" placeholderTextColor={memoryDarkMode ? "#8f8678" : undefined} style={[styles.journalSearchInput, memoryDarkMode && styles.accountDarkText]} />
                {!!memorySearch.trim() && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setMemorySearch("")} style={styles.clearSearchButton}><Ionicons name="close-outline" size={18} color={memoryDarkMode ? "#bbb8b4" : colors.muted} /></Pressable>}
              </View>
            )}
            {(memoryView !== "browse" || !memoryCollectionsHome || phoneMemoryFocusMode) && displaySections.map((section) => {
              const highlightedMemorySection = section.title === "Due for Review" || section.title === "Reviewed";
              const reviewedMemorySection = section.title === "Reviewed";
              const sectionSort = reviewedMemorySection ? reviewedMemoryReviewSort : dueMemoryReviewSort;
              const setSectionSort = reviewedMemorySection ? setReviewedMemoryReviewSort : setDueMemoryReviewSort;
              return (
              <View key={section.title} style={[styles.memorySection, inCollection && { gap: 14 }, phoneLayout && !inCollection && !mobilePractice && styles.phoneMemorySection]}>
                {!inCollection && !phoneMemoryFocusMode && (
                  <>
                    {!highlightedMemorySection && (
                      <View style={[styles.memorySectionHeader, highlightedMemorySection && styles.memorySectionHeaderFeatured, memoryDarkMode && highlightedMemorySection && styles.memoryDarkSectionHeaderFeatured]}>
                        <Text style={[styles.memorySectionTitle, highlightedMemorySection && styles.memorySectionTitleFeatured, memoryDarkMode && styles.accountDarkTitle]}>{section.title}</Text>
                        <Text
                          style={[
                            styles.memorySectionCount,
                            highlightedMemorySection && styles.memorySectionCountFeatured,
                            reviewedMemorySection && styles.memorySectionCountReviewed,
                            memoryDarkMode && styles.memoryDarkCountPill,
                            memoryDarkMode && highlightedMemorySection && styles.memoryDarkSectionCountFeatured,
                            memoryDarkMode && reviewedMemorySection && styles.memoryDarkSectionCountReviewed
                          ]}
                        >
                          {section.verses.length}
                        </Text>
                      </View>
                    )}
                    {highlightedMemorySection && (
                      <View style={[styles.memorySectionSortRow, memoryDarkMode && styles.accountDarkInsetBox]}>
                        <Text style={[styles.memoryHistoryDate, memoryDarkMode && styles.accountDarkMutedText]}>
                          {sectionSort === "oldest" ? "Soonest review first" : "Latest review first"}
                        </Text>
                        <View style={[styles.memorySortToggle, memoryDarkMode && styles.accountDarkSegmentedRow]}>
                          {[
                            ["oldest", "Soonest"],
                            ["newest", "Latest"]
                          ].map(([key, label]) => (
                            <Pressable
                              key={key}
                              accessibilityRole="button"
                              onPress={() => setSectionSort(key as MemoryReviewSort)}
                              style={[styles.memorySortButton, phoneLayout && styles.phoneMemorySortButton, sectionSort === key && styles.activeMemoryViewButton, memoryDarkMode && sectionSort === key && styles.accountDarkActiveSegment]}
                            >
                              <Text style={[styles.memoryViewText, memoryDarkMode && styles.accountDarkMutedText, phoneLayout && styles.phoneMemorySortText, sectionSort === key && styles.activeMemoryViewText, memoryDarkMode && sectionSort === key && styles.studyDarkAccentText]}>{label}</Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                    )}
                    {section.title !== "Due for Review" && section.title !== "Reviewed" && (
                      <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>{section.description}</Text>
                    )}
                  </>
                )}
                {section.verses.map((verse: any) => {
                  const verseId = String(verse._id);
                  const practicing = verseId === activeMemoryVerseId;
                  const meditating = verseId === activeMemoryMeditationVerseId;
                  const reviewOpen = reviewScheduleVerseId === verseId;
                  const historyOpen = historyMemoryVerseId === verseId;
                  const collectionOpen = collectionMemoryVerseId === verseId;
                  const moreOpen = memoryMoreVerseId === verseId;
                  const collections = getMemoryVerseCollections(verse);
                  const cardExpanded = expandedMemoryVerseIds.includes(verseId) || practicing || meditating || reviewOpen || historyOpen || collectionOpen || moreOpen;
                  const verseHistory = memoryHistoryItems
                    .filter((item: any) => String(item.memoryVerseId || "") === verseId || item.reference === verse.reference)
                    .slice(0, 4);
                  const selectedReviewPreset = reviewPresetForStoredRhythm(verse.reviewPreset, verse.reviewIntervalDays, verse.nextReviewAt);
                  const toggleVerse = () => {
                    if (inCollection && cardExpanded && !practicing && !meditating) {
                      if (reviewOpen) setReviewScheduleVerseId("");
                      if (historyOpen) setHistoryMemoryVerseId("");
                      if (collectionOpen) setCollectionMemoryVerseId("");
                      if (moreOpen) setMemoryMoreVerseId("");
                      setExpandedMemoryVerseIds(current => current.filter(id => id !== verseId));
                    } else {
                      setExpandedMemoryVerseIds(current => current.includes(verseId)
                        ? current.filter(id => id !== verseId) : [...current, verseId]);
                    }
                  };
                  return (
                    <View key={verse._id} nativeID={"memory-card-" + verseId} style={[styles.memoryCard, memoryDarkMode && styles.accountDarkSection, !cardExpanded && styles.collapsedMemoryCard, phoneLayout && styles.phoneMemoryCard, (practicing || meditating) && styles.activeMemoryCard, memoryDarkMode && (practicing || meditating) && styles.memoryDarkActiveCard, mobilePractice && practicing && styles.mobilePracticeCard]}>
                      {practicing ? (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                          <View style={{ flex: 1 }}>
                            <Text accessibilityRole="header" style={{ fontSize: 19, fontWeight: "700", color: palette.ink }}>{verse.reference}</Text>
                            <Text style={{ color: palette.muted, fontSize: 13 }}>
                              {phoneLayout ? shortBibleTranslationName(verse.translationName) : verse.translationName} · {verse.archivedAt ? "Archived" : memoryReviewDateLabel(verse.nextReviewAt)}
                            </Text>
                          </View>
                          {mobilePractice ? reviewingSet && (
                            <Text accessibilityLiveRegion="polite" accessibilityLabel={`Verse ${activeMemoryReviewQueueIndex + 1} of ${activeMemoryReviewQueueCount}`}
                              style={{ color: accent, fontWeight: "700" }}>{activeMemoryReviewQueueIndex + 1} of {activeMemoryReviewQueueCount}</Text>
                          ) : props.contextHelpControl}
                        </View>
                      ) : inCollection && !meditating ? (
                        <CollectionVerseSummary verse={verse} translation={shortBibleTranslationName(verse.translationName)}
                          phone={phoneLayout} dark={memoryDarkMode} expanded={cardExpanded}
                          practice={() => startMemoryPractice(verse)} toggle={toggleVerse} />
                      ) : <>
                      <Pressable
                        accessibilityRole="button" aria-expanded={cardExpanded} onPress={toggleVerse}
                        style={[styles.memoryCardHeaderButton, phoneLayout && styles.phoneMemoryCardHeader]}
                      >
                        <View style={styles.journalTitleBlock}>
                          <View style={styles.memoryReferenceRow}>
                            <Text numberOfLines={1} style={[styles.cardTitle, styles.memoryReferenceTitle, memoryDarkMode && styles.accountDarkTitle]}>{verse.reference}</Text>
                            <Ionicons name={cardExpanded ? "chevron-up-outline" : "chevron-down-outline"} size={17} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                          </View>
                          <View style={styles.memoryVerseMetaRow}>
                            <Text numberOfLines={1} style={[styles.muted, styles.memoryVerseMetaTranslation, phoneLayout && styles.memoryTranslationLabel, memoryDarkMode && styles.accountDarkMutedText]}>
                              {phoneLayout ? shortBibleTranslationName(verse.translationName) : verse.translationName}
                            </Text>
                          </View>
                        </View>
                        <View style={[styles.memoryHeaderBadges, phoneLayout && styles.phoneMemoryHeaderBadges]}>
                          <Text
                            numberOfLines={phoneLayout ? 2 : 1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.76}
                            style={[styles.reviewDatePill, memoryDarkMode && styles.memoryDarkReviewPill, phoneLayout && styles.phoneMemoryHeaderPill, isMemoryVerseDue(verse) && styles.dueReviewDatePill, memoryDarkMode && isMemoryVerseDue(verse) && styles.memoryDarkDueReviewPill]}
                          >
                            {verse.archivedAt ? "Archived" : memoryReviewDateLabel(verse.nextReviewAt)}
                          </Text>
                        </View>
                      </Pressable>
                      {!cardExpanded && <Text numberOfLines={1} style={[styles.memoryVersePreview, memoryDarkMode && styles.accountDarkMutedText]}>{verse.verseText}</Text>}
                      </>}
                      {cardExpanded && (
                        <>
                      {practicing ? (
                        <View style={[styles.inlineMemoryPractice, phoneLayout && styles.phoneInlineMemoryPractice, memoryDarkMode && styles.accountDarkInsetBox]}>
                          {mobilePractice && reviewProgress}
                          <View style={[styles.memoryStepRow, styles.memoryPracticeSteps, memoryDarkMode && styles.accountDarkSegmentedRow]}>
                            {["Read", "Fill", "Recall"].map((name, index) => {
                              const level = index + 1;
                              const current = level === memoryPracticeLevel;
                              return (
                                <Pressable key={level} accessibilityRole="button" aria-pressed={current}
                                  accessibilityState={{ selected: current }} disabled={memorySaving}
                                  accessibilityLabel={`${level} ${name}, ${memoryPracticeLabel(level)}`}
                                  onPress={() => !current && moveMemoryPracticeStep(level)}
                                  style={[styles.memoryStepButton, current && styles.activeMemoryStepButton]}>
                                  <Text style={[styles.memoryStepText, memoryDarkMode && styles.accountDarkMutedText, current && styles.activeMemoryStepText]}>
                                    {level} {name}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                          <View style={mobilePractice ? styles.mobilePracticeRow : { gap: 10 }}>
                            <Text ref={practiceTitle} accessibilityRole="header" {...(Platform.OS === "web" && { tabIndex: -1, "aria-level": 2 })}
                              style={[{ fontWeight: "600", fontSize: 14, color: palette.ink }, mobilePractice && { flex: 1 }]}>
                              {memoryPracticeLevel === 1 ? "Read the verse and its reference." : memoryPracticeLevel === 2 ? "Fill in every second word." : "Recall the whole verse and its reference."}
                            </Text>
                            {memoryPracticeLevel > 1 && (
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                {!mobilePractice && <Text style={{ flex: 1, color: palette.muted, fontSize: 13 }}>{correctBlanks} of {memoryBlankTokens.length} correct</Text>}
                                {!memoryPracticeAllCorrect && (
                                  <Pressable accessibilityRole="button" aria-pressed={memoryHintsVisible} onPress={toggleHints}
                                    style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 6 }}>
                                    <Text style={{ color: accent, fontWeight: "700" }}>{memoryHintsVisible ? "Hide hints" : "Show hints"}</Text>
                                  </Pressable>
                                )}
                              </View>
                            )}
                          </View>
                          {memoryPracticeLevel === 1 ? (
                            <Text style={[styles.memoryPracticeText, phoneLayout && styles.phoneMemoryPracticeText, memoryDarkMode && styles.memoryDarkPracticeText]}>{memoryPracticeText}</Text>
                          ) : (
                            <PracticeGrid key={`${verseId}:${memoryPracticeLevel}`} style={[styles.memoryFillBox, phoneLayout && styles.phoneMemoryFillBox, memoryDarkMode && styles.memoryDarkFillBox]}>
                              {memoryPracticeTokens.map((token) => {
                                const blankIndex = token.blank ? memoryBlankTokens.findIndex((item) => item.index === token.index) : -1;
                                return token.blank ? (
                                  <MemoryBlank
                                    key={token.index}
                                    token={token}
                                    position={blankIndex + 1} total={memoryBlankTokens.length}
                                    value={memoryPracticeAnswers[token.index] || ""}
                                    checked={mobilePractice && answersChecked}
                                    editable={!memorySaving}
                                    hintsVisible={memoryHintsVisible}
                                    hintLevel={memoryHintLevels[token.index] || 1}
                                    inputRef={(input) => {
                                      memoryBlankInputRefs.current[token.index] = input;
                                    }}
                                    onChange={(value) => updateMemoryPracticeAnswer(token.index, value)}
                                    onSubmit={(submittedValue) => {
                                      const nextAnswers = { ...memoryPracticeAnswers, [token.index]: submittedValue || memoryPracticeAnswers[token.index] || "" };
                                      if (memoryPracticeLevel > 1 && memoryPracticeProgress(memoryBlankTokens, nextAnswers).complete) {
                                        continueMemoryPractice(true);
                                        return;
                                      }

                                      focusMemoryBlankAfter(token.index, nextAnswers);
                                    }}
                                    onMoreHint={() => showMoreMemoryHint(token.index)}
                                    returnKeyType={blankIndex === memoryBlankTokens.length - 1 ? "done" : "next"}
                                    compact={phoneLayout}
                                    darkMode={memoryDarkMode}
                                    autoFocus={!phoneLayout && blankIndex === 0}
                                  />
                                ) : (
                                  <Text key={token.index} style={[styles.memoryPracticeWord, memoryDarkMode && styles.accountDarkText]}>{token.text}</Text>
                                );
                              })}
                            </PracticeGrid>
                          )}
                          {mobilePractice && memoryPracticeLevel > 1 && (
                            <Text accessibilityLiveRegion="polite" style={{ color: palette.muted, fontSize: 13 }}>
                              {correctBlanks} of {memoryBlankTokens.length} correct{answersChecked && !memoryPracticeAllCorrect ? " · Check the remaining blanks." : ""}
                            </Text>
                          )}
                          {(memoryPracticeAllCorrect || !!memoryPracticeResult || memorySaving) && (
                            <Text accessibilityLiveRegion="polite" style={[styles.saveStatus, memoryDarkMode && styles.accountDarkText]}>
                              {memorySaving ? "Saving review…" : saveFailed ? "Couldn’t save this review. Your answers are still here. Try again."
                                : memoryPracticeAllCorrect ? `Well done${firstName ? `, ${firstName}` : ""}. Every word is correct.`
                                : memoryPracticeResult}
                            </Text>
                          )}
                          <View ref={memoryPracticeAllCorrect ? memoryFinishRef : undefined} collapsable={false} style={{ gap: 8 }}>
                            {memoryPracticeLevel === 1 ? (
                              <AppButton label="Ready for Step 2" onPress={() => moveMemoryPracticeStep(2)} />
                            ) : mobilePractice && !memoryPracticeAllCorrect ? (
                              <AppButton label="Check answers" onPress={() => {
                                setAnswersChecked(true);
                                // Start before the first token so skipped blanks are included.
                                focusMemoryBlankAfter(-1, memoryPracticeAnswers);
                              }} />
                            ) : memoryPracticeAllCorrect && (
                              <AppButton label={memorySaving ? "Saving…" : saveFailed ? "Try again" : memoryPracticeLevel === 3 ? "Finish verse" : "Continue"}
                                disabled={memorySaving} onPress={() => continueMemoryPractice()} />
                            )}
                            {reviewingSet && memoryPracticeLevel === 3 && memoryPracticeAllCorrect && !memorySaving && !saveFailed && (
                              <Text style={{ fontSize: 13, color: palette.muted, textAlign: "center" }}>
                                {activeMemoryReviewQueueIndex + 1 < activeMemoryReviewQueueCount
                                  ? "Finish to save your review and open the next verse."
                                  : "Finish to save your review and complete this set."}
                              </Text>
                            )}
                            {(!mobilePractice || memoryPracticeLevel > 1) && (
                              <View style={[styles.journalActions, phoneLayout && styles.phoneMemoryActions]}>
                                {memoryPracticeLevel > 1 && (
                                  <AppButton label="Repeat" variant="secondary" disabled={memorySaving} onPress={() => { setAnswersChecked(false); repeatMemoryPracticeStep(); }}
                                    style={[phoneLayout && styles.phoneMemoryActionButton, memoryDarkMode && styles.homeDarkResumeButton]}
                                    labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
                                )}
                                {memoryPracticeLevel > 1 && !memoryPracticeAllCorrect && (
                                  <AppButton label={memoryHintsVisible ? "Hide hints" : "Show hints"} variant="secondary" onPress={toggleHints}
                                    style={[phoneLayout && styles.phoneMemoryActionButton, memoryDarkMode && styles.homeDarkResumeButton]}
                                    labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
                                )}
                                {!mobilePractice && <AppButton label="Close" variant="secondary" disabled={memorySaving}
                                  onPress={reviewingSet ? stopMemoryReviewQueue : () => setActiveMemoryVerseId("")}
                                  style={[phoneLayout && styles.phoneMemoryActionButton, memoryDarkMode && styles.homeDarkResumeButton]}
                                  labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />}
                              </View>
                            )}
                          </View>
                        </View>
                      ) : meditating ? (
                        <View style={[styles.memoryMeditationBox, phoneLayout && styles.phoneMemoryMeditationBox, memoryDarkMode && styles.accountDarkInsetBox]}>
                          <View style={styles.memoryMeditationHeader}>
                            <View style={styles.journalTitleBlock}>
                              <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Meditate</Text>
                              <Text style={[styles.feedbackTitle, memoryDarkMode && styles.accountDarkTitle]}>{verse.reference}</Text>
                            </View>
                            <Pressable onPress={closeMemoryMeditation} style={[styles.checkinIconButton, memoryDarkMode && styles.homeDarkIconBubble]} accessibilityLabel="Close meditation">
                              <Ionicons name="close-outline" size={18} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                            </Pressable>
                          </View>
                          <Text style={[styles.memoryMeditationVerse, memoryDarkMode && styles.memoryDarkPracticeText]}>{verse.verseText}</Text>
                          <View style={[styles.memoryStepRow, memoryDarkMode && styles.accountDarkSegmentedRow]}>
                            {["Notice", "Reflect", "Pray", "Carry"].map((label, index) => (
                              <Pressable
                                key={label}
                                onPress={() => setMemoryMeditationStep(index)}
                                style={[styles.memoryMeditationStepButton, memoryMeditationStep === index && styles.activeMemoryStepButton]}
                              >
                                <Text style={[styles.memoryStepText, memoryDarkMode && styles.accountDarkMutedText, memoryMeditationStep === index && styles.activeMemoryStepText]}>{phoneLayout ? index + 1 : label}</Text>
                              </Pressable>
                            ))}
                          </View>
                          {memoryMeditationStep === 0 && (
                            <View style={styles.memoryMeditationPromptBox}>
                              <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>What word or phrase stands out today?</Text>
                              <TextInput
                                value={memoryMeditationPhrase}
                                onChangeText={setMemoryMeditationPhrase}
                                placeholder="A phrase I am holding..."
                                placeholderTextColor={memoryDarkMode ? "#8f8678" : colors.muted}
                                style={[styles.input, styles.memoryMeditationInput, phoneLayout && styles.phoneMemoryMeditationInput, memoryDarkMode && styles.accountDarkInput]}
                              />
                            </View>
                          )}
                          {memoryMeditationStep === 1 && (
                            <View style={styles.memoryMeditationPromptBox}>
                              <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>What does this show you about God, or invite you to trust or obey?</Text>
                              <TextInput
                                value={memoryMeditationReflection}
                                onChangeText={setMemoryMeditationReflection}
                                placeholder="This verse is showing me..."
                                placeholderTextColor={memoryDarkMode ? "#8f8678" : colors.muted}
                                multiline
                                style={[styles.input, styles.memoryMeditationTextarea, phoneLayout && styles.phoneMemoryMeditationInput, memoryDarkMode && styles.accountDarkInput]}
                              />
                            </View>
                          )}
                          {memoryMeditationStep === 2 && (
                            <View style={styles.memoryMeditationPromptBox}>
                              <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>Turn this verse into a short prayer.</Text>
                              <TextInput
                                value={memoryMeditationPrayer}
                                onChangeText={setMemoryMeditationPrayer}
                                placeholder="Lord, help me..."
                                placeholderTextColor={memoryDarkMode ? "#8f8678" : colors.muted}
                                multiline
                                style={[styles.input, styles.memoryMeditationTextarea, phoneLayout && styles.phoneMemoryMeditationInput, memoryDarkMode && styles.accountDarkInput]}
                              />
                            </View>
                          )}
                          {memoryMeditationStep === 3 && (
                            <View style={styles.memoryMeditationPromptBox}>
                              <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>What do you want to carry with you today?</Text>
                              <TextInput
                                value={memoryMeditationCarry}
                                onChangeText={setMemoryMeditationCarry}
                                placeholder="Today I want to carry..."
                                placeholderTextColor={memoryDarkMode ? "#8f8678" : colors.muted}
                                multiline
                                style={[styles.input, styles.memoryMeditationTextarea, phoneLayout && styles.phoneMemoryMeditationInput, memoryDarkMode && styles.accountDarkInput]}
                              />
                            </View>
                          )}
                          <View style={[styles.journalActions, phoneLayout && styles.phoneMemoryActions]}>
                            {memoryMeditationStep > 0 && (
                              <ResumeButton label="Back" icon="arrow-back-outline" onPress={() => setMemoryMeditationStep((step) => Math.max(0, step - 1))} style={[phoneLayout && styles.phoneMemoryActionButton, memoryDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneMemoryActionText, memoryDarkMode && styles.homeDarkResumeButtonText]} iconColor={memoryDarkMode ? "#d4a768" : undefined} />
                            )}
                            {memoryMeditationStep < 3 ? (
                              <ResumeButton label="Next" icon="arrow-forward-outline" onPress={() => setMemoryMeditationStep((step) => Math.min(3, step + 1))} style={[phoneLayout && styles.phoneMemoryActionButton, memoryDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneMemoryActionText, memoryDarkMode && styles.homeDarkResumeButtonText]} iconColor={memoryDarkMode ? "#d4a768" : undefined} />
                            ) : (
                              <ResumeButton label="Save meditation" icon="journal-outline" onPress={() => saveMemoryMeditation(verse)} variant="primary" style={phoneLayout && styles.phoneMemoryActionButton} labelStyle={phoneLayout && styles.phoneMemoryActionText} />
                            )}
                            <ResumeButton label="Close" icon="close-outline" onPress={closeMemoryMeditation} style={[phoneLayout && styles.phoneMemoryActionButton, memoryDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneMemoryActionText, memoryDarkMode && styles.homeDarkResumeButtonText]} iconColor={memoryDarkMode ? "#d4a768" : undefined} />
                          </View>
                        </View>
                      ) : (
                        <>
                          <Text style={[styles.memoryVerseText, phoneLayout && styles.phoneMemoryVerseText, inCollection && { maxWidth: 800 }, memoryDarkMode && styles.accountDarkText]}>{verse.verseText}</Text>
                          <EncryptionBadge mode="saved" record={verse} dark={memoryDarkMode} label="Encrypted note" />
                          {verse.hasPrivateNote && <Pressable accessibilityRole="button" onPress={props.onUnlockNotes}>
                            <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>Unlock to view note</Text>
                          </Pressable>}
                          {!!verse.note && <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>{verse.note}</Text>}
                          {collections.length > 0 && (
                            <View style={styles.memoryCollectionPillRow}>
                              {collections.map((collection: string) => (
                                <Text key={collection} style={[styles.memoryCollectionPill, memoryDarkMode && styles.memoryDarkCollectionPill]}>{collection}</Text>
                              ))}
                            </View>
                          )}
                          {historyOpen && <View style={[styles.memoryVerseHistoryBox, phoneLayout && styles.phoneMemoryVerseHistoryBox, memoryDarkMode && styles.accountDarkInsetBox]}>
                            <View style={[styles.memoryVerseProgressBox, memoryDarkMode && styles.accountDarkSection]}>
                              <Ionicons name="trending-up-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                              <View style={styles.memoryHistoryTextBlock}>
                                <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>{memoryVerseProgressMessage(verse)}</Text>
                                <Text style={[styles.memoryVerseHistoryEventText, memoryDarkMode && styles.accountDarkMutedText]}>{memoryVerseProgressDetail(verse)}</Text>
                              </View>
                            </View>
                            <View style={styles.memoryVerseHistoryStats}>
                              <View style={styles.memoryVerseHistoryStat}>
                                <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Reviews</Text>
                                <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>{verse.reviewCount || 0}</Text>
                              </View>
                              <View style={styles.memoryVerseHistoryStat}>
                                <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Last reviewed</Text>
                                <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>{verse.lastReviewedAt ? formatMemoryHistoryDate(verse.lastReviewedAt) : "Not yet"}</Text>
                              </View>
                              <View style={styles.memoryVerseHistoryStat}>
                                <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Added</Text>
                                <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>{formatMemoryHistoryDate(verse.createdAt)}</Text>
                              </View>
                            </View>
                            {verseHistory.length > 0 && (
                              <View style={styles.memoryVerseHistoryEvents}>
                                {verseHistory.map((item: any) => (
                                  <View key={item._id} style={styles.memoryVerseHistoryEvent}>
                                    <Ionicons name={memoryHistoryEventIcon(item.event) as any} size={14} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                                    <Text style={[styles.muted, styles.memoryVerseHistoryEventText, memoryDarkMode && styles.accountDarkMutedText]}>
                                      {memoryHistoryEventLabel(item.event, item.practiceLevel)} - {formatMemoryHistoryDate(item.createdAt)}
                                    </Text>
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>}
                          <View style={[styles.journalActions, phoneLayout && styles.phoneMemoryActions, phoneLayout && styles.phoneMemoryPrimaryActions]}>
                            {!verse.archivedAt && <ResumeButton label={phoneLayout && isMemoryVerseDue(verse) ? "Review now" : "Practice"} icon="school-outline" onPress={() => startMemoryPractice(verse)} variant={phoneLayout || inCollection ? "primary" : "default"} style={phoneLayout && styles.phoneMemoryPracticeButton} labelStyle={phoneLayout && styles.phoneMemoryActionText} iconColor="#fff" />}
                            <ResumeButton
                              label="Meditate"
                              icon="leaf-outline"
                              onPress={() => startMemoryMeditation(verse)}
                              style={[phoneLayout && styles.phoneMemoryMeditateButton, memoryDarkMode && styles.homeDarkResumeButton]}
                              labelStyle={[phoneLayout && styles.phoneMemoryActionText, memoryDarkMode && styles.homeDarkResumeButtonText]}
                              iconColor={memoryDarkMode ? "#d4a768" : undefined}
                            />
                            {phoneLayout || inCollection ? (
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={moreOpen ? "Hide memory verse options" : "Show memory verse options"}
                                onPress={() => setMemoryMoreVerseId((current) => current === verseId ? "" : verseId)}
                                aria-expanded={moreOpen}
                                style={[styles.phoneMemoryMoreButton, memoryDarkMode && styles.homeDarkResumeButton, !phoneLayout && { width: "auto", paddingHorizontal: 12, flexDirection: "row", gap: 6, marginTop: 0 }]}
                              >
                                <Ionicons name="ellipsis-horizontal" size={18} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                {!phoneLayout && <Text style={{ color: accent, fontWeight: "600" }}>More</Text>}
                              </Pressable>
                            ) : (
                              <>
                                <ResumeButton
                                  label={historyOpen ? "Hide history" : "History"}
                                  icon="time-outline"
                                  onPress={() => setHistoryMemoryVerseId((current) => current === verseId ? "" : verseId)}
                                  style={memoryDarkMode && styles.homeDarkResumeButton}
                                  labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText}
                                  iconColor={memoryDarkMode ? "#d4a768" : undefined}
                                />
                                {!verse.archivedAt && <ResumeButton
                                  label={reviewOpen ? "Hide review" : "Change review"}
                                  icon="calendar-outline"
                                  onPress={() => setReviewScheduleVerseId((current) => current === verseId ? "" : verseId)}
                                  style={memoryDarkMode && styles.homeDarkResumeButton}
                                  labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText}
                                  iconColor={memoryDarkMode ? "#d4a768" : undefined}
                                />}
                                <ResumeButton
                                  label={collectionOpen ? "Hide collections" : "Collections"}
                                  icon="albums-outline"
                                  onPress={() => {
                                    setCollectionMemoryVerseId((current) => current === verseId ? "" : verseId);
                                    setMemoryCollectionDraft("");
                                  }}
                                  style={memoryDarkMode && styles.homeDarkResumeButton}
                                  labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText}
                                  iconColor={memoryDarkMode ? "#d4a768" : undefined}
                                />
                                <ResumeButton
                                  label={verse.archivedAt ? "Restore" : "Archive"}
                                  icon={verse.archivedAt ? "refresh-outline" : "archive-outline"}
                                  onPress={() => verse.archivedAt ? restoreArchivedMemoryVerse(verse) : requestMemoryVerseAction(verse, "archive")}
                                  style={memoryDarkMode && styles.homeDarkResumeButton}
                                  labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText}
                                  iconColor={memoryDarkMode ? "#d4a768" : undefined}
                                />
                                <ResumeButton
                                  label="Remove"
                                  icon="trash-outline"
                                  onPress={() => requestMemoryVerseAction(verse, "remove")}
                                  style={memoryDarkMode && styles.homeDarkResumeButton}
                                  labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText}
                                  iconColor={memoryDarkMode ? "#d4a768" : undefined}
                                />
                              </>
                            )}
                          </View>
                          {(phoneLayout || inCollection) && moreOpen && (
                            <View style={[styles.phoneMemoryMoreMenu, !phoneLayout && { flexDirection: "row", flexWrap: "wrap", gap: 12 }, memoryDarkMode && styles.accountDarkInsetBox]}>
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                  setHistoryMemoryVerseId((current) => current === verseId ? "" : verseId);
                                  setMemoryMoreVerseId("");
                                }}
                                style={styles.phoneMemoryMoreMenuItem}
                              >
                                <Ionicons name="time-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>{historyOpen ? "Hide history" : "View history"}</Text>
                              </Pressable>
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                  setMemoryMoreVerseId("");
                                  verse.archivedAt ? restoreArchivedMemoryVerse(verse) : requestMemoryVerseAction(verse, "archive");
                                }}
                                style={styles.phoneMemoryMoreMenuItem}
                              >
                                <Ionicons name={verse.archivedAt ? "refresh-outline" : "archive-outline"} size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>{verse.archivedAt ? "Restore to reviews" : "Archive from reviews"}</Text>
                              </Pressable>
                              {!verse.archivedAt && <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                  setReviewScheduleVerseId((current) => current === verseId ? "" : verseId);
                                  setMemoryMoreVerseId("");
                                }}
                                style={styles.phoneMemoryMoreMenuItem}
                              >
                                <Ionicons name="calendar-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>{reviewOpen ? "Hide review" : "Change review date"}</Text>
                              </Pressable>}
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                  setCollectionMemoryVerseId((current) => current === verseId ? "" : verseId);
                                  setMemoryCollectionDraft("");
                                  setMemoryMoreVerseId("");
                                }}
                                style={styles.phoneMemoryMoreMenuItem}
                              >
                                <Ionicons name="albums-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>{collectionOpen ? "Hide collections" : "Collections"}</Text>
                              </Pressable>
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                  setMemoryMoreVerseId("");
                                  requestMemoryVerseAction(verse, "remove");
                                }}
                                style={styles.phoneMemoryMoreMenuItem}
                              >
                                <Ionicons name="trash-outline" size={16} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                <Text style={[styles.phoneMemoryMoreMenuText, memoryDarkMode && styles.homeDarkResumeButtonText]}>Remove permanently</Text>
                              </Pressable>
                            </View>
                          )}
                          {collectionOpen && (
                            <View style={[styles.memoryCollectionManageBox, memoryDarkMode && styles.accountDarkInsetBox]}>
                              <View style={styles.reviewScheduleHeader}>
                                <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Collections</Text>
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel="Close collections"
                                  onPress={() => {
                                    setCollectionMemoryVerseId("");
                                    setMemoryCollectionDraft("");
                                  }}
                                  style={[styles.reviewScheduleCloseButton, memoryDarkMode && styles.homeDarkIconBubble]}
                                >
                                  <Ionicons name="close-outline" size={17} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                </Pressable>
                              </View>
                              {collections.length > 0 ? (
                                <View style={styles.memoryCollectionPillRow}>
                                  {collections.map((collection: string) => (
                                    <Pressable
                                      key={collection}
                                      accessibilityRole="button"
                                      onPress={() => removeMemoryVerseCollection(verse, collection)}
                                      style={[styles.memoryCollectionEditablePill, memoryDarkMode && styles.memoryDarkCollectionPill]}
                                    >
                                      <Text style={[styles.memoryCollectionEditableText, memoryDarkMode && styles.accountDarkText]}>{collection}</Text>
                                      <Ionicons name="close-outline" size={13} color={memoryDarkMode ? "#bbb8b4" : colors.oliveDark} />
                                    </Pressable>
                                  ))}
                                </View>
                              ) : (
                                <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>Add this verse to a theme like Identity, Prayer, Hope, or Courage.</Text>
                              )}
                              <View style={styles.memoryCollectionInputRow}>
                                <TextInput
                                  value={memoryCollectionDraft}
                                  onChangeText={setMemoryCollectionDraft}
                                  placeholder="New collection"
                                  placeholderTextColor={memoryDarkMode ? "#8f8678" : undefined}
                                  style={[styles.input, styles.memoryCollectionInput, memoryDarkMode && styles.accountDarkInput]}
                                />
                                <Pressable
                                  accessibilityRole="button"
                                  onPress={() => addMemoryVerseCollection(verse)}
                                  style={styles.memoryCollectionAddButton}
                                >
                                  <Text style={styles.phoneMemoryPrimaryReviewText}>Add</Text>
                                </Pressable>
                              </View>
                              {memoryCollectionOptions.some((collection) => !collections.includes(collection.name)) && (
                                <View style={styles.memoryCollectionPillRow}>
                                  {memoryCollectionOptions
                                    .filter((collection) => !collections.includes(collection.name))
                                    .slice(0, 6)
                                    .map((collection) => (
                                      <Pressable
                                        key={collection.name}
                                        accessibilityRole="button"
                                        onPress={() => saveMemoryVerseCollections(verse, [...collections, collection.name])}
                                        style={[styles.memoryCollectionSuggestionPill, memoryDarkMode && styles.printDarkOptionChip]}
                                      >
                                        <Text style={[styles.filterText, memoryDarkMode && styles.accountDarkMutedText]}>{collection.name}</Text>
                                      </Pressable>
                                    ))}
                                </View>
                              )}
                            </View>
                          )}
                          {reviewOpen && !verse.archivedAt && (
                            <View style={[styles.reviewScheduleBox, memoryDarkMode && styles.accountDarkInsetBox]}>
                              <View style={styles.reviewScheduleHeader}>
                                <Text style={[styles.memoryDiscoverLabel, memoryDarkMode && styles.studyDarkAccentText]}>Review schedule</Text>
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel="Close review schedule"
                                  onPress={() => {
                                    setReviewScheduleVerseId("");
                                    setExpandedReviewOptionsVerseId("");
                                  }}
                                  style={[styles.reviewScheduleCloseButton, memoryDarkMode && styles.homeDarkIconBubble]}
                                >
                                  <Ionicons name="close-outline" size={17} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                                </Pressable>
                              </View>
                              <View style={styles.filterRow}>
                                {COMMON_MEMORY_REVIEW_OPTIONS.map((option) => (
                                  <Pressable
                                    key={option.id}
                                    onPress={() => requestReviewScheduleChange([verse], option.id)}
                                    style={[styles.filterChip, memoryDarkMode && styles.printDarkOptionChip, selectedReviewPreset === option.id && styles.activeFilterChip]}
                                  >
                                    <Text style={[styles.filterText, memoryDarkMode && styles.accountDarkMutedText, selectedReviewPreset === option.id && styles.activeFilterText]}>{option.label}</Text>
                                  </Pressable>
                                ))}
                              </View>
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => setExpandedReviewOptionsVerseId((current) => current === verseId ? "" : verseId)}
                                style={styles.memoryMoreReviewOptionsButton}
                              >
                                <Text style={[styles.memoryBrowseClearText, memoryDarkMode && styles.studyDarkAccentText]}>
                                  {expandedReviewOptionsVerseId === verseId ? "Hide review options" : "More review options"}
                                </Text>
                                <Ionicons name={expandedReviewOptionsVerseId === verseId ? "chevron-up-outline" : "chevron-down-outline"} size={15} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                              </Pressable>
                              {expandedReviewOptionsVerseId === verseId && (
                                <View style={styles.filterRow}>
                                  {MORE_MEMORY_REVIEW_OPTIONS.map((option) => (
                                    <Pressable
                                      key={option.id}
                                      onPress={() => requestReviewScheduleChange([verse], option.id)}
                                      style={[styles.filterChip, memoryDarkMode && styles.printDarkOptionChip, selectedReviewPreset === option.id && styles.activeFilterChip]}
                                    >
                                      <Text style={[styles.filterText, memoryDarkMode && styles.accountDarkMutedText, selectedReviewPreset === option.id && styles.activeFilterText]}>{option.label}</Text>
                                    </Pressable>
                                  ))}
                                </View>
                              )}
                            </View>
                          )}
                        </>
                      )}
                        </>
                      )}
                    </View>
                  );
                })}
              </View>
            );})}
            {memoryView === "archive" && visibleMemorySections.length === 0 && (
              <View style={[styles.emptyJournalBox, memoryDarkMode && styles.accountDarkSection]}>
                <Ionicons name="archive-outline" size={24} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                <Text style={[styles.emptyJournalTitle, memoryDarkMode && styles.accountDarkTitle]}>No archived verses</Text>
                <Text style={[styles.emptyJournalText, memoryDarkMode && styles.accountDarkMutedText]}>Verses you archive will appear here and can be restored later.</Text>
              </View>
            )}
            {memoryView === "browse" && !memoryCollectionsHome && visibleMemorySections.length === 0 && (
              <View style={[styles.emptyJournalBox, memoryDarkMode && styles.accountDarkSection]}>
                <Ionicons name="search-outline" size={24} color={memoryDarkMode ? "#d4a768" : colors.coral} />
                <Text style={[styles.emptyJournalTitle, memoryDarkMode && styles.accountDarkTitle]}>No saved verses found</Text>
                {!collectionSavedCount ? (
                  <Text style={[styles.emptyJournalText, memoryDarkMode && styles.accountDarkMutedText]}>Use Add verses to get started.</Text>
                ) : (
                  <AppButton label="Clear search and filters" variant="secondary" onPress={clearSearchAndFilters} />
                )}
              </View>
            )}
            {memoryView === "archive" && visibleMemorySections.length === 0 && (
              <View style={[styles.emptyJournalBox, memoryDarkMode && styles.accountDarkSection]}>
                <Text style={[styles.emptyJournalTitle, memoryDarkMode && styles.accountDarkTitle]}>
                  {memorySearch.trim() ? "No archived verses match your search" : "No archived verses yet"}
                </Text>
                {!!memorySearch.trim() && <AppButton label="Clear archive search" variant="secondary" onPress={() => setMemorySearch("")} />}
              </View>
            )}
          </View>
        )}
        {props.showSeasonalMemory && !phoneMemoryFocusMode && !reorderMode && memoryCollectionsHome && (memoryView === "browse" || !memoryVerses?.length) && (
          <SeasonalMemory onDismiss={props.dismissSeasonalMemory} initial={props.memorySeason} suggested={props.suggestedMemorySeason}
            translation={props.bibleTranslation} dark={memoryDarkMode} verses={memoryVerses}
            collections={memoryCollectionOptions} onSave={props.saveSeasonalMemory}
            onOpen={name => {
              clearMemoryBrowseFilters();
              setMemorySearch("");
              setMemoryView("browse");
              setMemoryCollectionFilter(name);
              setMemoryCollectionsHome(false);
            }} />
        )}
      </Card>
      <MemoryDialog visible={!!(collectionMenuName || renameCollectionFrom || deleteCollectionName)}
        label={deleteCollectionName ? "Delete collection" : renameCollectionFrom ? "Rename collection" : "Collection options"}
        dark={memoryDarkMode} onClose={closeCollectionDialog}>
        {deleteCollectionName ? (
          <>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.memoryBookCollectionScroll} contentContainerStyle={[styles.memoryBookCollectionContent, phoneLayout && { gap: 8 }]}>
              <Text style={[styles.printOptionsTitle, memoryDarkMode && styles.accountDarkTitle]}>Delete “{deleteCollectionName}”?</Text>
              <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>
                {collectionVersesToDelete.length} verse{collectionVersesToDelete.length === 1 ? "" : "s"} in this collection, including any archived verses. Choose what happens to them.
              </Text>
              <Pressable accessibilityRole="radio" aria-checked={deleteCollectionMode === "keep-verses"} disabled={deletingCollection} onPress={() => setDeleteCollectionMode("keep-verses")} style={[styles.memoryCollectionDeleteOption, deleteCollectionMode === "keep-verses" && styles.memoryCollectionDeleteOptionSelected, memoryDarkMode && styles.accountDarkInsetBox]}>
                <Ionicons name={deleteCollectionMode === "keep-verses" ? "radio-button-on" : "radio-button-off"} size={21} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                <View style={styles.memoryCollectionDeleteOptionText}>
                  <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>Keep all verses</Text>
                  <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>Remove this collection only. Every verse, note, and review history stays in Memory.</Text>
                </View>
              </Pressable>
              {exclusiveCollectionVerses.length > 0 && <Pressable accessibilityRole="radio" aria-checked={deleteCollectionMode === "delete-exclusive-verses"} disabled={deletingCollection} onPress={() => setDeleteCollectionMode("delete-exclusive-verses")} style={[styles.memoryCollectionDeleteOption, deleteCollectionMode === "delete-exclusive-verses" && styles.memoryCollectionDeleteOptionSelected, memoryDarkMode && styles.accountDarkInsetBox]}>
                <Ionicons name={deleteCollectionMode === "delete-exclusive-verses" ? "radio-button-on" : "radio-button-off"} size={21} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
                <View style={styles.memoryCollectionDeleteOptionText}>
                  <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>Delete verses only in this collection</Text>
                  <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>
                    Permanently delete {exclusiveCollectionVerses.length} verse{exclusiveCollectionVerses.length === 1 ? "" : "s"} found nowhere else, with their notes and Memory history. {collectionVersesToDelete.length - exclusiveCollectionVerses.length} shared verse{collectionVersesToDelete.length - exclusiveCollectionVerses.length === 1 ? "" : "s"} will stay saved in other collections.
                  </Text>
                </View>
              </Pressable>}
              {!!deleteCollectionError && <Text accessibilityRole="alert" style={styles.memoryCollectionFormError}>{deleteCollectionError}</Text>}
            </ScrollView>
            <View style={[styles.printOptionsActions, phoneLayout && styles.phoneMemoryVerseActionButtons]}>
              <AppButton label="Cancel" variant="secondary" onPress={() => setDeleteCollectionName("")} disabled={deletingCollection} style={[phoneLayout && styles.memoryCollectionDeletePhoneButton, memoryDarkMode && styles.homeDarkResumeButton]} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
              <AppButton label={deletingCollection ? "Deleting..." : deleteCollectionMode === "keep-verses" ? "Delete collection" : "Delete collection and verses"} onPress={confirmCollectionDelete} disabled={deletingCollection} style={[styles.memoryCollectionDeleteButton, phoneLayout && styles.memoryCollectionDeletePhoneButton]} />
            </View>
          </>
        ) : renameCollectionFrom ? (
          <>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.memoryBookCollectionScroll} contentContainerStyle={styles.memoryBookCollectionContent}>
              <Text style={[styles.printOptionsTitle, memoryDarkMode && styles.accountDarkTitle]}>Rename collection</Text>
              <Text style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>This changes the collection name for all its verses, including any in Archive.</Text>
              <TextInput
                accessibilityLabel="New collection name"
                autoFocus
                value={renameCollectionDraft}
                onChangeText={(value) => { setRenameCollectionDraft(value); setRenameCollectionError(""); }}
                maxLength={40}
                onSubmitEditing={confirmCollectionRename}
                style={[styles.input, memoryDarkMode && styles.accountDarkInput]}
              />
              {!!renameCollectionError && <Text accessibilityRole="alert" style={[styles.muted, memoryDarkMode && styles.accountDarkMutedText]}>{renameCollectionError}</Text>}
            </ScrollView>
            <View style={[styles.printOptionsActions, phoneLayout && styles.phoneMemoryVerseActionButtons]}>
              <AppButton label="Cancel" variant="secondary" onPress={() => setRenameCollectionFrom("")} disabled={renamingCollection} style={memoryDarkMode && styles.homeDarkResumeButton} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
              <AppButton label={renamingCollection ? "Saving..." : "Save name"} onPress={confirmCollectionRename} disabled={renamingCollection} />
            </View>
          </>
        ) : (
          <>
            <ScrollView style={styles.memoryBookCollectionScroll} contentContainerStyle={styles.memoryBookCollectionContent}>
              <Text style={[styles.printOptionsTitle, memoryDarkMode && styles.accountDarkTitle]}>{collectionMenuName}</Text>
              <AppButton label="Rename collection" onPress={() => {
                const name = collectionMenuName;
                setCollectionMenuName("");
                setRenameCollectionFrom(name);
                setRenameCollectionDraft(name);
                setRenameCollectionError("");
              }} />
              <AppButton label="Delete collection" variant="secondary" onPress={() => {
                const name = collectionMenuName;
                setCollectionMenuName("");
                setDeleteCollectionName(name);
                setDeleteCollectionMode("keep-verses");
                setDeleteCollectionError("");
              }} style={memoryDarkMode && styles.homeDarkResumeButton} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
            </ScrollView>
            <AppButton label="Cancel" variant="secondary" onPress={() => setCollectionMenuName("")} style={memoryDarkMode && styles.homeDarkResumeButton} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
          </>
        )}
      </MemoryDialog>
      <MemoryDialog label="Shared memory verse review warning" visible={!!pendingSharedReview} dark={memoryDarkMode} onClose={() => setPendingSharedReview(null)}>
        <ScrollView style={styles.memoryBookCollectionScroll} contentContainerStyle={styles.memoryBookCollectionContent}>
          <Text style={[styles.printOptionsTitle, memoryDarkMode && styles.accountDarkTitle]}>This changes the verse everywhere</Text>
          <Text style={[styles.helpIntro, memoryDarkMode && styles.accountDarkMutedText]}>
            {pendingSharedReview?.bulk
              ? `${pendingSharedReview.verses.filter((verse: any) => getMemoryVerseCollections(verse).length > 1).length} of the selected verses belong to multiple collections. Their review dates will change in every collection where they appear.`
              : `${pendingSharedReview?.verses[0]?.reference || "This verse"} belongs to ${getMemoryVerseCollections(pendingSharedReview?.verses[0]).join(", ")}. Changing its review date here changes it in those collections too.`}
          </Text>
          <Pressable accessibilityRole="checkbox" aria-checked={rememberSharedReviewWarning} onPress={() => setRememberSharedReviewWarning((current) => !current)} style={styles.memorySharedReviewRememberRow}>
            <Ionicons name={rememberSharedReviewWarning ? "checkbox-outline" : "square-outline"} size={23} color={memoryDarkMode ? "#d4a768" : colors.oliveDark} />
            <Text style={[styles.bodyStrong, memoryDarkMode && styles.accountDarkText]}>Don’t show this again</Text>
          </Pressable>
        </ScrollView>
        <View style={styles.printOptionsActions}>
          <AppButton label="Cancel" variant="secondary" onPress={() => setPendingSharedReview(null)} style={memoryDarkMode && styles.homeDarkResumeButton} labelStyle={memoryDarkMode && styles.homeDarkResumeButtonText} />
          <AppButton label="Change review timing" onPress={confirmSharedReviewChange} />
        </View>
      </MemoryDialog>
    </View>

  );
}
