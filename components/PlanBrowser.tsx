import { useMemo, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { bibleBooks } from "@/data/bibleBooks";
import type { BibleReadingPlanGroup } from "@/data/bibleReadingPlanView";
import type { BibleReadingPlan } from "@/data/bibleReadingPlanTypes";
import { dailyTimes, durations, emptyPlanFilters, matchesPlan, planSearchEntry, type FilterKey } from "@/data/planFilters";
import { theme } from "./theme";

type Sections = Record<string, boolean>;
type Props = {
  groups: BibleReadingPlanGroup[];
  dark: boolean;
  getDetails: (plan: BibleReadingPlan) => { estimatedTime: string };
  children: (groups: BibleReadingPlanGroup[], sections: Sections | null, toggle: (id: string) => void) => ReactNode;
};
const labels: Record<FilterKey, string> = { duration: "Duration", time: "Daily time", book: "Bible book", topic: "Topic" };
const keys = Object.keys(labels) as FilterKey[];

export function PlanBrowser({ groups, dark, getDetails, children }: Props) {
  const [filters, setFilters] = useState(emptyPlanFilters);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FilterKey | null>(null);
  const [bookQuery, setBookQuery] = useState("");
  const [sections, setSections] = useState<Sections>({});
  const colors = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const surface = { backgroundColor: colors.surface, borderColor: colors.line };
  const input = [s.input, surface, { color: colors.ink }];
  const count = keys.filter(key => filters[key]).length;
  const searching = count > 0 || !!filters.query.trim();
  const index = useMemo(() => {
    const entries = new Map<BibleReadingPlan, ReturnType<typeof planSearchEntry>>();
    if (open || searching) {
      for (const group of groups) for (const plan of group.plans) {
        entries.set(plan, planSearchEntry(plan, plan.estimatedTime || getDetails(plan).estimatedTime));
      }
    }
    return entries;
  }, [groups, getDetails, open, searching]);
  const results = searching ? groups.map(group => ({
    ...group, plans: group.plans.filter(plan => matchesPlan(index.get(plan)!, filters))
  })).filter(group => group.plans.length) : groups;
  const total = results.reduce((sum, group) => sum + group.plans.length, 0);
  const options = {
    duration: durations,
    time: dailyTimes,
    topic: [...new Set(Array.from(index.values(), entry => entry.topic).filter(Boolean))].sort(),
    book: bibleBooks.filter(book => book.toLowerCase().includes(bookQuery.trim().toLowerCase()))
  };
  const update = (key: FilterKey | "query", value: string) => {
    setFilters(current => ({ ...current, [key]: value }));
    setSections({});
  };
  const chip = (label: string, selected: boolean, press: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }} onPress={press}
      style={[s.chip, surface, selected && { backgroundColor: accent, borderColor: accent }]}>
      <Text style={[s.text, { color: selected ? (dark ? theme.dark.page : "#fff") : accent }]}>{label}</Text>
    </Pressable>
  );
  return <>
    <View style={s.row}>
      <TextInput accessibilityLabel="Search reading plans" placeholder="Search plans" placeholderTextColor={colors.muted}
        autoCorrect={false} value={filters.query} onChangeText={value => update("query", value)} style={input} />
      <Pressable accessibilityRole="button" accessibilityLabel="Filters" aria-expanded={open}
        onPress={() => { setOpen(!open); setCategory(null); }} style={[s.chip, surface]}>
        <Text style={[s.text, { color: accent }]}>Filters{count ? ` (${count})` : ""} {open ? "−" : "+"}</Text>
      </Pressable>
    </View>
    {open && <View style={[s.panel, surface]}>
      <View style={s.row}>
        {keys.map(key => chip(filters[key] || labels[key], category === key || !!filters[key], () => {
          setCategory(category === key ? null : key);
          setBookQuery("");
        }))}
      </View>
      {category && <>
        {category === "time" && <Text style={{ color: colors.muted }}>Based on the upper reading time estimate, excluding reflection.</Text>}
        {category === "book" && <View style={s.row}>
          <TextInput accessibilityLabel="Find a Bible book" placeholder="Type a book name" value={bookQuery}
            placeholderTextColor={colors.muted} onChangeText={setBookQuery} style={input} />
        </View>}
        <ScrollView style={s.options} contentContainerStyle={s.row} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          {chip("Any " + labels[category].toLowerCase(), !filters[category], () => { update(category, ""); setCategory(null); })}
          {options[category].map(value => chip(value, filters[category] === value, () => {
            update(category, value);
            setCategory(null);
          }))}
          {!options[category].length && <Text style={{ color: colors.muted }}>No matching books</Text>}
        </ScrollView>
      </>}
    </View>}
    {searching && <View style={s.row}>
      <Text accessibilityLiveRegion="polite" style={[s.summary, { color: colors.muted }]}>
        {total ? `${total} ${total === 1 ? "plan" : "plans"} found` : "No matching plans"}
        {!open && count > 0 ? " · " + keys.map(key => filters[key]).filter(Boolean).join(" · ") : ""}
      </Text>
      <Pressable accessibilityRole="button" onPress={() => {
        setFilters(emptyPlanFilters); setCategory(null); setSections({}); setOpen(false);
      }} style={s.clear}>
        <Text style={[s.text, { color: accent }]}>Clear all</Text>
      </Pressable>
    </View>}
    {children(results, searching ? sections : null, id => setSections(current => ({ ...current, [id]: !(current[id] ?? true) })))}
  </>;
}

const s = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  options: { maxHeight: 208 },
  panel: { gap: 12, borderWidth: 1, borderRadius: 14, padding: 12 },
  input: { flex: 1, minWidth: 100, minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
  chip: { minHeight: 44, borderWidth: 1, borderRadius: 22, justifyContent: "center", paddingHorizontal: 13, maxWidth: "100%" },
  text: { fontSize: 14, fontWeight: "600" },
  summary: { flex: 1, fontSize: 14, lineHeight: 20 },
  clear: { minHeight: 44, justifyContent: "center", paddingHorizontal: 6 }
});
