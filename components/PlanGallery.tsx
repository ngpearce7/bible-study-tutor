import { useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import type { BibleReadingPlan } from "@/data/bibleReadingPlanTypes";
import type { BibleReadingPlanGroup } from "@/data/bibleReadingPlanView";
import { seasonalPlanIds } from "@/data/seasons";
import { features } from "./SeasonalHome";
import { theme } from "./theme";
import john from "../assets/plans/john.png";
import path from "../assets/plans/path.png";
import book from "../assets/plans/book.png";
import mountains from "../assets/plans/mountains.png";
import prayer from "../assets/plans/prayer.png";
import scroll from "../assets/plans/scroll.png";
import desert from "../assets/plans/desert.png";
import lamp from "../assets/plans/lamp.png";
import harp from "../assets/plans/harp.png";
import rome from "../assets/plans/rome.png";
import letters from "../assets/plans/letters.png";
import stack from "../assets/plans/stack.png";
import vine from "../assets/plans/vine.png";

type Group = BibleReadingPlanGroup["id"];
type Illustration = { image: ImageSourcePropType; paper: string; night: string };
const sea = { image: john, paper: "#e5f1f4", night: "#192e38" };
const sunrise = { image: path, paper: "#faf0df", night: "#382b20" };
const bible = { image: book, paper: "#eeedf7", night: "#26243a" };
const olive = { image: prayer, paper: "#ebf4ee", night: "#172e25" };
const psalms = { image: harp, paper: "#f8ebed", night: "#38242a" };
const wisdom = { ...bible, image: lamp };
const journey = { ...sea, image: mountains };
const epistle = { ...olive, image: letters };
const categories: Record<Group, Illustration> = {
  start: sunrise, seasonal: features.advent, books: { ...sunrise, image: scroll },
  life: olive, story: { ...sunrise, image: desert }, whole: journey,
  intensive: { ...sea, image: stack }, custom: epistle, paused: bible
};
const covers: Record<string, Illustration> = {
  "john-21": sea, "seven-days-new-believers": sunrise, "beginner-bible": bible,
  "romans-16": { ...sunrise, image: rome }, "acts-early-church": sea, "pauls-letters-overview": epistle,
  "psalms-30": psalms, "ten-days-psalms": psalms, "psalms-prayer-21-v2": psalms, "life-of-david": psalms,
  "proverbs-31": wisdom, "fourteen-days-proverbs": wisdom, "fourteen-days-wisdom": wisdom,
  "wisdom-decisions": wisdom, "psalms-proverbs-365-v2": wisdom, "abiding-in-christ": { ...olive, image: vine },
  "bible-1-year-chronological": categories.story, "bible-old-new-365-v2": bible,
  "new-testament-90": bible, "new-testament-365-v2": bible, "new-testament-30": bible,
  "gospels-40": sea, "life-of-jesus": sea, "fourteen-days-life-of-jesus": sea,
  "romans-road": { ...sunrise, image: rome }, "seven-days-peace": sea, "anxiety-peace": sea,
  "fourteen-days-faith": sunrise, "fourteen-days-anxiety-trust": journey, "identity-in-christ": epistle,
  "fourteen-days-grief-comfort": wisdom, "grief-comfort": wisdom, "chronological-overview": journey,
  "bible-story-30": bible, "bible-story-60": categories.books, "major-prophets-overview": categories.books,
  "advent-readings": features.advent, "holy-week-passion-week": features.holyWeek,
  "easter-resurrection-readings": features.easter,
  [seasonalPlanIds.advent]: features.advent, [seasonalPlanIds.christmas]: features.christmas,
  [seasonalPlanIds.holyWeek]: features.holyWeek, [seasonalPlanIds.easter]: features.easter
};

const introductions: Record<string, string> = {
  "john-21": "Read one chapter a day through John’s Gospel.",
  "seven-days-new-believers": "Explore grace, faith and following Jesus with His people.",
  "beginner-bible": "Trace the Bible’s major themes through ten readings."
};

export function planArtwork(plan: BibleReadingPlan, group: Group = "paused"): Illustration {
  return plan.source === "custom" ? epistle : covers[plan.id] ?? categories[plan.browseGroup ?? group];
}

export function PlanBanner({ plan, dark, compact, label, subtitle }: {
  plan: BibleReadingPlan; dark: boolean; compact: boolean; label?: string; subtitle: string;
}) {
  const art = planArtwork(plan);
  const colors = dark ? theme.dark : theme.light;
  return <View style={[s.banner, compact && s.tight, { backgroundColor: dark ? art.night : art.paper }]}>
    <Image accessible={false} source={art.image} style={compact ? s.smallImage : s.bannerImage} />
    <View style={[s.column, s.bannerCopy]}>
      {!!label && <Text style={[s.label, { color: dark ? theme.dark.bronze : theme.light.bronzeText }]}>{label}</Text>}
      <Text accessibilityRole="header" style={[compact ? s.name : s.phoneTitle, s.bold, { color: colors.ink }]}>{plan.title}</Text>
      <Text style={[s.body, { color: colors.muted }]}>{subtitle}</Text>
    </View>
  </View>;
}

export function PlanGroupIcon({ group }: { group: Group }) {
  return <Image accessible={false} source={categories[group].image} style={s.icon} />;
}

export function PlanGalleryHeader({ dark, phone, open, toggle }: {
  dark: boolean; phone: boolean; open: boolean; toggle: () => void;
}) {
  const colors = dark ? theme.dark : theme.light;
  return <View style={s.header}>
    <View style={s.heading}>
      <Text style={[s.label, { color: dark ? theme.dark.bronze : theme.light.bronzeText }]}>Reading paths</Text>
      <Text accessibilityRole="header" style={[s.title, phone && s.phoneTitle, { color: colors.ink }]}>Bible reading plans</Text>
    </View>
    <Pressable accessibilityRole="button" aria-expanded={open}
      accessibilityLabel={open ? "Hide custom reading plan form" : "Create custom reading plan"}
      onPress={toggle} style={({ pressed }) => [s.create, { backgroundColor: pressed ? colors.selected : colors.surface, borderColor: colors.line }]}>
      <Text style={[s.createText, { color: dark ? theme.dark.bronze : theme.brand.navy }]}>
        {open ? "− Close form" : "+ Custom plan"}
      </Text>
    </Pressable>
  </View>;
}

type Grid = { width: number | "100%"; compact: boolean };
export function planGrid(width: number, seasonal: boolean): Grid {
  const columns = seasonal ? (width >= 840 ? 4 : width >= 252 ? 2 : 1)
    : width >= 842 ? 3 : width >= 566 ? 2 : 1;
  return {
    width: columns === 1 ? "100%" : Math.floor((width - (columns - 1) * 12) / columns),
    compact: width < 566
  };
}

// Measure the space left after the sidebar, gutters and section padding.
export function PlanGrid({ seasonal, children }: { seasonal: boolean; children: (grid: Grid) => ReactNode }) {
  const [width, setWidth] = useState(0);
  return <View style={s.grid} onLayout={event => setWidth(Math.floor(event.nativeEvent.layout.width))}>
    {children(planGrid(width, seasonal))}
  </View>;
}

export function PlanCover({ plan, group, dark, grid, expanded, onDetails, time, children }: {
  plan: BibleReadingPlan; group: Group; dark: boolean; grid: Grid; expanded: boolean;
  onDetails: () => void; time: string; children: ReactNode;
}) {
  const art = planArtwork(plan, group);
  const colors = dark ? theme.dark : theme.light;
  const tint = { backgroundColor: dark ? art.night : art.paper };
  const ink = { color: colors.ink };
  const muted = { color: colors.muted };

  const days = plan.days.length + (plan.days.length === 1 ? " day" : " days");
  const minutes = time.split(";")[0].replace(/^About /, "").replace(/ minutes( reading)?$/, " min");
  if (expanded) {
    return <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.line, width: "100%" }]}>
      <PlanBanner plan={plan} dark={dark} compact={grid.compact}
        label={[plan.category, days + " · " + minutes + " a day"].filter(Boolean).join(grid.compact ? "\n" : " · ")}
        subtitle={plan.description || "Custom reading plan"} />
      {children}
    </View>;
  }
  if (group === "seasonal") {
    return <Pressable accessibilityRole="button" accessibilityLabel={`Show more details for ${plan.title}`}
      aria-expanded={false} onPress={onDetails}
      style={({ pressed }) => [s.tile, grid.compact && s.smallTile, tint, { width: grid.width, opacity: pressed ? 0.75 : 1 }]}>
      <Image accessible={false} source={art.image} style={s.smallImage} />
      <View style={[s.tileCopy, grid.compact && s.center]}>
        <Text style={[s.tileTitle, ink]}>{plan.title.split(" · ")[0]}</Text>
        <Text style={[s.body, muted]}>{days}</Text>
      </View>
    </Pressable>;
  }
  const mobile = grid.compact;
  const artwork = (
    <View style={[s.art, mobile && s.rail, tint]}>
      <Image accessible={false} source={art.image} style={mobile ? s.smallImage : s.image} />
    </View>
  );
  return <View style={[s.card, mobile && s.row, { backgroundColor: colors.surface, borderColor: colors.line, width: grid.width }]}>
    {mobile && artwork}
    <View style={mobile ? s.column : s.grow}>
      <View style={s.grow}>
        {!mobile && artwork}
        <View style={[s.copy, mobile && s.sideCopy]}>
          <Text style={[s.name, grid.compact && s.smallName, ink]}>{plan.title}</Text>
          <Text style={[s.body, muted]}>{introductions[plan.id] || plan.description || "Custom reading plan"}</Text>
          <Text style={[s.meta, muted]}>{days} · {minutes} a day</Text>
        </View>
      </View>
      {children}
    </View>
  </View>;
}

const s = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", padding: 18, gap: 16 },
  tight: { padding: 12, gap: 10, alignItems: "flex-start" },
  bannerImage: { width: 80, height: 80 },
  bannerCopy: { gap: 5 },
  bold: { fontWeight: "700" },
  header: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", justifyContent: "space-between", gap: 8, marginBottom: 12 },
  heading: { flexGrow: 1, flexBasis: 160, gap: 4 },
  label: { fontSize: 11, textTransform: "uppercase", fontWeight: "700", letterSpacing: 1, lineHeight: 15 },
  title: { fontSize: 28, fontWeight: "700", letterSpacing: -0.8 },
  phoneTitle: { fontSize: 21, letterSpacing: -0.6 },
  create: { minHeight: 44, paddingHorizontal: 13, borderWidth: 1, borderRadius: 24, justifyContent: "center" },
  createText: { fontSize: 14, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  icon: { width: 44, height: 44 },
  card: { borderRadius: 16, overflow: "hidden", borderWidth: 1, minWidth: 0, maxWidth: "100%" },
  grow: { flexGrow: 1 },
  column: { flex: 1, minWidth: 0 },
  row: { flexDirection: "row" },
  art: { alignItems: "center", paddingVertical: 12 },
  rail: { paddingHorizontal: 4 },
  image: { width: 94, height: 94 },
  smallImage: { width: 56, height: 56 },
  copy: { padding: 16, paddingBottom: 0, flexGrow: 1, gap: 6 },
  sideCopy: { padding: 12, paddingBottom: 4 },
  name: { fontSize: 18, fontWeight: "700", letterSpacing: -0.3 },
  smallName: { fontSize: 16 },
  body: { fontSize: 14, lineHeight: 20 },
  meta: { fontSize: 13, fontWeight: "600", marginTop: "auto", paddingTop: 6 },
  tile: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 12, gap: 10 },
  smallTile: { flexDirection: "column" },
  tileCopy: { flexShrink: 1, gap: 3 },
  center: { alignItems: "center" },
  tileTitle: { fontSize: 16, fontWeight: "700" }
});
