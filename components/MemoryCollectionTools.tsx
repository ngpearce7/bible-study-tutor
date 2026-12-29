import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { collectionOrders, collectionReviewLabel, type CollectionOrder } from "@/data/memoryCollectionView";
import { isMemoryVerseDue, type MemoryBrowseStatusFilter } from "@/data/memory";
import { theme } from "./theme";

type Direction = "oldest" | "newest";
type Tools = {
  dark: boolean; phone: boolean;
  search: string; setSearch: (value: string) => void;
  filtersOpen: boolean; toggleFilters: () => void;
  filterSummary: string; filtersActive: boolean; resetFilters: () => void;
  status: MemoryBrowseStatusFilter; setStatus: (value: MemoryBrowseStatusFilter) => void;
  total: number; due: number;
  order: CollectionOrder; setOrder: (order: CollectionOrder) => void;
  dueSort: Direction; upcomingSort: Direction;
  setDueSort: (value: Direction) => void; setUpcomingSort: (value: Direction) => void;
};

export function MemoryCollectionTools(p: Tools) {
  const [sorting, setSorting] = useState(false);
  const palette = p.dark ? theme.dark : theme.light;
  const accent = p.dark ? theme.dark.bronze : theme.brand.navy;
  const sortOpen = sorting && !p.filtersOpen;
  const directionLabel = (direction: Direction) => direction === "oldest" ? "soonest first" : "latest first";
  const reviewOrder = p.status === "due" ? directionLabel(p.dueSort)
    : p.status === "learning" ? directionLabel(p.upcomingSort)
    : p.dueSort === p.upcomingSort ? directionLabel(p.dueSort)
    : `due ${directionLabel(p.dueSort)}, upcoming ${directionLabel(p.upcomingSort)}`;
  const control = { borderColor: palette.line, backgroundColor: palette.surface };
  function chip(label: string, selected: boolean, press: () => void, name = label) {
    return <Pressable key={label} accessibilityRole="button" accessibilityLabel={name} aria-pressed={selected}
      onPress={press} style={[s.chip, { backgroundColor: selected ? (p.dark ? theme.dark.selected : theme.brand.navy) : p.dark ? theme.dark.raised : theme.light.soft }]}>
      <Text style={[s.small, { color: selected ? (p.dark ? accent : "#fff") : palette.muted }]}>{label}</Text>
    </Pressable>;
  }
  function direction(title: string, value: Direction, set: (v: Direction) => void) {
    return <View style={[s.row, s.wrap]}>
      <Text style={{ color: palette.ink, fontWeight: "600", minWidth: 80 }}>{title}</Text>
      {chip("Soonest", value === "oldest", () => set("oldest"), title + " soonest first")}
      {chip("Latest", value === "newest", () => set("newest"), title + " latest first")}
    </View>;
  }
  return <View style={{ gap: p.phone ? 6 : 10 }}>
    <View style={s.row}>
      <View style={[s.row, s.search, control]}>
        <Ionicons name="search-outline" size={17} color={accent} />
        <TextInput accessibilityLabel="Search this collection by reference or verse text" placeholder={p.phone ? "Search verses" : "Search this collection by reference or verse text"}
          autoCorrect={false} autoCapitalize="none" returnKeyType="search" value={p.search} onChangeText={p.setSearch} placeholderTextColor={palette.muted} style={{ flex: 1, minWidth: 0, fontSize: 16, color: palette.ink }} />
        {!!p.search && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" style={s.clear} onPress={() => p.setSearch("")}>
          <Ionicons name="close" size={18} color={palette.muted} />
        </Pressable>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Filter verses" aria-expanded={p.filtersOpen}
        onPress={() => { setSorting(false); p.toggleFilters(); }}
        style={[s.tool, control, (p.filtersOpen || p.filtersActive) && { borderColor: accent }]}>
        <Ionicons name="options-outline" size={19} color={accent} />
        {!p.phone && <Text style={[s.small, { color: accent }]}>Filters</Text>}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Sort verses" aria-expanded={sortOpen}
        onPress={() => { if (p.filtersOpen) p.toggleFilters(); setSorting(!sortOpen); }}
        style={[s.tool, control, (sortOpen || p.order !== "Review date") && { borderColor: accent }]}>
        <Ionicons name="swap-vertical" size={18} color={accent} />
        {!p.phone && <Text style={[s.small, { color: accent }]}>Sort</Text>}
      </Pressable>
    </View>
    {sortOpen && <View style={[s.panel, control]}>
      <Text style={{ fontWeight: "700", color: palette.ink }}>Sort by</Text>
      <View style={[s.row, s.wrap]}>
        {collectionOrders.map(order => chip(order, order === p.order, () => { p.setOrder(order); if (order !== "Review date" && order !== "Least memorised") setSorting(false); }))}
      </View>
      {p.order === "Review date" && <>
        {direction("Due", p.dueSort, p.setDueSort)}
        {direction("Upcoming", p.upcomingSort, p.setUpcomingSort)}
      </>}
      {p.order === "Least memorised" && <Text style={{ color: palette.muted }}>Unmemorised verses first, then fewest reviews and lowest practice step.</Text>}
    </View>}
    <View style={[s.row, s.wrap]}>
      {chip("All (" + p.total + ")", p.status === "all", () => p.setStatus("all"))}
      {chip("Due (" + p.due + ")", p.status === "due", () => p.setStatus("due"))}
      {chip("Upcoming (" + (p.total - p.due) + ")", p.status === "learning", () => p.setStatus("learning"))}
    </View>
    {p.filtersActive && <View style={[s.row, s.wrap]}>
      <Text style={[s.small, { flex: 1, color: palette.muted }]}>
        {[p.filterSummary, p.status === "due" ? "Due" : p.status === "learning" ? "Upcoming" : ""].filter(Boolean).join(" · ")}
      </Text>
      <Pressable accessibilityRole="button" onPress={p.resetFilters} style={s.action}>
        <Text style={[s.small, { color: accent }]}>Reset filters</Text>
      </Pressable>
    </View>}
    {p.order === "Review date" ? (
      <Text style={[s.small, { color: palette.muted }]}>Review date · {reviewOrder}</Text>
    ) : (
      <Pressable accessibilityRole="button" accessibilityLabel={p.order + ", restore review date order"}
        onPress={() => p.setOrder("Review date")} style={[s.row, s.action, { alignSelf: "flex-start" }]}>
        <Text style={[s.small, { color: accent }]}>{p.order}</Text><Ionicons name="close-circle-outline" size={16} color={accent} />
      </Pressable>
    )}
  </View>;
}

type Summary = {
  dark: boolean; phone: boolean; expanded: boolean; translation: string;
  verse: { reference: string; status: string; reviewCount?: number; nextReviewAt?: number; verseText: string };
  toggle: () => void; practice: () => void;
};

export function CollectionVerseSummary({ dark, phone, expanded, translation, verse, toggle, practice }: Summary) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const due = isMemoryVerseDue(verse);
  const date = collectionReviewLabel(verse);
  const overdue = date.endsWith("overdue");
  return <View style={[{ gap: 6 }, !phone && { flexDirection: "row", alignItems: "center", gap: 16 }]}>
    <Pressable accessibilityRole="button" aria-expanded={expanded} onPress={toggle}
      style={[{ gap: 6, minHeight: 40, justifyContent: "center" }, !phone && { flex: 1 }]}>
      <View style={s.row}>
        <View style={[s.row, s.wrap, { flex: 1 }]}>
          <Text style={{ color: palette.ink, fontSize: 18, fontWeight: "700" }}>{verse.reference}</Text>
          <Text style={[s.small, { color: palette.muted }]}>{translation}</Text>
          {!phone && <View style={{ flex: 1 }} />}
          <Text style={[s.badge, overdue
            ? { color: dark ? "#f3c48c" : theme.light.bronzeText, backgroundColor: dark ? "#402e1b" : "#fff1dc" }
            : due ? { color: dark ? "#bddfff" : theme.brand.navy, backgroundColor: dark ? "#20374e" : theme.light.selected }
            : { color: palette.muted, backgroundColor: dark ? theme.dark.raised : theme.light.page }]}>{date}</Text>
        </View>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color={accent} />
      </View>
      {!expanded && <Text numberOfLines={2} style={{ color: palette.ink, fontSize: 15, lineHeight: 23 }}>{verse.verseText}</Text>}
    </Pressable>
    {!expanded && <Pressable accessibilityRole="button" accessibilityLabel={"Practice " + verse.reference} onPress={practice}
      style={[s.row, { alignSelf: phone ? "flex-end" : "center", minHeight: 40, paddingHorizontal: 10, borderRadius: 20, backgroundColor: dark ? theme.dark.raised : theme.light.soft }]}>
      <Ionicons name="school-outline" size={17} color={accent} />
      <Text style={{ color: accent, fontWeight: "700" }}>Practice</Text>
    </Pressable>}
  </View>;
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  wrap: { flexWrap: "wrap" },
  search: { minWidth: 0, flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, paddingLeft: 10, paddingRight: 4 },
  action: { minHeight: 44, justifyContent: "center" },
  clear: { width: 40, minHeight: 42, justifyContent: "center", alignItems: "center" },
  tool: { minHeight: 44, minWidth: 44, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderRadius: 12 },
  panel: { gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
  chip: { paddingHorizontal: 9, minHeight: 38, justifyContent: "center", borderRadius: 20 },
  small: { fontSize: 13, fontWeight: "600" },
  badge: { fontSize: 12, fontWeight: "700", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 14, overflow: "hidden" }
});
