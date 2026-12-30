import {useState, useEffect, useRef} from "react";
import {ReaderPanels,useReading,type Panel} from "./ReaderPanels";
import { Pressable, Text, View, useWindowDimensions } from "react-native";

import { Card } from "@/components/ui";
import { BibleReaderControls } from "@/components/BibleReaderControls";
import { BibleReaderNavigator } from "@/components/BibleReaderNavigator";
import { BibleReaderPassage } from "@/components/BibleReaderPassage";
import { BibleSearchPanel } from "@/components/BibleSearchPanel";
import { expandPlanReadingReferences } from "@/data/biblePassage";

export function BibleTab({
  styles,
  onHelp,
  compactLayout,
  phoneLayout,
  bibleDarkMode: appDark, readerProfile, focus, setFocus, onKeyword,
  relatedPassageReference,
  relatedPlanDay,
  relatedFromHome,
  relatedPassageFocused,
  onToggleRelatedPassage,
  onReturnToPlan,
  readerNavCollapsed,
  translations,
  bibleTranslation,
  readBibleChapterCount,
  readBibleChapters,
  currentBookReadChapterCount,
  bibleBookmarks,
  bibleReaderHistory,
  readerHistoryCollapsed,
  bookmarksCollapsed,
  bookmarksExpanded,
  bookmarkNotesOnly,
  bookmarkSearch,
  visibleBibleBookmarks,
  filteredBibleBookmarks,
  activeBookmarkNoteId,
  bookmarkNoteDraft,
  readerBook,
  readerChapter,
  readerMatchesActiveBibleReadingPlanDay,
  activeBibleReadingPlan,
  activeBibleReadingPlanToday,
  activeBibleReadingPlanTodayLabel,
  activeBibleReadingPlanDoneToday,
  activeBibleReadingPlanDoneTodayLabel,
  activeBibleReadingPlanCompletedCount,
  activeBibleReadingPlanComplete,
  activeBibleReadingPlanOpen,
  biblePlanStatus,
  otherActiveBibleReadingPlans,
  onOpenPlansTab,
  onOpenActivePlanReading,
  onOpenFollowedPlanReading,
  onToggleReaderNavCollapsed,
  onSelectTranslation,
  onToggleHistoryCollapsed,
  onClearHistory,
  onOpenHistoryItem,
  onToggleBookmarksCollapsed,
  onBookmarkSearchChange,
  onToggleBookmarkNotesOnly,
  onOpenBookmark,
  onOpenBookmarkNote,
  onRemoveBookmark,
  onBookmarkNoteDraftChange,
  onSaveBookmarkNote,
  onDeleteBookmarkNote,
  onCancelBookmarkNote,
  onToggleBookmarksExpanded,
  onSelectChapter,
  onClearReadBook,
  bibleSearchCollapsed,
  bibleSearchQuery,
  bibleSearchScope,
  bibleSearchMode,
  bibleSearchBook,
  bibleSearchBookOptions,
  bibleSearchBookMenuOpen,
  bibleSearchCriteriaOpen,
  bibleSearchTranslation,
  bibleSearchStatus,
  bibleSearchHasMore,
  bibleSearchLoadingMore,
  bibleSearchDuration,
  bibleSearchActiveQuery,
  bibleSearchSections,
  onToggleBibleSearchCollapsed,
  onBibleSearchQueryChange,
  onRunBibleSearch,
  onLoadMoreBibleSearch,
  onClearBibleSearch,
  onToggleBibleSearchCriteria,
  onSelectBibleSearchScope,
  onSelectBibleSearchMode,
  onToggleBibleSearchBookMenu,
  onSelectBibleSearchBook,
  onBibleSearchSummaryLayout,
  renderBibleSearchResultActions,
  readerStudyReference,
  readerChapterDraft,
  readerChapterCount,
  planReadingLabel,
  selectedReaderVerses,
  highlightServiceAvailable,
  verseHighlightColors,
  currentChapterRead,
  currentChapterBookmarked,
  readerIconTooltip,
  onStudyReaderChapter,
  onClearReaderSelection,
  onHighlightSelection,
  onMoveReaderChapter,
  onChapterDraftChange,
  onCommitChapter,
  onToggleChapterRead,
  onBookmarkChapter,
  onClearReadingProgress,
  readerIconHoverProps,
  hideReaderTooltip,
  readerPassage,
  readerStatus,
  readerMemoryStatus,
  showCollectionTip,
  activeReaderActionVerse,
  readerMemoryVerseKeys,
  activeReadingPlanDay,
  activeReadingPlanName,
  activeReadingPlanDayCount,
  activeReadingPlanDayCompleted,
  planGuidanceStatus,
  onRetryPlanGuidance,
  devotionalTextSize,
  onDevotionalTextSizeChange,
  onAcknowledgeCareNote,
  shouldShowCareNote,
  planReadingMode,
  planReadingCanMovePrevious,
  planReadingCanMoveNext,
  planReadingChunkLabel,
  planReadingNote,
  planReadingFullChapter,
  onMarkActiveReadingPlanDayComplete,
  onExitPlanReading,
  onOpenRelatedPassage,
  currentSelectionBookmarked,
  currentSelectionBookmark,
  selectedReaderVersesAlreadyInMemory,
  onPassageLayout,
  onVerseLayout,
  onToggleVerse,
  onBookmarkSelection,
  onOpenNote,
  onPrintWorksheet,
  onSaveMemory,
  isVerseBookmarked,
  isVerseNoted
}: any) {
  const { height } = useWindowDimensions();
  // Navigation is session-only. Never copy the visit stack into synced history.
  const trail = useRef({ items: [] as string[], index: -1 });
  const destinations = useRef<string[]>([]);
  const location = readerBook + " " + readerChapter;
  useEffect(() => {
    destinations.current = [];
    trail.current = { items: [], index: -1 };
  }, [readerProfile]);
  useEffect(() => {
    if (planReadingMode || relatedPassageReference) return;
    const route = trail.current;
    if (route.items[route.index] === location) return;
    route.items.splice(route.index + 1, route.items.length, location);
    destinations.current.splice(route.index + 1, destinations.current.length, location);
    if (route.items.length > 50) {
      route.items.shift();
      destinations.current.shift();
    }
    route.index = route.items.length - 1;
  }, [location, planReadingMode, relatedPassageReference, readerProfile]);
  useEffect(() => {
    const route = trail.current;
    if (!planReadingMode && !relatedPassageReference && route.items[route.index] === location) {
      const first = selectedReaderVerses[0],
        last = selectedReaderVerses.at(-1);
      destinations.current[route.index] = first
        ? location +
          ":" +
          first +
          (last > first && last - first + 1 === selectedReaderVerses.length ? "-" + last : "")
        : location;
    }
  }, [location, selectedReaderVerses, planReadingMode, relatedPassageReference]);
  function travel(direction: number) {
    const route = trail.current;
    const target = route.index + direction;
    if (!route.items[target]) return;
    route.index = target;
    onKeyword(destinations.current[target] || route.items[target]);
  }
  const [panel, setPanel] = useState<Panel>("");
  const reading = useReading(readerProfile, phoneLayout, appDark);
  const bibleDarkMode = reading.dark;
  useEffect(() => {
    if (!focus || typeof document === "undefined") return;
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocus(false);
    };
    document.addEventListener("keydown", exit);
    return () => document.removeEventListener("keydown", exit);
  }, [focus, setFocus]);
  const displayedReaderReference = (planReadingMode || relatedPassageFocused) && readerPassage?.reference ? readerPassage.reference : readerStudyReference;
  const linkedChunk = relatedPassageReference ? expandPlanReadingReferences(relatedPassageReference)[0] : undefined;
  const linkedVerseRange = !!(linkedChunk?.startVerse || linkedChunk?.endVerse);

  return (
    <View style={[styles.bibleReaderLayout, compactLayout && styles.stackedLayout]}>
      {panel && (
        <ReaderPanels
          key={panel}
          panel={panel}
          close={() => setPanel("")}
          reading={reading}
          book={readerBook}
          chapter={readerChapter}
          read={readBibleChapters}
          translation={bibleTranslation}
          translations={translations}
          selectTranslation={onSelectTranslation}
          history={bibleReaderHistory}
          openRecent={onOpenHistoryItem}
          openLibrary={() => {
            if (readerNavCollapsed) onToggleReaderNavCollapsed();
          }}
          onKeyword={onKeyword}
        />
      )}
      {!focus && !readerNavCollapsed && <BibleReaderNavigator
        styles={styles}
        darkMode={bibleDarkMode}
        phoneLayout={phoneLayout}
        compactLayout={compactLayout}
        collapsed={readerNavCollapsed}
        readChapterCount={readBibleChapterCount}
        readChapters={readBibleChapters}
        bookmarks={bibleBookmarks}
        history={bibleReaderHistory}
        historyCollapsed={readerHistoryCollapsed}
        bookmarksCollapsed={bookmarksCollapsed}
        bookmarksExpanded={bookmarksExpanded}
        bookmarkNotesOnly={bookmarkNotesOnly}
        bookmarkSearch={bookmarkSearch}
        visibleBookmarks={visibleBibleBookmarks}
        filteredBookmarksCount={filteredBibleBookmarks.length}
        activeBookmarkNoteId={activeBookmarkNoteId}
        bookmarkNoteDraft={bookmarkNoteDraft}
        readerBook={readerBook}
        readerChapter={readerChapter}
        activeBibleReadingPlan={activeBibleReadingPlan}
        activeBibleReadingPlanToday={activeBibleReadingPlanToday}
        activeBibleReadingPlanTodayLabel={activeBibleReadingPlanTodayLabel}
        activeBibleReadingPlanDoneToday={activeBibleReadingPlanDoneToday}
        activeBibleReadingPlanDoneTodayLabel={activeBibleReadingPlanDoneTodayLabel}
        activeBibleReadingPlanCompletedCount={activeBibleReadingPlanCompletedCount}
        activeBibleReadingPlanComplete={activeBibleReadingPlanComplete}
        activeBibleReadingPlanOpen={activeBibleReadingPlanOpen}
        biblePlanStatus={biblePlanStatus}
        otherActiveBibleReadingPlans={otherActiveBibleReadingPlans}
        onOpenPlansTab={onOpenPlansTab}
        onOpenActivePlanReading={onOpenActivePlanReading}
        onOpenFollowedPlanReading={onOpenFollowedPlanReading}
        onToggleCollapsed={onToggleReaderNavCollapsed}
        onToggleHistoryCollapsed={onToggleHistoryCollapsed}
        onClearHistory={()=>{trail.current={items:[location],index:0};destinations.current=[location];onClearHistory()}}
        onOpenHistoryItem={onOpenHistoryItem}
        onToggleBookmarksCollapsed={onToggleBookmarksCollapsed}
        onBookmarkSearchChange={onBookmarkSearchChange}
        onToggleBookmarkNotesOnly={onToggleBookmarkNotesOnly}
        onOpenBookmark={onOpenBookmark}
        onOpenBookmarkNote={onOpenBookmarkNote}
        onRemoveBookmark={onRemoveBookmark}
        onBookmarkNoteDraftChange={onBookmarkNoteDraftChange}
        onSaveBookmarkNote={onSaveBookmarkNote}
        onDeleteBookmarkNote={onDeleteBookmarkNote}
        onCancelBookmarkNote={onCancelBookmarkNote}
        onToggleBookmarksExpanded={onToggleBookmarksExpanded}
        onSelectChapter={onSelectChapter}
        onClearReadBook={onClearReadBook}
      />}

      <Card style={[styles.bibleReaderContentCard, compactLayout && styles.fluidCard, bibleDarkMode && styles.accountDarkMainCard,{backgroundColor:reading.palette.surface,borderColor:reading.palette.line,paddingHorizontal:phoneLayout?14:30,paddingTop:phoneLayout?8:16,gap:phoneLayout?10:16},focus&&{borderRadius:0,borderWidth:0,minHeight:height}]}>
        {!!relatedPassageReference && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 14, marginBottom: 14, borderWidth: 1, borderRadius: 12, borderColor: bibleDarkMode ? "#735a3a" : "#c7d8e3", backgroundColor: bibleDarkMode ? "#292727" : "#f7f9fb" }}>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Text style={{ color: bibleDarkMode ? "#d5a45f" : "#8d5528", fontSize: 12, fontWeight: "700", letterSpacing: 0.5 }}>{relatedFromHome ? "SEASONAL READING" : "GO DEEPER"} · {relatedPassageReference}</Text>
              <Text style={{ color: bibleDarkMode ? "#c4beb8" : "#53677e", marginTop: 4 }}>{relatedPassageFocused ? "Showing the linked verses. Tap a verse to bookmark, highlight, add notes, or study it." : "Showing the whole chapter for context. Tap a verse to bookmark, highlight, add notes, or study it."}</Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {linkedVerseRange && <Pressable accessibilityRole="button" accessibilityLabel={relatedPassageFocused ? "Read whole chapter for context" : "Show linked verses"} onPress={onToggleRelatedPassage} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 9, borderColor: bibleDarkMode ? "#735a3a" : "#c7d8e3" }}>
                <Text style={{ color: bibleDarkMode ? "#d5a45f" : "#285679", fontWeight: "700" }}>{relatedPassageFocused ? "Read whole chapter" : "Show linked verses"}</Text>
              </Pressable>}
              <Pressable accessibilityRole="button" accessibilityLabel={relatedFromHome ? "Back to Home" : `Back to plan Day ${relatedPlanDay}`} onPress={onReturnToPlan} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 9, borderColor: bibleDarkMode ? "#735a3a" : "#c7d8e3" }}>
                <Text style={{ color: bibleDarkMode ? "#d5a45f" : "#285679", fontWeight: "700" }}>‹ Back to {relatedFromHome ? "Home" : `Day ${relatedPlanDay}`}</Text>
              </Pressable>
            </View>
          </View>
        )}
        {!focus && !bibleSearchCollapsed && <BibleSearchPanel
          styles={styles}
          darkMode={bibleDarkMode}
          phoneLayout={phoneLayout}
          collapsed={bibleSearchCollapsed}
          query={bibleSearchQuery}
          scope={bibleSearchScope}
          mode={bibleSearchMode}
          book={bibleSearchBook}
          bookOptions={bibleSearchBookOptions}
          bookMenuOpen={bibleSearchBookMenuOpen}
          criteriaOpen={bibleSearchCriteriaOpen}
          translationLabel={bibleSearchTranslation}
          translationId={bibleTranslation}
          status={bibleSearchStatus}
          hasMore={bibleSearchHasMore}
          loadingMore={bibleSearchLoadingMore}
          duration={bibleSearchDuration}
          activeQuery={bibleSearchActiveQuery}
          sections={bibleSearchSections}
          onToggleCollapsed={onToggleBibleSearchCollapsed}
          onQueryChange={onBibleSearchQueryChange}
          onRunSearch={onRunBibleSearch}
          onLoadMore={onLoadMoreBibleSearch}
          onClearSearch={onClearBibleSearch}
          onToggleCriteria={onToggleBibleSearchCriteria}
          onSelectScope={onSelectBibleSearchScope}
          onSelectMode={onSelectBibleSearchMode}
          onToggleBookMenu={onToggleBibleSearchBookMenu}
          onSelectBook={onSelectBibleSearchBook}
          onSummaryLayout={onBibleSearchSummaryLayout}
          renderResultActions={renderBibleSearchResultActions}
        />}

        <BibleReaderControls
          navigation={trail.current} travel={travel} reading={reading} book={readerBook} chapter={readerChapter} openPanel={setPanel} focus={focus} setFocus={setFocus}
          styles={styles}
          onHelp={onHelp}
          darkMode={bibleDarkMode}
          phoneLayout={phoneLayout}
          translationId={bibleTranslation}
          readerReference={displayedReaderReference}
          onBrowse={onToggleReaderNavCollapsed}
          onSearch={onToggleBibleSearchCollapsed}
          searchOpen={!bibleSearchCollapsed}
          planReadingMode={planReadingMode}
          relatedPassageMode={!!relatedPassageReference}
          planReadingLabel={planReadingLabel}
          chapterDraft={readerChapterDraft}
          chapterCount={readerChapterCount}
          selectedVerseCount={selectedReaderVerses.length}
          currentChapterRead={currentChapterRead}
          currentChapterBookmarked={currentChapterBookmarked}
          readChapterCount={readBibleChapterCount}
          currentBookReadChapterCount={currentBookReadChapterCount}
          tooltip={readerIconTooltip}
          onStudy={onStudyReaderChapter}
          onClearSelection={onClearReaderSelection}
          onMoveChapter={onMoveReaderChapter}
          onChapterDraftChange={onChapterDraftChange}
          onCommitChapter={onCommitChapter}
          onToggleChapterRead={onToggleChapterRead}
          onBookmarkChapter={onBookmarkChapter}
          onClearReadingProgress={onClearReadingProgress}
          readerIconHoverProps={readerIconHoverProps}
          hideReaderTooltip={hideReaderTooltip}
        />
        <BibleReaderPassage
          reading={reading} focus={focus} currentChapterBookmarked={currentChapterBookmarked} onBookmarkChapter={onBookmarkChapter}
          styles={styles}
          darkMode={bibleDarkMode}
          phoneLayout={phoneLayout}
          passage={readerPassage}
          status={readerStatus}
          memoryStatus={readerMemoryStatus}
          showCollectionTip={showCollectionTip}
          selectedVerses={selectedReaderVerses}
          highlightServiceAvailable={highlightServiceAvailable}
          verseHighlightColors={verseHighlightColors}
          activeActionVerse={activeReaderActionVerse}
          readerReference={readerStudyReference}
          memoryVerseKeys={readerMemoryVerseKeys}
          matchesActiveReadingPlanDay={readerMatchesActiveBibleReadingPlanDay}
          activeReadingPlanDay={activeReadingPlanDay}
          activeReadingPlanName={activeReadingPlanName}
          activeReadingPlanDayCount={activeReadingPlanDayCount}
          activeReadingPlanDayCompleted={activeReadingPlanDayCompleted}
          planGuidanceStatus={planGuidanceStatus}
          onRetryPlanGuidance={onRetryPlanGuidance}
          devotionalTextSize={devotionalTextSize}
          onDevotionalTextSizeChange={onDevotionalTextSizeChange}
          onAcknowledgeCareNote={onAcknowledgeCareNote}
          shouldShowCareNote={shouldShowCareNote}
          planReadingMode={planReadingMode}
          relatedPassageMode={!!relatedPassageReference}
              planReadingCanMovePrevious={planReadingCanMovePrevious}
              planReadingCanMoveNext={planReadingCanMoveNext}
              planReadingChunkLabel={planReadingChunkLabel}
              planReadingNote={planReadingNote}
              planReadingFullChapter={planReadingFullChapter}
          currentSelectionBookmarked={currentSelectionBookmarked}
          currentSelectionBookmark={currentSelectionBookmark}
          selectedVersesAlreadyInMemory={selectedReaderVersesAlreadyInMemory}
          currentChapterRead={currentChapterRead}
          onPassageLayout={onPassageLayout}
          onVerseLayout={onVerseLayout}
          onToggleVerse={onToggleVerse}
          onOpenStudy={onStudyReaderChapter}
          onBookmarkSelection={onBookmarkSelection}
          onOpenNote={onOpenNote}
          onPrintWorksheet={onPrintWorksheet}
          onSaveMemory={onSaveMemory}
          onClearSelection={onClearReaderSelection}
          onHighlightSelection={onHighlightSelection}
          onMoveChapter={onMoveReaderChapter}
          onToggleChapterRead={onToggleChapterRead}
          onMarkActiveReadingPlanDayComplete={onMarkActiveReadingPlanDayComplete}
          onExitPlanReading={onExitPlanReading}
          onOpenRelatedPassage={onOpenRelatedPassage}
          isVerseBookmarked={isVerseBookmarked}
          isVerseNoted={isVerseNoted}
        />
      </Card>
    </View>
  );
}
