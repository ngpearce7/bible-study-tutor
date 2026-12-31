import {useEffect, useRef} from "react";
import {ReaderPanels,useReading} from "./ReaderPanels";
import { Pressable, Text, View, useWindowDimensions } from "react-native";

import { Card, UIThemeContext } from "@/components/ui";
import { BibleReaderControls } from "@/components/BibleReaderControls";
import { ReaderManagement } from "@/components/BibleReaderNavigator";
import { BibleReaderPassage } from "@/components/BibleReaderPassage";
import { BibleSearchPanel } from "@/components/BibleSearchPanel";
import { expandPlanReadingReferences } from "@/data/biblePassage";

export function BibleTab({
  styles,
  onHelp,
  compactLayout,
  phoneLayout,
  panel, setPanel, onReaderDarkChange, activityProfile, activityBoundary, notesLocked, notesControl, passageHistory,
  bibleDarkMode: appDark, readerProfile, focus, setFocus, onKeyword,
  relatedPassageReference,
  relatedPlanDay,
  relatedFromHome,
  relatedPassageFocused,
  onToggleRelatedPassage,
  onReturnToPlan,
  translations,
  bibleTranslation,
  readBibleChapterCount,
  readBibleChapters,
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
  activeBibleReadingPlanNextReadingLabel,
  activeBibleReadingPlanCompletedCount,
  activeBibleReadingPlanComplete,
  activeBibleReadingPlanOpen,
  biblePlanStatus,
  otherActiveBibleReadingPlans,
  onOpenPlansTab,
  onOpenActivePlanReading,
  onOpenFollowedPlanReading,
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
  planReadingLabel,
  selectedReaderVerses,
  selectionActions,
  verseHighlightColors,
  currentChapterRead,
  currentChapterBookmarked,
  readerIconTooltip,
  onStudyReaderChapter,
  onMoveReaderChapter,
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
  onPassageLayout,
  selectedVerseRef,
  onVerseLayout,
  onToggleVerse,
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
  const reading = useReading(readerProfile, phoneLayout, appDark);
  const bibleDarkMode = reading.dark;
  useEffect(() => {
    onReaderDarkChange(bibleDarkMode);
  }, [bibleDarkMode, onReaderDarkChange]);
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
    <UIThemeContext.Provider value={bibleDarkMode}>
    <View style={[styles.bibleReaderLayout, compactLayout && styles.stackedLayout]}>
      {panel && (
        <ReaderPanels
          key={panel + readerProfile}
          activity={{ removeBookmark: onRemoveBookmark, profile: activityProfile, Boundary: activityBoundary, locked: notesLocked, bookmarks: bibleBookmarks, count: readBibleChapterCount }}
          passageHistory={passageHistory}
          panel={panel}
          actions={{
            show: setPanel,
            study: onStudyReaderChapter,
            help: onHelp,
            studyLabel: planReadingMode ? "Study reading" : relatedPassageReference ? "Study passage" : "Study this chapter",
            navigation: planReadingMode || relatedPassageReference ? undefined : trail.current,
            travel,
          }}
          passage={readerPassage}
          selection={selectedReaderVerses}
          limited={!!(planReadingMode || relatedPassageFocused)}
          compare={selectionActions.compare}
          close={() => {
            if (panel === "Verse note") onCancelBookmarkNote();
            setPanel("");
          }}
          reading={reading}
          book={readerBook}
          chapter={readerChapter}
          read={readBibleChapters}
          translation={bibleTranslation}
          translations={translations}
          selectTranslation={onSelectTranslation}
          history={bibleReaderHistory}
          openRecent={onOpenHistoryItem}
          onKeyword={onKeyword}
        >
          {(panel === "Manage reading" || panel === "Verse note") && <ReaderManagement
            locked={notesLocked}
            noteOnly={panel === "Verse note"}
            status={readerMemoryStatus}
            styles={styles}
            darkMode={bibleDarkMode}
            phoneLayout={phoneLayout}
            readChapterCount={readBibleChapterCount}
            readChapters={readBibleChapters}
            bookmarks={notesLocked ? bibleBookmarks.filter((item: { bookmarked?: boolean }) => item.bookmarked !== false) : bibleBookmarks}
            history={bibleReaderHistory}
            historyCollapsed={readerHistoryCollapsed}
            bookmarksCollapsed={bookmarksCollapsed}
            bookmarksExpanded={bookmarksExpanded}
            bookmarkNotesOnly={!notesLocked && bookmarkNotesOnly}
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
            activeBibleReadingPlanNextReadingLabel={activeBibleReadingPlanNextReadingLabel}
            activeBibleReadingPlanDoneTodayLabel={activeBibleReadingPlanDoneTodayLabel}
            activeBibleReadingPlanCompletedCount={activeBibleReadingPlanCompletedCount}
            activeBibleReadingPlanComplete={activeBibleReadingPlanComplete}
            activeBibleReadingPlanOpen={activeBibleReadingPlanOpen}
            biblePlanStatus={biblePlanStatus}
            otherActiveBibleReadingPlans={otherActiveBibleReadingPlans}
            onOpenPlansTab={() => { setPanel(""); onOpenPlansTab(); }}
            onOpenActivePlanReading={() => { setPanel(""); onOpenActivePlanReading(); }}
            onOpenFollowedPlanReading={(id) => { setPanel(""); onOpenFollowedPlanReading(id); }}
            onToggleHistoryCollapsed={onToggleHistoryCollapsed}
            onClearHistory={()=>{trail.current={items:[location],index:0};destinations.current=[location];onClearHistory()}}
            onOpenHistoryItem={(item) => { setPanel(""); onOpenHistoryItem(item); }}
            onToggleBookmarksCollapsed={onToggleBookmarksCollapsed}
            onBookmarkSearchChange={onBookmarkSearchChange}
            onToggleBookmarkNotesOnly={() => { if (notesLocked) setPanel(""); onToggleBookmarkNotesOnly(); }}
            onOpenBookmark={(bookmark) => { setPanel(""); onOpenBookmark(bookmark); }}
            onOpenBookmarkNote={(bookmark) => { if (notesLocked) setPanel(""); onOpenBookmarkNote(bookmark); }}
            onRemoveBookmark={onRemoveBookmark}
            onBookmarkNoteDraftChange={onBookmarkNoteDraftChange}
            onSaveBookmarkNote={onSaveBookmarkNote}
            onDeleteBookmarkNote={onDeleteBookmarkNote}
            onCancelBookmarkNote={onCancelBookmarkNote}
            onToggleBookmarksExpanded={onToggleBookmarksExpanded}
            onSelectChapter={(chapter, book) => { setPanel(""); onSelectChapter(chapter, book); }}
            onClearReadBook={onClearReadBook}
            onClearReadingProgress={onClearReadingProgress}
          />}
        </ReaderPanels>
      )}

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
          notesControl={notesControl}
          reading={reading} book={readerBook} chapter={readerChapter} openPanel={setPanel} focus={focus} setFocus={setFocus}
          styles={styles}
          darkMode={bibleDarkMode}
          phoneLayout={phoneLayout}
          translationId={bibleTranslation}
          readerReference={displayedReaderReference}
          onSearch={onToggleBibleSearchCollapsed}
          searchOpen={!bibleSearchCollapsed}
          planReadingMode={planReadingMode}
          relatedPassageMode={!!relatedPassageReference}
          planReadingLabel={planReadingLabel}
          tooltip={readerIconTooltip}
          onMoveChapter={onMoveReaderChapter}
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
          verseHighlightColors={verseHighlightColors}
          activeActionVerse={activeReaderActionVerse}
          selectionActions={selectionActions}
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
          currentChapterRead={currentChapterRead}
          onPassageLayout={onPassageLayout}
          selectedVerseRef={selectedVerseRef}
          onVerseLayout={onVerseLayout}
          onToggleVerse={onToggleVerse}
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
    </UIThemeContext.Provider>
  );
}
