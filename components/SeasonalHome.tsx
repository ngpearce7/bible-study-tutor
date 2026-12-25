import { resourceLinkProps } from "./resourceLink";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import advent from "../assets/seasons/advent.png";
import christmas from "../assets/seasons/christmas.png";
import holyWeek from "../assets/seasons/holyWeek.png";
import easter from "../assets/seasons/easter.png";
import { seasonalDefaults, seasonalPlanIds, seasonForDay, type Season, type SeasonalPreferences } from "@/data/seasons";
import { theme } from "./theme";

export const features = {
  advent: {
    image: advent, guide: "/advent-bible-study", title: "A King whose reign will never end", reference: "Luke 1:26-38",
    question: "What does Gabriel tell Mary about Jesus and the throne of David? How does Mary respond to God’s promise?",
    overlay: "#1d1747", accent: "#e1ccff", ink: "#4d3781", paper: "#f3effb", night: "#272338"
  },
  christmas: {
    image: christmas, guide: "/christmas-bible-study", title: "Good news for the shepherds", reference: "Luke 2:1-20",
    question: "How does the angel describe the child in verse 11? What do the shepherds do after they find Him in the manger?",
    overlay: "#072e27", accent: "#ffe0a0", ink: "#175741", paper: "#edf6ef", night: "#162d26"
  },
  holyWeek: {
    image: holyWeek, guide: "/holy-week-bible-study", title: "At the foot of the cross", reference: "Mark 15:21-41",
    question: "What would the mockers have Jesus do to prove His identity? What does the centurion say after seeing how He dies?",
    overlay: "#371926", accent: "#f7caa9", ink: "#74334a", paper: "#fbf0ee", night: "#322129"
  },
  easter: {
    image: easter, guide: "/easter-bible-study", title: "Mary sees the risen Lord", reference: "John 20:1-18",
    question: "What does Mary think has happened to Jesus’ body? When does she recognise Him, and what does she tell the disciples?",
    overlay: "#0b3145", accent: "#ffdf92", ink: "#165571", paper: "#eaf5fa", night: "#162b36"
  }
} satisfies Record<Season, object>;

// Metro exports the web artwork as a content-addressed URI. Start its
// download while the profile loads. Native artwork is bundled locally.
export function preloadSeasonalArt(day: string) {
  if (Platform.OS !== "web") return;
  const { season } = seasonForDay(day, seasonalDefaults);
  if (!season) return;
  const source = features[season.id].image;
  const uri = typeof source === "object" && "uri" in source ? source.uri : undefined;
  if (uri) Image.prefetch(uri).catch(() => undefined);
}

export function homeSeason(day: string, preferences: SeasonalPreferences, dark: boolean) {
  const { season, reading, memory } = seasonForDay(day, preferences);
  if (!season) return null;
  const feature = features[season.id];
  const palette = preferences.seasonalThemes ? {
    overlay: { backgroundColor: feature.overlay + (dark ? "dc" : "bd") },
    highlight: { color: feature.accent },
    button: { backgroundColor: feature.accent },
    ink: dark ? feature.accent : feature.ink,
    paper: dark ? feature.night : feature.paper
  } : null;
  return { feature, seasonId: season.id, memory, planId: seasonalPlanIds[season.id], label: season.label, palette, reading, dark };
}

export function SeasonalFeature({ current, onRead, onPlan, onMemory, loading, preview = false }: {
  preview?: boolean;
  current: ReturnType<typeof homeSeason>;
  loading?: boolean;
  onMemory?: (season: Season) => void;
  onPlan?: (id: string) => void;
  onRead?: (reference: string) => void;
}) {
  if (!current?.reading && !current?.memory) return null;
  const { feature, palette, label, dark } = current;
  const ink = palette?.ink ?? (dark ? theme.dark.bronze : theme.brand.navy);
  const backgroundColor = palette?.paper ?? (dark ? theme.dark.surface : theme.light.soft);
  const text = dark ? theme.dark : theme.light;
  const action = "Read " + feature.reference.replace("-", "–");
  return (
    <View style={[s.panel, { backgroundColor }]}>
      {palette && <Image accessible={false} source={feature.image} style={s.art} />}
      <View style={s.copy}>
        <Text style={[s.label, { color: ink }]}>{label}</Text>
        <Text accessibilityRole="header" style={[s.title, { color: text.ink }]}>{current.reading ? feature.title : "Four passages to memorise"}</Text>
        {current.reading && <Text style={[s.question, { color: text.ink }]}>{feature.question}</Text>}
        <View style={s.actions}>
          {current.reading && <>
            <Pressable accessibilityRole="button" accessibilityLabel={loading ? "Loading Bible reader" : action} disabled={!onRead || loading}
              accessibilityState={{ disabled: !onRead || loading }} onPress={() => onRead?.(feature.reference)}
              style={({ pressed }) => [s.button, { backgroundColor: ink, opacity: pressed ? 0.8 : 1 }]}>
              <Text style={[s.action, { color: dark ? theme.dark.page : "#ffffff" }]}>{loading ? "Loading Bible reader…" : action + "  →"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`View 7-day ${label} plan`}
              disabled={!onPlan} accessibilityState={{ disabled: !onPlan }} onPress={() => onPlan?.(current.planId)}
              style={({ pressed }) => [s.planLink, { opacity: pressed ? 0.7 : 1 }]}>
              <Text style={[s.action, { color: ink }]}>View 7-day plan</Text>
            </Pressable>
          </>}
          {current.memory && (
            <Pressable accessibilityRole="button" accessibilityLabel={`View ${label} memory verses`}
              disabled={!onMemory} accessibilityState={{ disabled: !onMemory }} onPress={() => onMemory?.(current.seasonId)}
              style={({ pressed }) => [s.planLink, { opacity: pressed ? 0.7 : 1 }]}>
              <Text style={[s.action, { color: ink }]}>Memory verses</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="link" accessibilityLabel={`Open the ${label} Bible study guide`}
            accessibilityHint="Opens in your browser" disabled={preview} aria-disabled={preview}
            {...(preview ? {} : resourceLinkProps(feature.guide))}
            style={({ pressed }) => [s.planLink, { opacity: pressed ? 0.7 : 1 }]}>
            <Text style={[s.action, { color: ink }]}>{label} study guide ↗</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  panel: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", borderRadius: 17, padding: 20, gap: 18 },
  art: { width: 96, height: 96 },
  copy: { flexGrow: 1, flexShrink: 1, flexBasis: 245, minWidth: 0, gap: 7 },
  label: { fontSize: 12, fontWeight: "700", letterSpacing: 1.4, textTransform: "uppercase" },
  title: { fontSize: 21, fontWeight: "700", letterSpacing: -0.4 },
  question: { fontSize: 15, lineHeight: 22 },
  actions: { marginTop: 5, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 4 },
  planLink: { minHeight: 44, justifyContent: "center", maxWidth: "100%" },
  button: { paddingHorizontal: 17, paddingVertical: 10, borderRadius: 24, minHeight: 44, alignSelf: "flex-start", justifyContent: "center", maxWidth: "100%" },
  action: { fontSize: 15, fontWeight: "700" }
});
