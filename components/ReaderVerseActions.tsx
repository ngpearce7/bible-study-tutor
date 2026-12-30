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

export function ReaderVerseActions({ actions: a, dark }: { actions: ReaderSelectionActions; dark: boolean }) {
  const [palette, setPalette] = useState<number[]>();
  const [wide, setWide] = useState(false);
  const expanded = palette === a.verses;
  const ink = dark ? "#f6f2ed" : "#244a70";
  const muted = dark ? "#d5c9b9" : "#50647c";
  const count = a.verses.length;
  const split = a.verses[count - 1] - a.verses[0] + 1 !== count;
  function action(
    label: string,
    icon: React.ComponentProps<typeof Ionicons>["name"],
    onPress: () => void,
    active = false,
  ) {
    const color = active ? "white" : ink;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={icon === "color-palette-outline" ? { expanded } : undefined}
        onPress={onPress}
        style={({ pressed }) => ({
          flexBasis: wide ? "15%" : "30%",
          flexGrow: 1,
          minHeight: 48,
          paddingVertical: 5,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          gap: 3,
          backgroundColor: active ? "#244a70" : dark ? "#383634" : "#ebf3f8",
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Ionicons name={icon} color={color} size={17} />
        <Text style={{ color, fontWeight: "600", fontSize: 12, textAlign: "center" }}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <View
      style={{ width: "100%", gap: 6 }}
      onLayout={(event) => setWide(event.nativeEvent.layout.width >= 540)}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <Text style={{ color: ink, fontWeight: "700", fontSize: 15 }}>{a.reference}</Text>
          <Text style={{ color: muted, fontSize: 12 }}>
            {count} verse{count === 1 ? "" : "s"} selected
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel Bible verse selection"
          onPress={a.clear}
          style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name="close-outline" size={23} color={ink} />
        </Pressable>
      </View>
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
        {a.undo && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Undo last selection change"
            onPress={a.undo}
            style={{ minHeight: 44, minWidth: 48, justifyContent: "center", alignItems: "center" }}
          >
            <Text style={{ fontWeight: "600", color: ink }}>Undo</Text>
          </Pressable>
        )}
      </View>
      {split && (
        <Text style={{ fontSize: 13, color: muted }}>
          Study, Bookmark and Note use the full range, including skipped verses.
        </Text>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {action("Study", "book-outline", a.study, true)}
        {action(
          a.bookmarked ? "Bookmarked" : "Bookmark",
          a.bookmarked ? "bookmark" : "bookmark-outline",
          a.bookmark,
        )}
        {action(a.noted ? "Edit note" : "Note", a.noted ? "document-text" : "document-text-outline", a.note)}
        {a.highlight &&
          action(
            "Highlight",
            "color-palette-outline",
            () => setPalette(expanded ? undefined : a.verses),
            expanded,
          )}
        {action(
          a.memorised ? "In Memory" : "Memory",
          a.memorised ? "sparkles" : "sparkles-outline",
          a.memory,
        )}
        {action("Print", "print-outline", a.print)}
      </View>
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
