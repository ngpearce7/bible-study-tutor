import { theme } from "./theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { VerseHighlightActions, type VerseHighlightColor } from "./VerseHighlightActions";

export type ReaderSelectionActions = {
  reference: string;
  verses: number[];
  bookmarked: boolean;
  noted: boolean;
  memorised: boolean;
  clear: () => void;
  compare: () => void;
  context: () => void;
  undo?: () => void;
  study: () => void;
  bookmark: () => void;
  note: () => void;
  print: () => void;
  memory: () => void;
  highlight?: (color: VerseHighlightColor | null) => void;
};

export function ReaderVerseActions({
  actions: a,
  dark,
  mobile = false,
}: {
  actions: ReaderSelectionActions;
  dark: boolean;
  mobile?: boolean;
}) {
  const [palette, setPalette] = useState<number[]>();
  const [wide, setWide] = useState(false);
  const [moreFor, setMoreFor] = useState<number[]>();
  const more = mobile && moreFor === a.verses;
  const expanded = palette === a.verses && !!a.highlight;
  const ink = dark ? "#f6f2ed" : "#244a70";
  const muted = dark ? "#d5c9b9" : "#50647c";
  const count = a.verses.length;
  const split = a.verses[count - 1] - a.verses[0] + 1 !== count;
  function action(
    label: string,
    icon: React.ComponentProps<typeof Ionicons>["name"],
    onPress: () => void,
    active = false,
    options: { name?: string; expanded?: boolean; primary?: boolean } = {},
  ) {
    const color = active ? (dark ? theme.dark.page : theme.light.surface) : ink;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={options.name ?? label}
        aria-expanded={options.expanded}
        onPress={onPress}
        style={({ pressed }) => ({
          flexBasis: mobile && options.primary ? "22%" : wide ? "15%" : "30%",
          minWidth: 44,
          flexGrow: 1,
          minHeight: mobile ? 44 : 48,
          paddingVertical: mobile ? 4 : 5,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          gap: 3,
          backgroundColor: active ? (dark ? theme.dark.bronze : theme.brand.navy) : dark ? theme.dark.raised : theme.light.soft,
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Ionicons name={icon} color={color} size={17} />
        <Text style={{ color, fontWeight: "600", fontSize: 12, textAlign: "center" }}>{label}</Text>
      </Pressable>
    );
  }
  const undo = a.undo && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Undo last selection change"
      onPress={a.undo}
      style={{ minHeight: 44, minWidth: 48, justifyContent: "center", alignItems: "center" }}
    >
      <Text style={{ fontWeight: "600", color: ink }}>Undo</Text>
    </Pressable>
  );
  const study = action("Study", "book-outline", a.study, true, { primary: true });
  const note = action(
    a.noted ? "Edit note" : "Note",
    a.noted ? "document-text" : "document-text-outline",
    a.note,
    false,
    { primary: true },
  );
  const highlight =
    a.highlight &&
    action(
      "Highlight",
      "color-palette-outline",
      () => {
        setMoreFor(undefined);
        setPalette(expanded ? undefined : a.verses);
      },
      expanded,
      { primary: true, expanded },
    );
  const bookmark = action(
    a.bookmarked ? "Bookmarked" : "Bookmark",
    a.bookmarked ? "bookmark" : "bookmark-outline",
    a.bookmark,
  );
  const memory = action(
    a.memorised ? "In Memory" : "Memory",
    a.memorised ? "sparkles" : "sparkles-outline",
    a.memory,
  );
  const print = action("Print", "print-outline", a.print);
  return (
    <View
      style={{ width: "100%", gap: mobile ? 4 : 6 }}
      onLayout={(event) => setWide(event.nativeEvent.layout.width >= 540)}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <Text style={{ color: ink, fontWeight: "700", fontSize: 15 }}>{a.reference}</Text>
          <Text style={{ color: muted, fontSize: 12 }}>
            {count} verse{count === 1 ? "" : "s"} selected
          </Text>
        </View>
        {mobile && undo}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel Bible verse selection"
          onPress={a.clear}
          style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name="close-outline" size={23} color={ink} />
        </Pressable>
      </View>
      {!mobile && (
        <View
          style={{
            flexDirection: "row",
            gap: 8,
            justifyContent: "space-evenly",
            borderTopWidth: 1,
            borderTopColor: dark ? "#514b42" : "#dce4ea",
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Passage context and cross-references"
            onPress={a.context}
            style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 4 }}
          >
            <Text style={{ color: ink, fontWeight: "700", fontSize: 13 }}>Context</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compare selected verses"
            onPress={a.compare}
            style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 4 }}
          >
            <Text style={{ color: ink, fontWeight: "700", fontSize: 13 }}>Compare</Text>
          </Pressable>
          {undo}
        </View>
      )}
      {split && (
        <Text style={{ fontSize: 13, color: muted }}>
          Study, Bookmark and Note use the full range, including skipped verses.
        </Text>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {study}
        {!mobile && bookmark}
        {mobile ? highlight : note}
        {mobile ? note : highlight}
        {mobile ? (
          action(
            more ? "Less" : "More",
            more ? "chevron-up" : "ellipsis-horizontal",
            () => {
              setPalette(undefined);
              setMoreFor(more ? undefined : a.verses);
            },
            more,
            { name: more ? "Show fewer verse actions" : "More verse actions", expanded: more, primary: true },
          )
        ) : (
          <>
            {memory}
            {print}
          </>
        )}
      </View>
      {more && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {action("Context", "git-branch-outline", a.context, false, {
            name: "Passage context and cross-references",
          })}
          {action("Compare", "copy-outline", a.compare, false, { name: "Compare selected verses" })}
          {bookmark}
          {memory}
          {print}
        </View>
      )}
      {expanded && a.highlight && (
        <VerseHighlightActions
          darkMode={dark}
          onChoose={(color) => {
            setPalette(undefined);
            a.highlight?.(color);
          }}
        />
      )}
    </View>
  );
}
