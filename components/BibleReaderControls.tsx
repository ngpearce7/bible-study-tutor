import { serif, type Reading, type Panel } from "./ReaderPanels";
import { normalizeBibleBookName } from "@/data/bibleLibrary";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";

import { AppButton, colors } from "@/components/ui";

type BibleReaderControlsProps = {
  navigation: { items: string[]; index: number };
  travel: (direction: number) => void;
  reading: Reading;
  book: string;
  chapter: number;
  openPanel: (p: Panel) => void;
  focus: boolean;
  setFocus: (v: boolean) => void;
  styles: any;
  onHelp: () => void;
  darkMode: boolean;
  phoneLayout: boolean;
  translationId: string;
  readerReference: string;
  onBrowse: () => void;
  onSearch: () => void;
  searchOpen: boolean;
  planReadingMode?: boolean;
  relatedPassageMode?: boolean;
  planReadingLabel?: string;
  chapterDraft: string;
  chapterCount: number;
  selectedVerseCount: number;
  currentChapterRead: boolean;
  currentChapterBookmarked: boolean;
  readChapterCount: number;
  currentBookReadChapterCount: number;
  tooltip: string;
  onStudy: () => void;
  onClearSelection: () => void;
  onMoveChapter: (direction: -1 | 1) => void;
  onChapterDraftChange: (value: string) => void;
  onCommitChapter: () => void;
  onToggleChapterRead: () => void;
  onBookmarkChapter: () => void;
  onClearReadingProgress: () => void;
  readerIconHoverProps: (label: string) => any;
  hideReaderTooltip: () => void;
};

export function BibleReaderControls({
  styles,
  navigation,
  travel,
  reading,
  book,
  chapter,
  openPanel,
  focus,
  setFocus,
  onHelp,
  darkMode,
  phoneLayout,
  translationId,
  readerReference,
  onBrowse,
  onSearch,
  searchOpen,
  planReadingMode,
  relatedPassageMode,
  planReadingLabel,
  chapterDraft,
  chapterCount,
  selectedVerseCount,
  currentChapterRead,
  currentChapterBookmarked,
  readChapterCount,
  currentBookReadChapterCount,
  tooltip,
  onStudy,
  onClearSelection,
  onMoveChapter,
  onChapterDraftChange,
  onCommitChapter,
  onToggleChapterRead,
  onBookmarkChapter,
  onClearReadingProgress,
  readerIconHoverProps,
  hideReaderTooltip,
}: BibleReaderControlsProps) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [planReadingPlanName, planReadingDetail] = (planReadingLabel || "Plan reading").split(" - ");

  const { blue, palette: c } = reading;
  const row = { flexDirection: "row", alignItems: "center" } as const;
  function tool(
    name: string,
    icon: keyof typeof Ionicons.glyphMap | null,
    press: () => void,
    expanded?: boolean,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        aria-expanded={expanded}
        onPress={press}
        style={{ height: 44, width: phoneLayout ? 39 : 46, alignItems: "center", justifyContent: "center" }}
      >
        {icon ? (
          <Ionicons name={icon} size={21} color={blue} />
        ) : (
          <Text style={{ color: blue, fontFamily: serif, fontSize: 21, fontWeight: "700" }}>Aa</Text>
        )}
      </Pressable>
    );
  }
  function arrow(direction: -1 | 1) {
    return (
      <Pressable
        accessibilityRole="button"
        {...readerIconHoverProps(direction === 1 ? "Next chapter" : "Previous chapter")}
        onPress={() => {
          hideReaderTooltip();
          onMoveChapter(direction);
        }}
        style={{
          width: 44,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 22,
          borderWidth: 1,
          borderColor: c.line,
        }}
      >
        <Ionicons name={direction === 1 ? "chevron-forward" : "chevron-back"} size={20} color={blue} />
      </Pressable>
    );
  }
  return (
    <>
      {focus ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setFocus(false)}
          style={[row, { alignSelf: "flex-end", gap: 8, minHeight: 44 }]}
        >
          <Text style={{ color: blue, fontWeight: "600" }}>Exit focus mode</Text>
          <Ionicons name="contract-outline" size={18} color={blue} />
        </Pressable>
      ) : (
        <View
          style={[row, { borderBottomWidth: 1, borderColor: c.line, paddingBottom: phoneLayout ? 6 : 14 }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose Bible book, chapter, or translation"
            onPress={() => openPanel("Browse Bible")}
            style={[row, { flexShrink: 1, minHeight: 44, gap: 4, marginRight: phoneLayout ? 4 : 12 }]}
          >
            {!phoneLayout && <Ionicons name="book-outline" size={24} color={reading.accent} />}
            <Text
              numberOfLines={1}
              style={{ color: c.ink, fontSize: phoneLayout ? 16 : 19, fontWeight: "700", flexShrink: 1 }}
            >
              {phoneLayout && book.length > 9 ? "Bible" : book}
            </Text>
            <Ionicons name="chevron-down" size={15} color={blue} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Change translation, " + translationId.toUpperCase()}
            onPress={() => openPanel("Translation")}
            style={{ justifyContent: "center", minHeight: 44 }}
          >
            <Text
              style={{
                fontWeight: "700",
                color: blue,
                fontSize: 13,
                paddingHorizontal: phoneLayout ? 6 : 14,
                paddingVertical: 8,
                borderWidth: 1,
                borderColor: c.line,
                borderRadius: 20,
              }}
            >
              {translationId.toUpperCase()}
            </Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          {tool("Reading preferences", null, () => openPanel("Reading preferences"))}
          {tool("Focus mode", "expand-outline", () => {
            setToolsOpen(false);
            setFocus(true);
          })}
          {tool(
            searchOpen ? "Hide Scripture search" : "Show Scripture search",
            "search-outline",
            onSearch,
            searchOpen,
          )}
          {tool("Reader actions", "ellipsis-horizontal", () => setToolsOpen(!toolsOpen), toolsOpen)}
        </View>
      )}

      {toolsOpen && (
        <View style={{ gap: 8 }}>
          {!planReadingMode && !relatedPassageMode && (
            <View style={[row, { gap: 8, flexWrap: "wrap" }]}>
              {[-1, 1].map((d) => {
                const target = navigation.items[navigation.index + d];
                return target ? (
                  <AppButton
                    key={d}
                    label={(d < 0 ? "‹ Back to " : "Forward to ") + target}
                    variant="secondary"
                    onPress={() => {
                      setToolsOpen(false);
                      travel(d);
                    }}
                  />
                ) : null;
              })}
            </View>
          )}
          <AppButton
            label="History, bookmarks, notes & plans"
            variant="secondary"
            onPress={() => {
              setToolsOpen(false);
              onBrowse();
            }}
          />
          {!planReadingMode && !relatedPassageMode && (
            <>
              <View
                style={[
                  styles.readerChapterControl,
                  phoneLayout && styles.phoneReaderChapterControl,
                  darkMode && styles.accountDarkInsetBox,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.readerChapterLabel,
                    phoneLayout && styles.phoneReaderChapterLabel,
                    darkMode && styles.accountDarkMutedText,
                  ]}
                >
                  {phoneLayout ? "Ch" : "Ch."}
                </Text>
                <TextInput
                  accessibilityLabel="Bible chapter number"
                  value={chapterDraft}
                  onChangeText={onChapterDraftChange}
                  onBlur={onCommitChapter}
                  onSubmitEditing={onCommitChapter}
                  keyboardType="number-pad"
                  selectTextOnFocus
                  style={[
                    styles.readerChapterInput,
                    phoneLayout && styles.phoneReaderChapterInput,
                    darkMode && styles.accountDarkInput,
                  ]}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.readerChapterCountText,
                    phoneLayout && styles.phoneReaderChapterCountText,
                    darkMode && styles.accountDarkMutedText,
                  ]}
                >
                  {phoneLayout ? `/ ${chapterCount}` : `of ${chapterCount}`}
                </Text>
              </View>

              <AppButton
                label={currentChapterBookmarked ? "Chapter bookmarked" : "Bookmark chapter"}
                variant="secondary"
                onPress={onBookmarkChapter}
              />
              <AppButton
                label={currentChapterRead ? "Mark unread" : "Mark chapter read"}
                variant="secondary"
                onPress={onToggleChapterRead}
              />
            </>
          )}
          <AppButton
            label={
              selectedVerseCount
                ? "Study selected"
                : planReadingMode
                  ? "Study reading"
                  : relatedPassageMode
                    ? "Study passage"
                    : "Study this chapter"
            }
            variant="secondary"
            onPress={onStudy}
            style={darkMode && styles.homeDarkResumeButton}
            labelStyle={darkMode && styles.homeDarkResumeButtonText}
          />
          <AppButton
            label="Reader help"
            variant="secondary"
            onPress={onHelp}
            style={darkMode && styles.homeDarkResumeButton}
            labelStyle={darkMode && styles.homeDarkResumeButtonText}
          />
        </View>
      )}

      {selectedVerseCount > 0 && (
        <View style={[styles.readerSelectionBar, darkMode && styles.accountDarkSection]}>
          <View style={{ flex: 1, minWidth: 160 }}>
            <Text style={[styles.readerSelectionText, darkMode && styles.accountDarkTitle]}>
              {readerReference} ·{" "}
              {`${selectedVerseCount} verse${selectedVerseCount === 1 ? "" : "s"} selected`}
            </Text>
            <Text style={[styles.readerProgressText, darkMode && styles.accountDarkMutedText]}>
              Tap a selected verse again to deselect it.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel Bible verse selection"
            onPress={onClearSelection}
            style={[
              styles.clearMarkupButton,
              darkMode && styles.homeDarkResumeButton,
              { flexDirection: "row", gap: 4, minHeight: 44 },
            ]}
          >
            <Ionicons name="close-outline" size={17} color={darkMode ? "#d4a768" : colors.muted} />
            <Text style={[styles.clearMarkupText, darkMode && styles.homeDarkResumeButtonText]}>Cancel</Text>
          </Pressable>
        </View>
      )}

      {planReadingMode ? (
        <View
          style={[styles.readerSelectionBar, styles.readerPlanModeBar, darkMode && styles.accountDarkSection]}
        >
          <Ionicons name="reader-outline" size={16} color={darkMode ? "#d4a768" : colors.oliveDark} />
          <View style={styles.readerPlanModeCopy}>
            <Text style={[styles.readerPlanModeName, darkMode && styles.readerDarkPlanModeName]}>
              {planReadingPlanName}
            </Text>
            {!!planReadingDetail && (
              <Text style={[styles.readerSelectionText, darkMode && styles.accountDarkMutedText]}>
                {planReadingDetail}
              </Text>
            )}
          </View>
        </View>
      ) : null}
      <View
        style={[
          row,
          {
            alignSelf: "center",
            width: "100%",
            maxWidth: reading.maxWidth,
            justifyContent: "space-between",
            marginTop: phoneLayout ? 8 : 14,
          },
        ]}
      >
        {!focus && !planReadingMode && !relatedPassageMode && arrow(-1)}
        <Text
          accessibilityRole="header"
          style={{
            flex: 1,
            color: c.ink,
            textAlign: "center",
            fontFamily: serif,
            minWidth: 0,
            paddingHorizontal: 6,
            fontSize:
              phoneLayout && book.length > 10
                ? 20
                : planReadingMode || relatedPassageMode
                  ? 22
                  : phoneLayout
                    ? 28
                    : 36,
            fontWeight: "700",
          }}
        >
          {planReadingMode || relatedPassageMode
            ? readerReference
            : normalizeBibleBookName(book) + " " + chapter}
        </Text>
        {!focus && !planReadingMode && !relatedPassageMode && arrow(1)}
      </View>
      {Platform.OS === "web" && !!tooltip && <Text style={styles.readerIconTooltip}>{tooltip}</Text>}

      {!planReadingMode && !relatedPassageMode && toolsOpen && (
        <View style={styles.readerProgressRow}>
          <Text style={[styles.readerProgressText, darkMode && styles.accountDarkMutedText]}>
            {`${readerReference.split(" ").slice(0, -1).join(" ") || readerReference}: ${currentBookReadChapterCount} of ${chapterCount} chapter${chapterCount === 1 ? "" : "s"} marked read`}
          </Text>
          {readChapterCount > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear all Bible reading progress"
              onPress={onClearReadingProgress}
              style={styles.readerProgressClearButton}
            >
              <Text style={styles.readerProgressClearText}>Clear all</Text>
            </Pressable>
          )}
        </View>
      )}
    </>
  );
}
