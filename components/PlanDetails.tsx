import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { BibleReadingPlan } from "@/data/bibleReadingPlanTypes";
import type { getBibleReadingPlanDetails } from "@/data/bibleReadingPlanDetails";
import { PlanBanner } from "./PlanGallery";
import { theme } from "./theme";

export function PlanOverview({ details, description, dark, compact = false }: {
  details: ReturnType<typeof getBibleReadingPlanDetails>;
  description: string;
  compact?: boolean;
  dark: boolean;
}) {
  const colors = dark ? theme.dark : theme.light;
  const ink = { color: colors.ink };
  const muted = { color: colors.muted };
  const accent = { color: dark ? theme.dark.bronze : theme.light.bronzeText };
  const surface = { backgroundColor: dark ? theme.dark.raised : theme.light.soft };
  const [showSchedule, setShowSchedule] = useState(false);
  const facts = [
    ["Purpose", details.purpose === description ? "" : details.purpose],
    ["Best for", details.bestFor],
    ["Covers", details.coverage]
  ];
  const schedule = [
    ["Pace", details.pace],
    ["Daily time (approx.)", details.estimatedTime],
    ["Rhythm", details.rhythm]
  ];
  const renderFacts = (items: string[][]) => (
    <View style={s.facts}>
      {items.map(([label, value]) => value ? (
        <View key={label} style={s.fact}>
          <Text style={[s.label, accent]}>{label}</Text>
          <Text style={[s.body, muted]}>{value}</Text>
        </View>
      ) : null)}
    </View>
  );
  return <View style={s.overview}>
    {renderFacts(compact ? facts : [...facts, ...schedule])}
    {compact && <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSchedule }}
      aria-expanded={showSchedule} onPress={() => setShowSchedule(open => !open)}
      style={s.schedule}>
      <Text style={[s.action, { color: dark ? theme.dark.bronze : theme.brand.navy }]}>
        {showSchedule ? "− Hide pace and daily rhythm" : "+ Pace and daily rhythm"}
      </Text>
    </Pressable>}
    {compact && showSchedule && renderFacts(schedule)}
    {!!details.careNote && <View style={[s.note, surface]}>
      <Text style={[s.label, accent]}>Care note</Text>
      <Text style={[s.body, ink]}>{details.careNote}</Text>
    </View>}
    {!!details.sampleReadings.length && <>
      <Text accessibilityRole="header" style={[s.heading, ink]}>Sample readings</Text>
      <View style={s.samples}>
        {details.sampleReadings.map(day => (
          <View key={day.day} style={[s.sample, surface]}>
            <Text style={[s.label, accent]}>Day {day.day}</Text>
            <Text style={[s.reference, ink]}>{day.reference}</Text>
            {!!day.title && day.title.trim().toLowerCase() !== day.reference.trim().toLowerCase() &&
              <Text style={[s.body, muted]}>{day.title}</Text>}
          </View>
        ))}
      </View>
    </>}
  </View>;
}

export function CompletedPlanCard({ plan, dark, compact, lastCompleted, countLabel, onReview, onRestart }: {
  plan: BibleReadingPlan; dark: boolean; compact: boolean; lastCompleted: string; countLabel: string;
  onReview: () => void; onRestart: () => void;
}) {
  const colors = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const total = plan.days.length;
  return <View style={[s.card, { borderColor: colors.line, backgroundColor: colors.surface }]}>
    <PlanBanner plan={plan} dark={dark} compact={compact}
      label={"✓ " + (countLabel || "Complete")}
      subtitle={[`${total} ${total === 1 ? "reading" : "readings"} complete`, lastCompleted && "Last completed " + lastCompleted].filter(Boolean).join(compact ? "\n" : " · ")} />
    <View style={s.footer}>
      <Text style={[s.hint, { color: colors.muted }]}>Review from the beginning without changing your progress.</Text>
      <View style={s.actions}>
        {total > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`Review ${plan.title} from the first reading`}
          onPress={onReview} style={({ pressed }) => [s.button, { backgroundColor: accent, opacity: pressed ? 0.75 : 1 }]}>
          <Text style={[s.action, { color: dark ? theme.dark.page : "#fff" }]}>Review</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel={`Restart ${plan.title}`}
          onPress={onRestart} style={({ pressed }) => [s.button, { borderWidth: 1, borderColor: colors.line }, pressed && { backgroundColor: colors.selected }]}>
          <Text style={[s.action, { color: accent }]}>Restart</Text>
        </Pressable>
      </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  overview: { gap: 12 },
  schedule: { minHeight: 44, justifyContent: "center" },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 16, paddingVertical: 6 },
  fact: { flexBasis: "30%", minWidth: 220, maxWidth: "100%", flexGrow: 1, gap: 4 },
  label: { fontSize: 11, letterSpacing: 0.6, fontWeight: "700", textTransform: "uppercase" },
  body: { fontSize: 14, lineHeight: 20 },
  heading: { fontSize: 17, fontWeight: "700" },
  note: { padding: 12, borderRadius: 12, gap: 5 },
  samples: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sample: { flexBasis: 205, flexGrow: 1, flexShrink: 1, borderRadius: 12, padding: 12, gap: 4 },
  reference: { fontSize: 16, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  footer: { padding: 14, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  hint: { fontSize: 14, lineHeight: 20, flexBasis: 235, flexGrow: 1, flexShrink: 1 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, maxWidth: "100%" },
  button: { minHeight: 44, justifyContent: "center", borderRadius: 24, paddingHorizontal: 18, paddingVertical: 6 },
  action: { fontSize: 14, fontWeight: "700" }
});
