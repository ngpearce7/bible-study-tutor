import type { Reading } from "./ReaderPanels";
import { ContextTip } from "./ContextTip";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { type BiblePassage, type BibleVerse } from "@/data/biblePassage";
import { type BibleReadingPlanDay } from "@/data/bibleReadingPlanTypes";
import { hasPlanDeeperContext } from "@/data/biblePlanDeeperContext";
import { planStudyMethodGuidance } from "@/data/planStudyMethodGuidance";
import { DEVOTIONAL_TEXT_SIZE_OPTIONS, DEVOTIONAL_TEXT_SIZE_STYLES, type DevotionalTextSize } from "@/data/devotionalTypography";
import { PlanDeeperContext } from "@/components/PlanDeeperContext";
import { VerseHighlightActions, type VerseHighlightColor } from "@/components/VerseHighlightActions";
import { colors } from "@/components/ui";

type BibleReaderPassageProps = {
  reading:Reading;focus:boolean;currentChapterBookmarked:boolean;onBookmarkChapter:()=>void;
  styles: any;
  darkMode: boolean;
  phoneLayout: boolean;
  passage: BiblePassage | null;
  status: string;
  memoryStatus: string;
  showCollectionTip?: boolean;
  selectedVerses: number[];
  highlightServiceAvailable: boolean;
  verseHighlightColors: Record<number, VerseHighlightColor>;
  activeActionVerse: number;
  readerReference: string;
  memoryVerseKeys: Set<string>;
  matchesActiveReadingPlanDay: boolean;
  activeReadingPlanDay?: BibleReadingPlanDay | null;
  activeReadingPlanName?: string;
  activeReadingPlanDayCount: number;
  activeReadingPlanDayCompleted?: boolean;
  planGuidanceStatus?: "loading" | "error";
  onRetryPlanGuidance?: () => void;
  devotionalTextSize?: DevotionalTextSize;
  onDevotionalTextSizeChange?: (size: DevotionalTextSize) => void;
  onAcknowledgeCareNote?: (careNote: string) => void;
  shouldShowCareNote?: (careNote?: string) => boolean;
  planReadingMode?: boolean;
  relatedPassageMode?: boolean;
  planReadingCanMovePrevious?: boolean;
  planReadingCanMoveNext?: boolean;
  planReadingChunkLabel?: string;
  planReadingNote?: string;
  planReadingFullChapter?: boolean;
  currentSelectionBookmarked: boolean;
  currentSelectionBookmark?: { note?: string } | null;
  selectedVersesAlreadyInMemory: boolean;
  currentChapterRead: boolean;
  onPassageLayout: (event: any) => void;
  onVerseLayout: (verseNumber: number, event: any) => void;
  onToggleVerse: (verseNumber: number) => void;
  onOpenStudy: () => void;
  onBookmarkSelection: () => void;
  onOpenNote: () => void;
  onPrintWorksheet: () => void;
  onSaveMemory: () => void;
  onClearSelection: () => void;
  onHighlightSelection: (color: VerseHighlightColor | null) => void;
  onMoveChapter: (direction: -1 | 1) => void;
  onToggleChapterRead: () => void;
  onMarkActiveReadingPlanDayComplete: () => void;
  onExitPlanReading: () => void;
  onOpenRelatedPassage: (reference: string, day: BibleReadingPlanDay) => void;
  isVerseBookmarked: (verseNumber: number) => boolean;
  isVerseNoted: (verseNumber: number) => boolean;
};

function verseKey(verse: BibleVerse) {
  return `${verse.book_name}:${verse.chapter}:${verse.verse}`;
}

export function BibleReaderPassage({
  reading,focus,currentChapterBookmarked,onBookmarkChapter,
  styles,
  darkMode,
  phoneLayout,
  passage,
  status,
  memoryStatus,
  showCollectionTip,
  selectedVerses,
  highlightServiceAvailable,
  verseHighlightColors,
  activeActionVerse,
  readerReference,
  memoryVerseKeys,
  matchesActiveReadingPlanDay,
  activeReadingPlanDay,
  activeReadingPlanName,
  activeReadingPlanDayCount,
  activeReadingPlanDayCompleted,
  planGuidanceStatus,
  onRetryPlanGuidance,
  devotionalTextSize = "normal",
  onDevotionalTextSizeChange,
  onAcknowledgeCareNote,
  shouldShowCareNote,
  planReadingMode,
  relatedPassageMode,
  planReadingCanMovePrevious,
  planReadingCanMoveNext,
  planReadingChunkLabel,
  planReadingNote,
  planReadingFullChapter,
  currentSelectionBookmarked,
  currentSelectionBookmark,
  selectedVersesAlreadyInMemory,
  currentChapterRead,
  onPassageLayout,
  onVerseLayout,
  onToggleVerse,
  onOpenStudy,
  onBookmarkSelection,
  onOpenNote,
  onPrintWorksheet,
  onSaveMemory,
  onClearSelection,
  onHighlightSelection,
  onMoveChapter,
  onToggleChapterRead,
  onMarkActiveReadingPlanDayComplete,
  onExitPlanReading,
  onOpenRelatedPassage,
  isVerseBookmarked,
  isVerseNoted
}: BibleReaderPassageProps) {
  const { prefs, text, accent, blue } = reading;
  const paragraph = !!prefs.layout && !selectedVerses.length;
  function highlight(n: number) {
    const color = prefs.marks && verseHighlightColors[n];
    return color
      ? (darkMode
          ? { gold: "#4d3e29", blue: "#253f4d", green: "#2d4534" }
          : { gold: "#fff0c7", blue: "#e4f2fb", green: "#e6f2df" })[color]
      : undefined;
  }
  function indicators(v: BibleVerse) {
    if (!prefs.marks) return null;
    const icons = [
      memoryVerseKeys.has(verseKey(v)) && "sparkles",
      isVerseBookmarked(v.verse) && "bookmark",
      isVerseNoted(v.verse) && "document-text",
    ] as const;
    return icons.map((name) => (name ? <Ionicons key={name} name={name} size={15} color={accent} /> : null));
  }
  function select(v: BibleVerse) {
    setTappedVerse(v);
    onToggleVerse(v.verse);
  }
  const [tappedVerse, setTappedVerse] = useState<BibleVerse>();
  const [devotionalTextSizeOptionsOpen, setDevotionalTextSizeOptionsOpen] = useState(false);

  useEffect(() => {
    if (!devotionalTextSizeOptionsOpen) return;
    const timer = setTimeout(() => setDevotionalTextSizeOptionsOpen(false), 7000);
    return () => clearTimeout(timer);
  }, [devotionalTextSizeOptionsOpen]);

  if (!passage?.verses?.length) {
    return (
      <>
        <View style={styles.passageStatusBox}>
          <Text style={[styles.muted, darkMode && styles.accountDarkMutedText]}>{status}</Text>
        </View>
        {!!memoryStatus && <Text style={styles.saveStatus}>{memoryStatus}</Text>}
      </>
    );
  }

  const planReadingHasMultipleParts = !!planReadingMode && (!!planReadingCanMovePrevious || !!planReadingCanMoveNext || !!planReadingChunkLabel);
  const showExitPlanReadingButton = !!planReadingMode;
  const visibleActiveCareNote =
    activeReadingPlanDay?.careNote && (shouldShowCareNote ? shouldShowCareNote(activeReadingPlanDay.careNote) : true)
      ? activeReadingPlanDay.careNote
      : "";
  const exitPlanReadingLabel = phoneLayout ? "Cancel" : "Cancel reading";
  const exitPlanReadingAccessibilityLabel = "Cancel focused plan reading";
  const activeReadingPlanLabel = activeReadingPlanDay
    ? planReadingMode && activeReadingPlanName?.trim()
      ? `${activeReadingPlanDay.reference} - ${activeReadingPlanName.trim()}`
      : activeReadingPlanDay.reference
    : "";
  const focusedPlanReadingNote = planReadingNote || (planReadingHasMultipleParts
    ? "Use Previous and Next to move through this plan reading."
    : "");
  const devotionalTextSizing = DEVOTIONAL_TEXT_SIZE_STYLES[devotionalTextSize] || DEVOTIONAL_TEXT_SIZE_STYLES.normal;
  const activeDevotionalTextSizeOption = DEVOTIONAL_TEXT_SIZE_OPTIONS.find((option) => option.id === devotionalTextSize) || DEVOTIONAL_TEXT_SIZE_OPTIONS[0];

  const devotionalTextSizeControl = (
    <View style={styles.devotionalTextSizeAnchor}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: devotionalTextSizeOptionsOpen }}
        accessibilityLabel={devotionalTextSizeOptionsOpen ? "Hide devotional text size options" : "Show devotional text size options"}
        onLongPress={() => setDevotionalTextSizeOptionsOpen(true)}
        onPress={() => setDevotionalTextSizeOptionsOpen((open) => !open)}
        style={[styles.devotionalTextSizeSingleButton, darkMode && styles.devotionalTextSizeButtonDark]}
      >
        <Ionicons name="search-outline" size={activeDevotionalTextSizeOption.iconSize} color={darkMode ? "#d4a768" : colors.muted} />
      </Pressable>
      {devotionalTextSizeOptionsOpen && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close devotional text size options"
            onPress={() => setDevotionalTextSizeOptionsOpen(false)}
            style={styles.devotionalTextSizeDismissLayer}
          />
          <View style={[styles.devotionalTextSizePopover, darkMode && styles.devotionalTextSizePopoverDark]}>
            <View style={[styles.devotionalTextSizePopoverTail, darkMode && styles.devotionalTextSizePopoverTailDark]} />
            <View style={styles.devotionalTextSizePopoverButtons}>
              {DEVOTIONAL_TEXT_SIZE_OPTIONS.map((option) => {
                const selected = devotionalTextSize === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={option.accessibilityLabel}
                    onPress={() => {
                      onDevotionalTextSizeChange?.(option.id);
                      setDevotionalTextSizeOptionsOpen(false);
                    }}
                    style={[styles.devotionalTextSizeButton, selected && styles.devotionalTextSizeButtonActive, darkMode && styles.devotionalTextSizeButtonDark, darkMode && selected && styles.devotionalTextSizeButtonActiveDark]}
                  >
                    <Ionicons name="search-outline" size={option.iconSize} color={selected ? (darkMode ? "#211a12" : "white") : (darkMode ? "#d4a768" : colors.muted)} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </>
      )}
    </View>
  );

  return (
    <>
      <View
        onLayout={onPassageLayout}
        style={[
          styles.readerPassageBox,
          styles.openSection,
          {width:"100%",alignSelf:"center",maxWidth:reading.maxWidth,paddingHorizontal:0,paddingVertical:phoneLayout?4:10,gap:phoneLayout?6:9},
          phoneLayout && selectedVerses.length > 0 && styles.phoneReaderPassageWithSelectionDock,
        ]}
      >
        {paragraph ? (
          <Text style={text}>
            {passage.verses.map((v) => {
              const content = (
                <>
                  {prefs.numbers && (
                    <Text style={{ color: accent, fontWeight: "700", fontSize: reading.size * 0.65 }}>{v.verse} </Text>
                  )}
                  {v.text}
                  {indicators(v)}{" "}
                </>
              );
              const style = { backgroundColor: highlight(v.verse) };
              const label = v.verse + " " + v.text;
              // A native web button would wrap each verse as an indivisible block.
              return Platform.OS === "web" ? (
                <span
                  key={v.verse}
                  role="button"
                  aria-label={label}
                  tabIndex={0}
                  style={{ ...style, cursor: "pointer" }}
                  onClick={() => select(v)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      select(v);
                    }
                  }}
                >
                  {content}
                </span>
              ) : (
                <Text
                  key={v.verse}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  onPress={() => select(v)}
                  style={style}
                >
                  {content}
                </Text>
              );
            })}
          </Text>
        ) : passage.verses.map((verse) => {
          const selected = selectedVerses.includes(verse.verse);
          const icons=indicators(verse);
          return (
            <View
              key={`${verse.chapter}-${verse.verse}`}
              onLayout={(event) => onVerseLayout(verse.verse, event)}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={verse.verse + " " + verse.text}
                onPress={() => select(verse)}
                style={[
                  styles.readerVerseRow,
                  { paddingHorizontal: 0, gap: 6, backgroundColor: highlight(verse.verse) },
                  selected && { backgroundColor: darkMode ? "#634721" : "#f4dfb6" },
                ]}
              >
                {prefs.numbers && (
                  <Text
                    style={{
                      color: accent,
                      fontWeight: "700",
                      fontSize: reading.size * 0.58,
                      minWidth: reading.size,
                      lineHeight: text.lineHeight - 4,
                    }}
                  >
                    {verse.verse}
                  </Text>
                )}
                <Text style={[text, { flex: 1 }]}>{verse.text}</Text>
                {icons?.some(Boolean) && <View style={styles.readerVerseIconRow}>{icons}</View>}
              </Pressable>

              {!phoneLayout && selectedVerses.length > 0 && verse.verse === activeActionVerse && (
                <View style={[styles.inlineReaderActionBar, darkMode && styles.studyDarkFloatingBar]}>
                  <Text style={[styles.readerSelectionText, darkMode && styles.accountDarkTitle]}>{readerReference}</Text>
                  <View style={styles.inlineReaderActions}>
                    <Pressable onPress={onOpenStudy} style={styles.inlineReaderStudyButton}>
                      <Text style={styles.inlineReaderStudyText}>Study selected</Text>
                    </Pressable>
                    <Pressable
                      onPress={onBookmarkSelection}
                      style={[styles.inlineReaderBookmarkButton, darkMode && styles.homeDarkResumeButton, currentSelectionBookmarked && styles.activeReaderBookmarkButton]}
                    >
                      <Ionicons name={currentSelectionBookmarked ? "bookmark" : "bookmark-outline"} size={14} color={currentSelectionBookmarked ? "white" : (darkMode ? "#d4a768" : colors.oliveDark)} />
                      <Text style={[styles.inlineReaderBookmarkText, darkMode && styles.homeDarkResumeButtonText, currentSelectionBookmarked && styles.activeReaderReadButtonText]}>
                        {currentSelectionBookmarked ? "Bookmarked" : "Bookmark"}
                      </Text>
                    </Pressable>
                    <Pressable onPress={onOpenNote} style={[styles.inlineReaderBookmarkButton, darkMode && styles.homeDarkResumeButton, currentSelectionBookmark?.note?.trim() && styles.activeBookmarkNoteButton]}>
                      <Ionicons name={currentSelectionBookmark?.note?.trim() ? "document-text" : "document-text-outline"} size={14} color={currentSelectionBookmark?.note?.trim() ? "white" : (darkMode ? "#d4a768" : colors.oliveDark)} />
                      <Text style={[styles.inlineReaderBookmarkText, darkMode && styles.homeDarkResumeButtonText, currentSelectionBookmark?.note?.trim() && styles.activeReaderReadButtonText]}>Note</Text>
                    </Pressable>
                    <Pressable onPress={onPrintWorksheet} style={[styles.inlineReaderBookmarkButton, darkMode && styles.homeDarkResumeButton]}>
                      <Ionicons name="print-outline" size={14} color={darkMode ? "#d4a768" : colors.oliveDark} />
                      <Text style={[styles.inlineReaderBookmarkText, darkMode && styles.homeDarkResumeButtonText]}>Print</Text>
                    </Pressable>
                    <Pressable onPress={onSaveMemory} style={[styles.inlineReaderBookmarkButton, styles.memoryReaderButton, selectedVersesAlreadyInMemory && styles.savedMemoryButton]}>
                      <Ionicons name="sparkles-outline" size={14} color="white" />
                      <Text style={styles.memoryReaderButtonText}>{selectedVersesAlreadyInMemory ? "In Memory" : "Memory"}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Cancel Bible verse selection" onPress={onClearSelection} style={[styles.clearMarkupButton, darkMode && styles.homeDarkResumeButton, { flexDirection: "row", gap: 4, minHeight: 44 }]}>
                      <Ionicons name="close-outline" size={17} color={darkMode ? "#d4a768" : colors.muted} />
                      <Text style={[styles.clearMarkupText, darkMode && styles.homeDarkResumeButtonText]}>Cancel</Text>
                    </Pressable>
                  </View>
                  {highlightServiceAvailable && <View style={{ marginTop: 8 }}>
                    <VerseHighlightActions darkMode={darkMode} onChoose={onHighlightSelection} />
                  </View>}
                </View>
              )}
              {selected && verse.verse === activeActionVerse && (showCollectionTip
                ? <ContextTip feature="collection" />
                : selectedVerses.length === 1 && tappedVerse === verse && <ContextTip feature="range" />)}
            </View>
          );
        })}


        {planReadingMode && planReadingHasMultipleParts ? (
          <View style={[styles.readerBottomNav, darkMode && styles.bibleDarkDividerSection]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open previous part of this plan reading"
              disabled={!planReadingCanMovePrevious}
              onPress={() => onMoveChapter(-1)}
              style={[styles.readerBottomNavButton, darkMode && styles.homeDarkResumeButton, !planReadingCanMovePrevious && styles.inactiveCollapsedReaderIconButton]}
            >
              <Ionicons name="chevron-back-outline" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
              <Text style={[styles.readerBottomNavText, darkMode && styles.homeDarkResumeButtonText]}>Previous</Text>
            </Pressable>
            <View style={[styles.readerBottomNavButton, darkMode && styles.homeDarkResumeButton]}>
              <Ionicons name="reader-outline" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
              <Text style={[styles.readerBottomNavText, darkMode && styles.homeDarkResumeButtonText]}>{planReadingChunkLabel || "Plan passage"}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open next part of this plan reading"
              disabled={!planReadingCanMoveNext}
              onPress={() => onMoveChapter(1)}
              style={[styles.readerBottomNavButton, darkMode && styles.homeDarkResumeButton, !planReadingCanMoveNext && styles.inactiveCollapsedReaderIconButton]}
            >
              <Text style={[styles.readerBottomNavText, darkMode && styles.homeDarkResumeButtonText]}>Next</Text>
              <Ionicons name="chevron-forward-outline" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
            </Pressable>
          </View>
        ) : !focus && !planReadingMode && !relatedPassageMode ? (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 6,
              alignItems: "center",
              justifyContent: "space-between",
              borderTopWidth: 1,
              borderColor: reading.palette.line,
              marginTop: 10,
              paddingTop: 14,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous chapter at end"
              onPress={() => onMoveChapter(-1)}
              style={{ alignItems: "center", justifyContent: "center", height: 44, width: 36 }}
            >
              <Ionicons name="chevron-back" size={18} color={blue} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={currentChapterBookmarked ? "Chapter bookmarked" : "Bookmark chapter"}
              onPress={onBookmarkChapter}
              style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <Ionicons name={currentChapterBookmarked ? "bookmark" : "bookmark-outline"} size={18} color={blue} />
              <Text style={{ fontWeight: "600", color: blue, fontSize: 13 }}>
                {currentChapterBookmarked ? "Saved" : "Bookmark"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                currentChapterRead ? "Mark current Bible chapter unread" : "Mark current Bible chapter read"
              }
              onPress={onToggleChapterRead}
              style={{
                backgroundColor: "#244a70",
                borderRadius: 11,
                minHeight: 44,
                paddingHorizontal: 9,
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Ionicons
                name={currentChapterRead ? "checkmark-circle" : "checkmark-circle-outline"}
                size={17}
                color="white"
              />
              <Text style={{ fontSize: 13, color: "white", fontWeight: "600" }}>
                {currentChapterRead ? "Mark unread" : "Mark as read"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next chapter at end"
              onPress={() => onMoveChapter(1)}
              style={{ alignItems: "center", justifyContent: "center", height: 44, width: 36 }}
            >
              <Ionicons name="chevron-forward" size={18} color={blue} />
            </Pressable>
          </View>
        ) : null}
        <Text style={[styles.translationNote, darkMode && styles.accountDarkMutedText]}>
          {passage.translation_name} · {passage.translation_note || "Public Domain"}
        </Text>
      </View>
      {matchesActiveReadingPlanDay && activeReadingPlanDay && (
        <View style={[styles.readerPlanCompletionBox, phoneLayout && styles.phoneReaderPlanCompletionBox, darkMode && styles.accountDarkSection, hasPlanDeeperContext(activeReadingPlanDay, activeReadingPlanDayCount) && { borderColor: darkMode ? "#735a3a" : "#c7d8e3", padding: phoneLayout ? 10 : 18 }]}>
          <View style={styles.readerPlanCompletionCopy}>
            <Text style={[styles.readerBookSectionTitle, darkMode && styles.studyDarkAccentText]}>{planReadingMode ? "Focused plan reading" : "Reading plan"}</Text>
            <Text style={[styles.muted, darkMode && styles.accountDarkMutedText]}>
              {activeReadingPlanDayCompleted ? `${activeReadingPlanLabel} is complete.` : activeReadingPlanLabel}
              {planReadingMode && !activeReadingPlanDayCompleted
                ? focusedPlanReadingNote ? ` ${focusedPlanReadingNote}` : ""
                : ""}
            </Text>
            {planGuidanceStatus && (
              <View style={{ marginTop: 12 }}>
                <Text accessibilityLiveRegion="polite" style={[styles.muted, darkMode && styles.accountDarkMutedText]}>
                  {planGuidanceStatus === "error" ? "Reading guidance could not be loaded." : "Loading reading guidance…"}
                </Text>
                {planGuidanceStatus === "error" && onRetryPlanGuidance && (
                  <Pressable accessibilityRole="button" onPress={onRetryPlanGuidance} style={{ marginTop: 8 }}>
                    <Text style={[styles.readerBookSectionTitle, darkMode && styles.studyDarkAccentText]}>Try again</Text>
                  </Pressable>
                )}
              </View>
            )}
            {(activeReadingPlanDay.context || activeReadingPlanDay.devotional || activeReadingPlanDay.observationQuestion || activeReadingPlanDay.reflectionQuestion || activeReadingPlanDay.reflectionPrompt || activeReadingPlanDay.prayer || activeReadingPlanDay.prayerPrompt || activeReadingPlanDay.gentleAction || activeReadingPlanDay.studyMethod || hasPlanDeeperContext(activeReadingPlanDay, activeReadingPlanDayCount) || visibleActiveCareNote) && (
              <View style={hasPlanDeeperContext(activeReadingPlanDay, activeReadingPlanDayCount) ? { marginTop: 12, width: "100%" } : [styles.readerPlanDevotionalBox, darkMode && styles.planDayDevotionalBoxDark]}>
                {hasPlanDeeperContext(activeReadingPlanDay, activeReadingPlanDayCount) ? (
                  <>
                    <View style={styles.planDayDevotionalToolbar}>{devotionalTextSizeControl}</View>
                    <PlanDeeperContext day={activeReadingPlanDay} planDayCount={activeReadingPlanDayCount} darkMode={darkMode} textSize={devotionalTextSize} onOpenRelatedPassage={(reference) => onOpenRelatedPassage(reference, activeReadingPlanDay)} />
                  </>
                ) : (
                  <>
                {!activeReadingPlanDay.context && (
                  <View style={styles.planDayDevotionalToolbar}>
                    {devotionalTextSizeControl}
                  </View>
                )}
                {!!activeReadingPlanDay.context && (
                  <View style={styles.planDayPromptRow}>
                    <View style={styles.planDayPromptHeaderRow}>
                      <Text style={[styles.planDayPromptLabel, devotionalTextSizing.label, darkMode && styles.studyDarkAccentText]}>
                        {activeReadingPlanDay.guidanceKind === "reading-guidance" ? "Reading guidance" : "Context"}
                      </Text>
                      {devotionalTextSizeControl}
                    </View>
                    <Text style={[styles.planDayPromptText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{activeReadingPlanDay.context}</Text>
                  </View>
                )}
                {!!activeReadingPlanDay.devotional && (
                  <>
                    <View style={styles.planDayDevotionalHeader}>
                      <View style={styles.planDayDevotionalTitleRow}>
                        <Ionicons name="leaf-outline" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
                        <Text style={[styles.planDayDevotionalTitle, devotionalTextSizing.title, darkMode && styles.accountDarkTitle]}>{activeReadingPlanDay.devotional.title}</Text>
                      </View>
                    </View>
                    <Text style={[styles.planDayDevotionalText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{activeReadingPlanDay.devotional.body}</Text>
                  </>
                )}
                {!!activeReadingPlanDay.observationQuestion && (
                  <View style={styles.planDayPromptRow}>
                    <Text style={[styles.planDayPromptLabel, devotionalTextSizing.label, darkMode && styles.studyDarkAccentText]}>Notice</Text>
                    <Text style={[styles.planDayPromptText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{activeReadingPlanDay.observationQuestion}</Text>
                  </View>
                )}
                {!!(activeReadingPlanDay.reflectionQuestion || activeReadingPlanDay.reflectionPrompt) && (
                  <View style={styles.planDayPromptRow}>
                    <Text style={[styles.planDayPromptLabel, devotionalTextSizing.label, darkMode && styles.studyDarkAccentText]}>Reflect</Text>
                    <Text style={[styles.planDayPromptText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{activeReadingPlanDay.reflectionQuestion || activeReadingPlanDay.reflectionPrompt}</Text>
                  </View>
                )}
                {!!(activeReadingPlanDay.prayer || activeReadingPlanDay.prayerPrompt) && (
                  <View style={styles.planDayPromptRow}>
                    <Text style={[styles.planDayPromptLabel, devotionalTextSizing.label, darkMode && styles.studyDarkAccentText]}>Pray</Text>
                    <Text style={[styles.planDayPromptText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{activeReadingPlanDay.prayer || activeReadingPlanDay.prayerPrompt}</Text>
                  </View>
                )}
                {!!activeReadingPlanDay.gentleAction && (
                  <View style={styles.planDayPromptRow}>
                    <Text style={[styles.planDayPromptLabel, devotionalTextSizing.label, darkMode && styles.studyDarkAccentText]}>Next step</Text>
                    <Text style={[styles.planDayPromptText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{activeReadingPlanDay.gentleAction}</Text>
                  </View>
                )}
                {!!activeReadingPlanDay.studyMethod && (
                  <View style={styles.planDayPromptRow}>
                    <Text style={[styles.planDayPromptLabel, devotionalTextSizing.label, darkMode && styles.studyDarkAccentText]}>Study deeper · {activeReadingPlanDay.studyMethod}</Text>
                    <Text style={[styles.planDayPromptText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{planStudyMethodGuidance(activeReadingPlanDay.studyMethod)}</Text>
                  </View>
                )}
                  </>
                )}
                {!!visibleActiveCareNote && (
                  <View style={[styles.planDayPromptRow, styles.planDayCareNoteBox, darkMode && styles.planDayCareNoteBoxDark]}>
                    <Text style={[styles.planDayPromptLabel, devotionalTextSizing.label, darkMode && styles.studyDarkAccentText]}>Care note</Text>
                    <Text style={[styles.planDayPromptText, devotionalTextSizing.copy, darkMode && styles.accountDarkMutedText]}>{visibleActiveCareNote}</Text>
                    {!!onAcknowledgeCareNote && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Acknowledge this care note"
                        onPress={() => onAcknowledgeCareNote(visibleActiveCareNote)}
                        style={[styles.careNoteAcknowledgeButton, darkMode && styles.homeDarkResumeButton]}
                      >
                        <Ionicons name="checkmark-circle-outline" size={14} color={darkMode ? "#d4a768" : colors.oliveDark} />
                        <Text style={[styles.careNoteAcknowledgeText, darkMode && styles.homeDarkResumeButtonText]}>I understand</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
          <View style={[styles.inlineReaderActions, styles.readerPlanCompletionActions, phoneLayout && styles.phoneReaderPlanCompletionActions]}>
            {showExitPlanReadingButton && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={exitPlanReadingAccessibilityLabel}
                onPress={onExitPlanReading}
                style={[styles.inlineReaderBookmarkButton, phoneLayout && styles.phoneReaderPlanCompletionExitButton, darkMode && styles.homeDarkResumeButton]}
              >
                <Ionicons name="close-outline" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
                <Text style={[styles.inlineReaderBookmarkText, phoneLayout && styles.phoneReaderPlanCompletionButtonText, darkMode && styles.homeDarkResumeButtonText]}>{exitPlanReadingLabel}</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={activeReadingPlanDayCompleted
                ? `${activeReadingPlanDay.reference} already complete in the active reading plan`
                : `Mark ${activeReadingPlanDay.reference} complete in the active reading plan`}
              disabled={activeReadingPlanDayCompleted}
              onPress={onMarkActiveReadingPlanDayComplete}
              style={[styles.inlineReaderBookmarkButton, phoneLayout && styles.phoneReaderPlanCompletionPrimaryButton, styles.readerPlanCompleteButton]}
            >
              <Ionicons name={activeReadingPlanDayCompleted ? "checkmark-circle" : "checkmark-circle-outline"} size={15} color="white" />
              <Text style={[styles.activeReaderReadButtonText, phoneLayout && styles.phoneReaderPlanCompletionButtonText]}>
                {phoneLayout ? "Complete" : activeReadingPlanDayCompleted ? "Reading complete" : planReadingMode ? "Complete reading" : "Mark today complete"}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {!!memoryStatus && <Text style={styles.saveStatus}>{memoryStatus}</Text>}
    </>
  );
}
