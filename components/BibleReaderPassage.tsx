import { ContextTip } from "./ContextTip";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { type BiblePassage, type BibleVerse } from "@/data/biblePassage";
import { type BibleReadingPlanDay } from "@/data/bibleReadingPlanTypes";
import { hasPlanDeeperContext } from "@/data/biblePlanDeeperContext";
import { planStudyMethodGuidance } from "@/data/planStudyMethodGuidance";
import { DEVOTIONAL_TEXT_SIZE_OPTIONS, DEVOTIONAL_TEXT_SIZE_STYLES, type DevotionalTextSize } from "@/data/devotionalTypography";
import { PlanDeeperContext } from "@/components/PlanDeeperContext";
import { VerseHighlightActions, type VerseHighlightColor } from "@/components/VerseHighlightActions";
import { colors } from "@/components/ui";

type BibleReaderPassageProps = {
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
          phoneLayout && styles.phoneReaderPassageBox,
          phoneLayout && selectedVerses.length > 0 && styles.phoneReaderPassageWithSelectionDock,
        ]}
      >
        {passage.verses.map((verse) => {
          const selected = selectedVerses.includes(verse.verse);
          const highlightColor = verseHighlightColors[verse.verse];
          return (
            <View
              key={`${verse.chapter}-${verse.verse}`}
              onLayout={(event) => onVerseLayout(verse.verse, event)}
            >
              <Pressable
                onPress={() => {
                  setTappedVerse(verse);
                  onToggleVerse(verse.verse);
                }}
                style={[
                  styles.readerVerseRow,
                  phoneLayout && styles.phoneReaderVerseRow,
                  darkMode && styles.bibleDarkVerseRow,
                  highlightColor && { backgroundColor: darkMode
                    ? { gold: "#4d3e29", blue: "#253f4d", green: "#2d4534" }[highlightColor]
                    : { gold: "#fff0c7", blue: "#e4f2fb", green: "#e6f2df" }[highlightColor] },
                  selected && styles.selectedReaderVerseRow
                ]}
              >
                <Text style={[styles.readerVerseNumber, darkMode && styles.studyDarkAccentText, phoneLayout && styles.phoneReaderVerseNumber]}>{verse.verse}</Text>
                <Text style={[styles.readerVerseText, phoneLayout && styles.phoneReaderVerseText, darkMode && !selected && styles.accountDarkText]}>{verse.text}</Text>
                <View style={[styles.readerVerseIconRow, phoneLayout && styles.phoneReaderVerseIconRow]}>
                  {memoryVerseKeys.has(verseKey(verse)) && (
                    <Ionicons name="sparkles" size={15} color={darkMode ? "#d4a768" : colors.coral} />
                  )}
                  {isVerseBookmarked(verse.verse) && (
                    <Ionicons name="bookmark" size={15} color={darkMode ? "#d4a768" : colors.coral} />
                  )}
                  {isVerseNoted(verse.verse) && (
                    <Ionicons name="document-text" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
                  )}
                </View>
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
        ) : !planReadingMode && !relatedPassageMode ? (
        <View style={[styles.readerBottomNav, darkMode && styles.bibleDarkDividerSection]}>
          <Pressable onPress={() => onMoveChapter(-1)} style={[styles.readerBottomNavButton, darkMode && styles.homeDarkResumeButton]}>
            <Ionicons name="chevron-back-outline" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
            <Text style={[styles.readerBottomNavText, darkMode && styles.homeDarkResumeButtonText]}>Previous</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={currentChapterRead ? "Mark current Bible chapter unread" : "Mark current Bible chapter read"}
            onPress={onToggleChapterRead}
            style={[styles.readerBottomNavButton, styles.readerBottomReadButton, darkMode && styles.homeDarkResumeButton, currentChapterRead && styles.activeReaderReadButton]}
          >
            <Ionicons name={currentChapterRead ? "checkmark-circle" : "checkmark-circle-outline"} size={15} color={currentChapterRead ? "white" : (darkMode ? "#d4a768" : colors.oliveDark)} />
            <Text style={[styles.readerBottomNavText, darkMode && styles.homeDarkResumeButtonText, currentChapterRead && styles.activeReaderReadButtonText]}>
              {currentChapterRead ? "Mark Unread" : "Mark Chapter Read"}
            </Text>
          </Pressable>
          <Pressable onPress={() => onMoveChapter(1)} style={[styles.readerBottomNavButton, darkMode && styles.homeDarkResumeButton]}>
            <Text style={[styles.readerBottomNavText, darkMode && styles.homeDarkResumeButtonText]}>Next</Text>
            <Ionicons name="chevron-forward-outline" size={15} color={darkMode ? "#d4a768" : colors.oliveDark} />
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
