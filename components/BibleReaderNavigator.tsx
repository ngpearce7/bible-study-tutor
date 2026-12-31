import type { OtherFollowedBibleReadingPlanSummary } from "@/data/bibleReadingPlanView";
import { PlanProgressHeader } from "./ActivePlanCard";
import { theme } from "./theme";
import { EncryptionBadge } from "@/components/EncryptionBadge";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useMemo, useState } from "react";
import { PanResponder, Pressable, Text, TextInput, View } from "react-native";

import { BIBLE_CHAPTER_COUNTS, NEW_TESTAMENT_BOOKS, OLD_TESTAMENT_BOOKS } from "@/data/bibleLibrary";
import { AppButton, colors } from "@/components/ui";

type ReaderQuickListView = "recent" | "read";

type ReaderManagementProps = {
  styles: any;
  darkMode: boolean;
  phoneLayout: boolean;
  noteOnly: boolean;
  status?: string;
  locked: boolean;
  readChapterCount: number;
  readChapters: Record<string, number[]>;
  bookmarks: any[];
  history: any[];
  historyCollapsed: boolean;
  bookmarksCollapsed: boolean;
  bookmarksExpanded: boolean;
  bookmarkNotesOnly: boolean;
  bookmarkSearch: string;
  visibleBookmarks: any[];
  filteredBookmarksCount: number;
  activeBookmarkNoteId: string;
  bookmarkNoteDraft: string;
  readerBook: string;
  readerChapter: number;
  activeBibleReadingPlan?: any;
  activeBibleReadingPlanToday?: any;
  activeBibleReadingPlanTodayLabel?: string;
  activeBibleReadingPlanDoneToday?: boolean;
  activeBibleReadingPlanDoneTodayLabel?: string;
  activeBibleReadingPlanNextReadingLabel?: string;
  activeBibleReadingPlanCompletedCount: number;
  activeBibleReadingPlanComplete: boolean;
  activeBibleReadingPlanOpen?: boolean;
  biblePlanStatus?: string;
  otherActiveBibleReadingPlans?: OtherFollowedBibleReadingPlanSummary[];
  onOpenPlansTab: () => void;
  onOpenActivePlanReading: () => void;
  onOpenFollowedPlanReading: (planId: string) => void;
  onToggleHistoryCollapsed: () => void;
  onClearHistory: () => void;
  onOpenHistoryItem: (item: any) => void;
  onToggleBookmarksCollapsed: () => void;
  onBookmarkSearchChange: (value: string) => void;
  onToggleBookmarkNotesOnly: () => void;
  onOpenBookmark: (bookmark: any) => void;
  onOpenBookmarkNote: (bookmark: any) => void;
  onRemoveBookmark: (bookmarkId: string) => void;
  onBookmarkNoteDraftChange: (value: string) => void;
  onSaveBookmarkNote: (bookmarkId: string) => void;
  onDeleteBookmarkNote: (bookmarkId: string) => void;
  onCancelBookmarkNote: () => void;
  onToggleBookmarksExpanded: () => void;
  onSelectChapter: (chapter: number, book: string) => void;
  onClearReadBook: (book: string) => void;
  onClearReadingProgress: () => void;
};

export function ReaderManagement({
  styles,
  darkMode,
  phoneLayout,
  noteOnly,
  status,
  locked,
  readChapterCount,
  readChapters,
  bookmarks,
  history,
  historyCollapsed,
  bookmarksCollapsed,
  bookmarksExpanded,
  bookmarkNotesOnly,
  bookmarkSearch,
  visibleBookmarks,
  filteredBookmarksCount,
  activeBookmarkNoteId,
  bookmarkNoteDraft,
  readerBook,
  readerChapter,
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
  otherActiveBibleReadingPlans = [],
  onOpenPlansTab,
  onOpenActivePlanReading,
  onOpenFollowedPlanReading,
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
  onClearReadingProgress,
  onClearReadBook
}: ReaderManagementProps) {
  const [showSearch, setShowSearch] = useState(false);
  const [quickListView, setQuickListView] = useState<ReaderQuickListView>("recent");
  const activePlanDayCount = Array.isArray(activeBibleReadingPlan?.days) ? activeBibleReadingPlan.days.length : 0;
  const activePlanCompletedCount = Math.min(activeBibleReadingPlanCompletedCount, activePlanDayCount);
  const palette = darkMode ? theme.dark : theme.light;
  const accent = darkMode ? theme.dark.bronze : theme.brand.navy;

  const selectedFill = { backgroundColor: accent, borderColor: accent };
  const selectedInk = { color: darkMode ? theme.dark.page : theme.light.surface };
  const heading = { fontSize: 15, fontWeight: "700" as const, color: palette.ink };

  function renderPlan(plan: Pick<OtherFollowedBibleReadingPlanSummary, "id" | "title" | "source" | "browseGroup">, {
    completed, total, complete, reference, label, doneToday, doneLabel, nextLabel, openLabel, onOpen, message
  }: {
    completed: number;
    total: number;
    complete: boolean;
    reference?: string;
    label: string;
    doneToday?: boolean;
    doneLabel?: string;
    nextLabel?: string;
    openLabel: string;
    onOpen: () => void;
    message?: string;
  }) {
    const quiet = doneToday && !complete;
    return (
      <View key={plan.id} style={{ borderRadius: 16, borderWidth: 1, borderColor: palette.line, overflow: "hidden" }}>
        <PlanProgressHeader plan={plan} completed={completed} total={total} dark={darkMode} phone={phoneLayout} />
        <View style={{ padding: phoneLayout ? 12 : 18, gap: 6 }}>
          {complete || quiet || !reference ? (
            <>
              <Text style={{ color: palette.ink, fontWeight: "700", fontSize: 16 }}>
                {complete ? "Plan complete" : quiet ? doneLabel || "Today’s reading complete" : "No scheduled reading"}
              </Text>
              <Text style={{ color: palette.muted }}>
                {quiet && reference ? nextLabel || `Next reading: ${reference}` : "Choose another plan or keep reviewing completed passages."}
              </Text>
            </>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={openLabel} onPress={onOpen}
              style={({ pressed }) => ({ flexDirection: phoneLayout ? "column" : "row", alignItems: phoneLayout ? "stretch" : "center", gap: 12, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ gap: 4, flexGrow: 1, flexShrink: 1 }}>
                <Text style={{ color: darkMode ? theme.dark.bronze : theme.light.bronzeText, fontWeight: "700", fontSize: 12, textTransform: "uppercase" }}>{label}</Text>
                <Text style={{ color: palette.ink, fontWeight: "700", fontSize: 18 }}>{reference}</Text>
                <Text style={{ color: palette.muted }}>{total - completed} remaining · {total} {total === 1 ? "day" : "days"}</Text>
              </View>
              <View style={{ backgroundColor: accent, minHeight: 44, paddingHorizontal: 18, justifyContent: "center", borderRadius: 24 }}>
                <Text style={{ fontWeight: "700", color: darkMode ? theme.dark.page : theme.light.surface, textAlign: "center" }}>Read passage</Text>
              </View>
            </Pressable>
          )}
          {!!message && !quiet && <Text accessibilityLiveRegion="polite" style={{ color: accent }}>{message}</Text>}
        </View>
      </View>
    );
  }
  const readChapterSections = [...OLD_TESTAMENT_BOOKS, ...NEW_TESTAMENT_BOOKS]
    .map((book) => ({
      book,
      chapters: [...(readChapters[book] || [])].sort((a, b) => a - b)
    }))
    .filter((section) => section.chapters.length > 0);
  const quickListCount = quickListView === "read" ? readChapterCount : Math.max(0, history.length - 1);
  function renderEditor(bookmark: { id: string; reference: string; note?: string }) {
    return (
      <View style={styles.readerBookmarkNoteEditor}>
        {!!status && <Text accessibilityLiveRegion="polite" style={[styles.saveStatus, darkMode && styles.accountDarkMutedText]}>{status}</Text>}
        <EncryptionBadge mode="editor" dark={darkMode} />
        <TextInput
          accessibilityLabel={`Note for ${bookmark.reference}`}
          value={bookmarkNoteDraft}
          onChangeText={onBookmarkNoteDraftChange}
          placeholder="Add a note"
          multiline
          placeholderTextColor={palette.muted}
          style={[styles.input, styles.readerBookmarkNoteInput, phoneLayout && styles.mobileReaderBookmarkNoteInput, darkMode && styles.accountDarkInput]}
        />
        <View style={styles.readerBookmarkNoteActions}>
          <Pressable accessibilityRole="button" onPress={() => onSaveBookmarkNote(bookmark.id)} style={[styles.inlineReaderBookmarkButton, darkMode && styles.homeDarkResumeButton]}>
            <Text style={[styles.inlineReaderBookmarkText, darkMode && styles.homeDarkResumeButtonText]}>Save note</Text>
          </Pressable>
          {!!bookmark.note?.trim() && (
            <Pressable accessibilityRole="button" onPress={() => onDeleteBookmarkNote(bookmark.id)} style={[styles.clearMarkupButton, darkMode && styles.homeDarkResumeButton]}>
              <Text style={[styles.clearMarkupText, darkMode && styles.homeDarkResumeButtonText]}>Delete note</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button" onPress={onCancelBookmarkNote}
            style={[styles.clearMarkupButton, darkMode && styles.homeDarkResumeButton]}
          >
            <Text style={[styles.clearMarkupText, darkMode && styles.homeDarkResumeButtonText]}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  if (noteOnly) {
    const bookmark = bookmarks.find(item => item.id === activeBookmarkNoteId);
    return !locked && bookmark ? (
      <>
        <Text style={[styles.readerSelectionText, darkMode && styles.accountDarkTitle]}>{bookmark.reference}</Text>
        {renderEditor(bookmark)}
      </>
    ) : null;
  }
  return (
    <>
          {(history.length > 1 || readChapterCount > 0) && (
            <View style={[styles.readerHistorySection, darkMode && styles.bibleDarkDividerSection]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={historyCollapsed ? "Show Bible reading quick lists" : "Hide Bible reading quick lists"}
                accessibilityState={{ expanded: !historyCollapsed }}
                onPress={onToggleHistoryCollapsed}
                style={[styles.readerBookmarkHeader, darkMode && styles.accountDarkInsetBox]}
              >
                <View style={styles.readerBookmarkHeaderTitle}>
                  <Ionicons name={quickListView === "read" ? "checkmark-circle-outline" : "time-outline"} size={15} color={darkMode ? "#d4a768" : colors.coral} />
                  <Text style={heading}>Reading history</Text>
                </View>
                <View style={styles.readerBookmarkHeaderMeta}>
                  <Text style={[styles.readerBookmarkCount, darkMode && styles.accountDarkMutedText]}>{quickListCount}</Text>
                  <Ionicons name={historyCollapsed ? "chevron-down-outline" : "chevron-up-outline"} size={15} color={darkMode ? "#bbb8b4" : colors.muted} />
                </View>
              </Pressable>
              {!historyCollapsed && (
                <>
                  <View style={[styles.readerQuickListToggle, darkMode && styles.accountDarkSegmentedRow]}>
                    {[
                      { id: "recent" as ReaderQuickListView, label: "Recent", count: Math.max(0, history.length - 1) },
                      { id: "read" as ReaderQuickListView, label: "Read chapters", count: readChapterCount }
                    ].map((option) => (
                      <Pressable
                        key={option.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Show ${option.label.toLowerCase()}`}
                        accessibilityState={{ selected: quickListView === option.id }}
                        onPress={() => setQuickListView(option.id)}
                        style={[styles.readerQuickListToggleButton, quickListView === option.id && selectedFill]}
                      >
                        <Text style={[styles.readerQuickListToggleText, darkMode && styles.accountDarkMutedText, quickListView === option.id && selectedInk]}>{option.label}</Text>
                        <Text style={[styles.readerQuickListToggleCount, darkMode && styles.accountDarkMutedText, quickListView === option.id && selectedInk]}>{option.count}</Text>
                      </Pressable>
                    ))}
                  </View>

                  {quickListView === "recent" ? (
                    <>
                      {history.length > 1 && (
                        <View style={styles.readerHistoryActions}>
                          <Pressable accessibilityRole="button" accessibilityLabel="Clear Bible reading history" onPress={onClearHistory} style={styles.readerHistoryClearButton}>
                            <Text style={styles.readerProgressClearText}>Clear</Text>
                          </Pressable>
                        </View>
                      )}
                      <View style={styles.readerHistoryList}>
                        {history.slice(1, phoneLayout ? 5 : 7).map((item) => (
                          <Pressable
                            key={`${item.book}-${item.chapter}-${item.translation}`}
                            accessibilityRole="button"
                            accessibilityLabel={`Open recent reading ${item.reference}`}
                            onPress={() => onOpenHistoryItem(item)}
                            style={[styles.readerHistoryChip, darkMode && styles.accountDarkInsetBox]}
                          >
                            <Ionicons name="reader-outline" size={13} color={darkMode ? "#d4a768" : colors.oliveDark} />
                            <Text numberOfLines={1} style={[styles.readerHistoryText, darkMode && styles.accountDarkTitle]}>{item.reference}</Text>
                            <Text style={[styles.readerHistoryTranslation, darkMode && styles.accountDarkMutedText]}>{item.translation.toUpperCase()}</Text>
                          </Pressable>
                        ))}
                        {history.length <= 1 && <Text style={[styles.muted, darkMode && styles.accountDarkMutedText]}>No recent chapters yet.</Text>}
                      </View>
                    </>
                  ) : (
                    <View style={styles.readerReadChapterList}>
                      {readChapterSections.map((section) => (
                        <ReadChapterBookCard
                          key={section.book}
                          styles={styles}
                          darkMode={darkMode}
                          phoneLayout={phoneLayout}
                          section={section}
                          active={readerBook === section.book}
                          activeChapter={readerBook === section.book ? readerChapter : 0}
                          onSelectChapter={onSelectChapter}
                          onClearReadBook={onClearReadBook}
                        />
                      ))}
                      {readChapterCount > 0 && <ResetProgress darkMode={darkMode} onReset={onClearReadingProgress} />}
                      {!readChapterSections.length && <Text style={[styles.muted, darkMode && styles.accountDarkMutedText]}>No chapters marked read yet.</Text>}
                    </View>
                  )}
                </>
              )}
            </View>
          )}

          {bookmarks.length > 0 && (
            <View style={[styles.readerBookmarkSection, darkMode && styles.bibleDarkDividerSection]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={bookmarksCollapsed ? "Show bookmarks and notes" : "Hide bookmarks and notes"}
                accessibilityState={{ expanded: !bookmarksCollapsed }}
                onPress={onToggleBookmarksCollapsed}
                style={[styles.readerBookmarkHeader, darkMode && styles.accountDarkInsetBox]}
              >
                <View style={styles.readerBookmarkHeaderTitle}>
                  <Ionicons name="bookmark-outline" size={15} color={darkMode ? "#d4a768" : colors.coral} />
                  <Text style={heading}>Bookmarks & notes</Text>
                </View>
                <View style={styles.readerBookmarkHeaderMeta}>
                  <Text style={[styles.readerBookmarkCount, darkMode && styles.accountDarkMutedText]}>{bookmarks.length}</Text>
                  <Ionicons name={bookmarksCollapsed ? "chevron-down-outline" : "chevron-up-outline"} size={15} color={darkMode ? "#bbb8b4" : colors.muted} />
                </View>
              </Pressable>
              {!bookmarksCollapsed && (
                <>
                  {bookmarks.length <= 3 && !bookmarkSearch && !showSearch ? (
                    <Pressable accessibilityRole="button" onPress={() => setShowSearch(true)}
                      style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 }}>
                      <Ionicons name="search-outline" color={accent} size={16} />
                      <Text style={{ color: accent, fontWeight: "600" }}>{locked ? "Search bookmarks" : "Search bookmarks or notes"}</Text>
                    </Pressable>
                  ) : <TextInput
                    autoFocus={showSearch}
                    onBlur={() => setShowSearch(false)}
                    accessibilityLabel={locked ? "Search bookmarks" : "Search bookmarks or notes"}
                    value={bookmarkSearch}
                    onChangeText={onBookmarkSearchChange}
                    placeholder={locked ? "Search bookmarks" : "Search bookmarks or notes"}
                    placeholderTextColor={palette.muted}
                    style={[styles.input, styles.readerBookmarkSearchInput, darkMode && styles.accountDarkInput]}
                  />}
                  {(locked || bookmarkNotesOnly || (bookmarks.some(item => item.note?.trim()) && bookmarks.some(item => !item.note?.trim()))) && <Pressable
                    accessibilityRole="button"
                    aria-pressed={bookmarkNotesOnly}
                    accessibilityLabel={locked ? "Unlock private notes to filter bookmarks" : bookmarkNotesOnly ? "Show all bookmarks" : "Show only bookmarks with notes"}
                    onPress={onToggleBookmarkNotesOnly}
                    style={[styles.readerBookmarkFilterChip, darkMode && styles.homeDarkResumeButton, bookmarkNotesOnly && selectedFill]}
                  >
                    <Ionicons name={bookmarkNotesOnly ? "document-text" : "document-text-outline"} size={14} color={bookmarkNotesOnly ? selectedInk.color : (darkMode ? "#d4a768" : colors.oliveDark)} />
                    <Text style={[styles.readerBookmarkFilterText, darkMode && styles.homeDarkResumeButtonText, bookmarkNotesOnly && selectedInk]}>{locked ? "Unlock notes" : "With notes"}</Text>
                  </Pressable>}
                  {visibleBookmarks.map((bookmark) => (
                    <View key={bookmark.id} style={styles.readerBookmarkItem}>
                      <View style={styles.readerBookmarkRow}>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${bookmark.reference}`} onPress={() => onOpenBookmark(bookmark)} style={[styles.readerBookmarkOpen, darkMode && styles.accountDarkInsetBox]}>
                          <Ionicons name={bookmark.bookmarked === false ? "document-text-outline" : "bookmark"} size={14} color={bookmark.bookmarked === false ? (darkMode ? "#d4a768" : colors.oliveDark) : (darkMode ? "#d4a768" : colors.coral)} />
                          <Text style={[styles.readerBookmarkText, darkMode && styles.accountDarkTitle]}>{bookmark.reference}</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button"
                          accessibilityLabel={`${locked ? "Unlock notes" : bookmark.note?.trim() ? "Edit note" : "Add note"} for ${bookmark.reference}`}
                          onPress={() => onOpenBookmarkNote(bookmark)} style={styles.readerBookmarkRemove}>
                          <Ionicons name={locked ? "lock-closed-outline" : bookmark.note?.trim() ? "document-text" : "document-text-outline"} size={17} color={accent} />
                          <Text style={{ fontSize: 12, fontWeight: "600", color: accent }}>{locked ? "Unlock" : "Note"}</Text>
                        </Pressable>
                        {bookmark.bookmarked !== false && (
                          <Pressable accessibilityRole="button" accessibilityLabel={`Remove bookmark for ${bookmark.reference}`}
                            onPress={() => onRemoveBookmark(bookmark.id)} style={styles.readerBookmarkRemove}>
                            <Ionicons name="bookmark-outline" size={17} color={accent} />
                            <Text style={{ fontSize: 12, fontWeight: "600", color: accent }}>Remove</Text>
                          </Pressable>
                        )}
                      </View>
                      {!locked && activeBookmarkNoteId === bookmark.id && renderEditor(bookmark)}
                    </View>
                  ))}
                  {filteredBookmarksCount > 3 && (
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded: bookmarksExpanded }} onPress={onToggleBookmarksExpanded} style={styles.readerBookmarkExpandButton}>
                      <Text style={[styles.readerBookmarkExpandText, darkMode && styles.studyDarkAccentText]}>
                        {bookmarksExpanded ? "Show latest 3" : `Show all ${filteredBookmarksCount}`}
                      </Text>
                      <Ionicons name={bookmarksExpanded ? "chevron-up-outline" : "chevron-down-outline"} size={14} color={darkMode ? "#d4a768" : colors.oliveDark} />
                    </Pressable>
                  )}
                  {!visibleBookmarks.length && <Text style={[styles.muted, darkMode && styles.accountDarkMutedText]}>No matching bookmarks.</Text>}
                </>
              )}
            </View>
          )}

          {activeBibleReadingPlan ? (
            <View style={styles.bibleReadingPlanStack}>
              <Text accessibilityRole="header" style={heading}>Reading plans</Text>
              {renderPlan(activeBibleReadingPlan, {
                completed: activePlanCompletedCount, total: activePlanDayCount, complete: activeBibleReadingPlanComplete,
                reference: activeBibleReadingPlanToday?.reference,
                label: activeBibleReadingPlanTodayLabel || `Next reading: Day ${activeBibleReadingPlanToday?.day}`,
                doneToday: activeBibleReadingPlanDoneToday, doneLabel: activeBibleReadingPlanDoneTodayLabel,
                nextLabel: activeBibleReadingPlanNextReadingLabel, message: activeBibleReadingPlanToday && biblePlanStatus,
                openLabel: `Open reading ${activeBibleReadingPlanToday?.reference}`, onOpen: onOpenActivePlanReading
              })}
              {otherActiveBibleReadingPlans.map(plan => renderPlan(plan, {
                completed: plan.completedCount, total: plan.dayCount, complete: plan.complete,
                reference: plan.reference, label: plan.overdue ? plan.label : `Next reading: ${plan.label}`,
                doneToday: plan.doneToday, doneLabel: plan.doneTodayLabel, nextLabel: plan.nextReadingLabel,
                openLabel: `Open ${plan.title} reading ${plan.reference}`, onOpen: () => onOpenFollowedPlanReading(plan.id)
              }))}
            </View>
          ) : (
            <View style={[styles.bibleReadingPlanStarter, darkMode && styles.accountDarkSection]}>
              <Text accessibilityRole="header" style={heading}>Reading plans</Text>
              <AppButton label="Browse plans" variant="secondary" onPress={onOpenPlansTab} style={darkMode && styles.homeDarkResumeButton} labelStyle={darkMode && styles.homeDarkResumeButtonText} />
            </View>
          )}
    </>
  );
}

function ReadChapterBookCard({
  styles,
  darkMode,
  phoneLayout,
  section,
  active,
  activeChapter,
  onSelectChapter,
  onClearReadBook
}: {
  styles: any;
  darkMode: boolean;
  phoneLayout: boolean;
  section: { book: string; chapters: number[] };
  active: boolean;
  activeChapter: number;
  onSelectChapter: (chapter: number, book: string) => void;
  onClearReadBook: (book: string) => void;
}) {
  const [clearRevealed, setClearRevealed] = useState(false);
  const panResponder = useMemo(
    () => PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => phoneLayout && Math.abs(gesture.dx) > 18 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx < -35) setClearRevealed(true);
        if (gesture.dx > 25) setClearRevealed(false);
      }
    }),
    [phoneLayout]
  );

  const clearBook = () => {
    setClearRevealed(false);
    onClearReadBook(section.book);
  };

  return (
    <View style={styles.readerReadChapterSwipeWrap} {...(phoneLayout ? panResponder.panHandlers : {})}>
      {phoneLayout && clearRevealed && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Clear read chapters for ${section.book}`}
          onPress={clearBook}
          style={styles.readerReadChapterSwipeClear}
        >
          <Ionicons name="trash-outline" size={16} color="white" />
          <Text style={styles.readerReadChapterSwipeClearText}>Clear</Text>
        </Pressable>
      )}
      <View
        style={[
          styles.readerReadChapterBook,
          darkMode && styles.accountDarkInsetBox,
          phoneLayout && clearRevealed && styles.readerReadChapterBookRevealed
        ]}
      >
        <View style={styles.readerReadChapterBookHeader}>
          <Text style={[styles.readerReadChapterBookTitle, darkMode && styles.accountDarkTitle]}>{section.book}</Text>
          <View style={styles.readerReadChapterBookMeta}>
            <Text style={[styles.readerBookmarkCount, darkMode && styles.accountDarkMutedText]}>{`${section.chapters.length} of ${BIBLE_CHAPTER_COUNTS[section.book] || 1}`}</Text>
            {!phoneLayout && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Clear read chapters for ${section.book}`}
                onPress={clearBook}
                style={styles.readerReadChapterClearButton}
              >
                <Text style={styles.readerProgressClearText}>Clear</Text>
              </Pressable>
            )}
          </View>
        </View>
        <View style={styles.readerReadChapterGrid}>
          {section.chapters.map((chapter) => (
            <Pressable
              key={`${section.book}-${chapter}`}
              accessibilityRole="button"
              accessibilityLabel={`Open ${section.book} chapter ${chapter}`}
              onPress={() => {
                setClearRevealed(false);
                onSelectChapter(chapter, section.book);
              }}
              style={[
                styles.readerReadChapterChip,
                darkMode && styles.printDarkOptionChip,
                active && activeChapter === chapter && styles.activeMobileReaderChapterSquare
              ]}
            >
              <Text
                style={[
                  styles.readerReadChapterChipText,
                  darkMode && styles.accountDarkMutedText,
                  active && activeChapter === chapter && styles.activeMobileReaderChapterText
                ]}
              >
                {chapter}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

function ResetProgress({ darkMode, onReset }: { darkMode: boolean; onReset: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const color = darkMode ? "#d4a768" : colors.coral;
  return (
    <View style={{ gap: 6 }}>
      {confirm && (
        <>
          <Text style={{ color: darkMode ? "#fff" : colors.ink }}>
            Clear the read marks for every book? Your plans, bookmarks, highlights and notes will stay saved.
          </Text>
          <AppButton label="Cancel" variant="secondary" onPress={() => setConfirm(false)} />
        </>
      )}
      <Pressable accessibilityRole="button" onPress={confirm ? onReset : () => setConfirm(true)}
        style={{ minHeight: 44, justifyContent: "center" }}>
        <Text style={{ color, textAlign: "center", fontWeight: "600" }}>
          {confirm ? "Clear all read marks" : "Reset reading progress"}
        </Text>
      </Pressable>
    </View>
  );
}
