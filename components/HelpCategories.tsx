import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { findHelpGuides, helpTopics, type HelpFilter } from "@/data/helpGuides";
import { theme } from "./theme";
import popular from "../assets/help/popular.png";
import start from "../assets/help/start.png";
import bible from "../assets/help/bible.png";
import study from "../assets/help/study.png";
import editor from "../assets/help/editor.png";
import plans from "../assets/help/plans.png";
import memory from "../assets/help/memory.png";
import journal from "../assets/help/journal.png";
import account from "../assets/help/account.png";
import privacy from "../assets/help/privacy.png";
import community from "../assets/help/community.png";
import printing from "../assets/help/printing.png";
import seasons from "../assets/help/seasons.png";
import troubleshooting from "../assets/help/troubleshooting.png";
import all from "../assets/help/all.png";

const paper = {
  sea: ["#e5f1f4", "#192e38"], sunrise: ["#faf0df", "#382b20"],
  lavender: ["#eeedf7", "#26243a"], olive: ["#ebf4ee", "#172e25"], rose: ["#f8ebed", "#38242a"]
};
const covers: Record<HelpFilter, [ImageSourcePropType, keyof typeof paper]> = {
  Popular: [popular, "sunrise"], "Getting started": [start, "olive"], Bible: [bible, "lavender"],
  Study: [study, "sea"], Editor: [editor, "sunrise"], Plans: [plans, "sea"],
  Memory: [memory, "rose"], Journal: [journal, "sunrise"], Account: [account, "olive"],
  Privacy: [privacy, "lavender"], Community: [community, "olive"], "Resources & printing": [printing, "sea"],
  Seasons: [seasons, "lavender"], Troubleshooting: [troubleshooting, "sunrise"], All: [all, "olive"]
};
const filters: HelpFilter[] = ["Popular", ...helpTopics, "All"];
const counts = new Map(filters.map(label => [label, findHelpGuides(label, "").length]));

export function HelpCategories({ filter, choose, dark, phone }: {
  filter: HelpFilter; choose: (label: HelpFilter) => void; dark: boolean; phone: boolean;
}) {
  const [width, setWidth] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const compact = phone || width < 510;
  const columns = compact ? 2 : width < 970 ? 3 : 5;
  const cardWidth = Math.floor((width + 8) / columns) - 8;
  const narrow = cardWidth < 144;
  const collapsible = columns < 5;
  const shortList: HelpFilter[] = ["Popular", "Getting started", "Editor", "Troubleshooting"];
  if (columns === 3) shortList.push("Bible", "Privacy");
  if (!shortList.includes(filter)) shortList[1] = filter;
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  return (
    <View style={s.grid} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {(collapsible && !expanded ? shortList : filters).map(label => {
        const active = filter === label;
        const [image, tone] = covers[label];
        const count = counts.get(label);
        const title = label === "Troubleshooting" && cardWidth < 190 ? "Fix a problem" : label;
        return (
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={`Show ${label} help topics${label !== title ? " · " + title : ""}`}
            accessibilityState={{ selected: active }} aria-pressed={active}
            onPress={() => { choose(label); setExpanded(false); }}
            style={({ pressed }) => [s.card, compact && s.compact, narrow && s.narrow, {
              width: width ? cardWidth : "48%",
              backgroundColor: active ? theme.brand.navy : paper[tone][dark ? 1 : 0],
              borderColor: active ? (dark ? theme.dark.bronze : theme.brand.navy) : palette.line,
              opacity: pressed ? 0.75 : 1
            }]}>
            <Image source={image} accessible={false} style={[s.image, compact && s.smallImage, narrow && s.tinyImage]} />
            <View style={s.copy}>
              <Text style={[s.label, compact && s.smallLabel, narrow && s.tinyLabel, { color: active ? "white" : palette.ink }]}>{title}</Text>
              <Text style={[s.count, { color: active ? "#deecfa" : palette.muted }]}>{count} {count === 1 ? "guide" : "guides"}</Text>
            </View>
          </Pressable>
        );
      })}
      {collapsible && <Pressable accessibilityRole="button" aria-expanded={expanded} accessibilityState={{ expanded }}
        accessibilityLabel={expanded ? "Show fewer topics" : "Browse all topics"}
        onPress={() => setExpanded(!expanded)} style={s.more}>
        <Text style={[s.label, { color: accent }]}>{expanded ? "Show fewer topics" : "Browse all topics"}</Text>
        <Ionicons name={expanded ? "chevron-up-outline" : "chevron-down-outline"} size={16} color={accent} />
      </Pressable>}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { flexDirection: "row", alignItems: "center", borderRadius: 13, padding: 10, gap: 9, borderWidth: 1, minHeight: 72 },
  compact: { padding: 7, gap: 6, minHeight: 64 },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  label: { fontSize: 14, fontWeight: "700" },
  narrow: { padding: 5, gap: 4 },
  tinyImage: { width: 28, height: 28 },
  tinyLabel: { fontSize: 12 },
  smallLabel: { fontSize: 13 },
  count: { fontSize: 12 },
  image: { width: 46, height: 46 },
  smallImage: { width: 36, height: 36 },
  more: { width: "100%", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, minHeight: 38 }
});
