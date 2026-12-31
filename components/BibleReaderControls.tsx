import { serif, type Reading, type Panel } from "./ReaderPanels";
import { normalizeBibleBookName } from "@/data/bibleLibrary";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Platform, Pressable, Text, useWindowDimensions, View } from "react-native";

import { PrivateNotesControl } from "./PrivateNotesControl";
import { colors } from "@/components/ui";

type BibleReaderControlsProps = {
  notesControl?: Omit<React.ComponentProps<typeof PrivateNotesControl>, "dark">;
  reading: Reading;
  book: string;
  chapter: number;
  openPanel: (p: Panel) => void;
  focus: boolean;
  setFocus: (v: boolean) => void;
  styles: any;
  darkMode: boolean;
  phoneLayout: boolean;
  translationId: string;
  readerReference: string;
  onSearch: () => void;
  searchOpen: boolean;
  planReadingMode?: boolean;
  relatedPassageMode?: boolean;
  planReadingLabel?: string;
  tooltip: string;
  onMoveChapter: (direction: -1 | 1) => void;
  readerIconHoverProps: (label: string) => any;
  hideReaderTooltip: () => void;
};

export function BibleReaderControls({
  styles,
  notesControl,
  reading,
  book,
  chapter,
  openPanel,
  focus,
  setFocus,
  darkMode,
  phoneLayout,
  translationId,
  readerReference,
  onSearch,
  searchOpen,
  planReadingMode,
  relatedPassageMode,
  planReadingLabel,
  tooltip,
  onMoveChapter,
  readerIconHoverProps,
  hideReaderTooltip,
}: BibleReaderControlsProps) {
  const { width } = useWindowDimensions();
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
        <View style={[row, { justifyContent: "flex-end" }]}>
          {notesControl && <PrivateNotesControl dark={reading.dark} {...notesControl} />}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Exit focus mode"
            onPress={() => setFocus(false)}
            style={[row, { alignSelf: "flex-end", gap: 8, minHeight: 44 }]}
          >
            <Text style={{ color: blue, fontWeight: "600" }}>Exit focus mode</Text>
            <Ionicons name="contract-outline" size={18} color={blue} />
          </Pressable>
        </View>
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
              {phoneLayout && book.length > (width < 360 ? 5 : 9) ? "Bible" : book}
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
            setFocus(true);
          })}
          {tool(
            searchOpen ? "Hide Scripture search" : "Show Scripture search",
            "search-outline",
            onSearch,
            searchOpen,
          )}
          {tool("Reader actions", "ellipsis-horizontal", () => openPanel("Reader actions"))}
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

    </>
  );
}
