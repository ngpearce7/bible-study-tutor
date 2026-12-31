import { ContextTip } from "./ContextTip";
import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { BibleReadingPlan, BibleReadingPlanDay } from "@/data/bibleReadingPlanTypes";
import { planArtwork } from "./PlanGallery";
import { theme } from "./theme";

type Props = {
  plan: BibleReadingPlan;
  completed: number;
  next: BibleReadingPlanDay;
  nextLabel: string;
  selected: BibleReadingPlanDay;
  date: string;
  done: boolean;
  dark: boolean;
  phone: boolean;
  picker: ReactNode;
  guidance: ReactNode;
  onSelectDay: (day: number) => void;
  onRead: () => void;
  onStudy: () => void;
  onComplete: () => void;
  onUndo: () => void;
  onCatchUp?: () => void;
  onStop: () => void;
};

export function PlanProgressHeader({ plan, completed, total, dark, phone }: {
  plan: Pick<BibleReadingPlan, "id" | "title" | "source" | "browseGroup">;
  completed: number;
  total: number;
  dark: boolean;
  phone: boolean;
}) {
  const art = planArtwork(plan);
  const ink = { color: dark ? theme.dark.ink : theme.light.ink };
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  return (
    <View style={[s.header, phone && s.tight, { backgroundColor: dark ? art.night : art.paper }]}>
      <Image accessible={false} source={art.image} style={phone ? s.smallArt : s.art} />
      <View style={s.identity}>
        <Text accessibilityRole="header" style={[s.title, phone && s.smallTitle, ink]}>{plan.title}</Text>
        <View style={s.progress}>
          <View accessibilityRole="progressbar" accessibilityLabel={plan.title + " reading progress"}
            accessibilityValue={{ min: 0, max: total, now: completed, text: `${completed} of ${total} readings completed` }}
            style={[s.track, { backgroundColor: dark ? "#ffffff30" : "#10233b20" }]}>
            <View style={[s.fill, { backgroundColor: accent, width: `${total ? 100 * completed / total : 0}%` }]} />
          </View>
          <Text style={[s.count, ink]}>{completed}/{total}</Text>
        </View>
      </View>
    </View>
  );
}

export function ActivePlanCard({
  plan, completed, next, nextLabel, selected, date, done, dark, phone, picker, guidance,
  onSelectDay, onRead, onStudy, onComplete, onUndo, onCatchUp, onStop
}: Props) {
  const colors = dark ? theme.dark : theme.light;
  const ink = { color: colors.ink };
  const muted = { color: colors.muted };
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const total = plan.days.length;
  const stopLabel = completed > 0 ? "Pause plan" : "Unfollow";
  const complete = completed === total;
  const isNext = !complete && next.day === selected.day;
  const title = selected.title.trim();
  const index = plan.days.findIndex(day => day.day === selected.day);
  const previous = plan.days[index - 1];
  const following = plan.days[index + 1];
  const action = (label: string, accessibilityLabel: string, onPress: () => void, primary = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={({ pressed }) => [s.button, phone && s.phoneButton, {
        backgroundColor: primary ? accent : colors.surface,
        borderColor: primary ? accent : colors.line, opacity: pressed ? 0.7 : 1
      }]}>
      <Text style={[s.buttonLabel, { color: primary ? (dark ? theme.dark.page : "#fff") : accent }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[s.card, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <PlanProgressHeader plan={plan} dark={dark} phone={phone} completed={completed} total={total} />
      <View style={[s.body, phone && s.tight]}>
        {picker}
        <View style={s.reading}>
          <View style={s.passage}>
            <Text style={[s.kicker, { color: dark ? theme.dark.bronze : theme.light.bronzeText }]}>
              {isNext ? nextLabel : [`Day ${selected.day}`, date, done && "Completed"].filter(Boolean).join(" · ")}
            </Text>
            <Text style={[s.reference, ink]}>{selected.reference}</Text>
            {!!title && title.toLowerCase() !== selected.reference.trim().toLowerCase() &&
              <Text style={[s.subtitle, muted]}>{title}</Text>}
          </View>
          <View style={[s.actions, phone && s.phoneActions]}>
            {action("Open in Bible", `Open ${selected.reference} in Bible`, onRead, true)}
            {action("Study", `Study ${selected.reference}`, onStudy)}
            {done ? action("Mark incomplete", `Mark ${selected.reference} incomplete`, onUndo)
              : action("Mark complete", `Mark ${selected.reference} complete`, onComplete)}
          </View>
        </View>
        {guidance}
        {(complete || !isNext || onCatchUp) && <View style={s.shortcuts}>
          {complete ? <Text style={[s.link, ink]}>Plan complete</Text> : !isNext && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Return to ${next.reference} in ${plan.title}`} onPress={() => onSelectDay(next.day)} style={s.linkButton}>
              <Text style={[s.link, { color: accent }]}>{nextLabel} · {next.reference} →</Text>
            </Pressable>
          )}
          {onCatchUp && <Pressable accessibilityRole="button" accessibilityLabel={`Catch up ${plan.title} dates to today`} onPress={onCatchUp} style={s.linkButton}>
            <Text style={[s.link, { color: accent }]}>Catch me up</Text>
          </Pressable>}
        </View>}
        {onCatchUp && !complete && <ContextTip feature="catchUp" />}
        <View style={[s.footer, { borderColor: colors.line }]}>
          {previous && <Pressable accessibilityRole="button" accessibilityLabel={`Previous reading in ${plan.title}`}
            onPress={() => onSelectDay(previous.day)} style={s.linkButton}>
            <Text style={[s.link, { color: accent }]}>‹ Previous</Text>
          </Pressable>}
          {following && <Pressable accessibilityRole="button" accessibilityLabel={`Next reading in ${plan.title}`}
            onPress={() => onSelectDay(following.day)} style={s.linkButton}>
            <Text style={[s.link, { color: accent }]}>Next ›</Text>
          </Pressable>}
          <Pressable accessibilityRole="button" accessibilityLabel={`${stopLabel} ${plan.title}`} onPress={onStop} style={[s.linkButton, s.stop]}>
            <Text style={[s.link, muted]}>{stopLabel}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, overflow: "hidden", marginBottom: 14 },
  header: { flexDirection: "row", alignItems: "center", padding: 18, gap: 16 },
  art: { width: 80, height: 80 },
  smallArt: { width: 58, height: 58 },
  identity: { flex: 1, minWidth: 0, gap: 7 },
  title: { fontSize: 22, fontWeight: "700", letterSpacing: -0.4 },
  smallTitle: { fontSize: 18 },
  progress: { flexDirection: "row", alignItems: "center", gap: 10 },
  track: { flex: 1, borderRadius: 8, height: 7, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 8 },
  count: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
  body: { padding: 18, paddingBottom: 0, gap: 15 },
  tight: { paddingHorizontal: 12, paddingTop: 12, gap: 12 },
  reading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  passage: { flexBasis: 230, flexGrow: 1, flexShrink: 1, gap: 4 },
  kicker: { fontSize: 12, letterSpacing: 0.5, textTransform: "uppercase", fontWeight: "700" },
  reference: { fontSize: 24, fontWeight: "700", letterSpacing: -0.4 },
  subtitle: { fontSize: 15, lineHeight: 21 },
  actions: { flexDirection: "row", flexWrap: "wrap", maxWidth: "100%", gap: 7 },
  phoneActions: { width: "100%" },
  button: { minHeight: 44, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 6, borderWidth: 1, borderRadius: 24 },
  phoneButton: { flexGrow: 1, paddingHorizontal: 10 },
  buttonLabel: { textAlign: "center", fontWeight: "700", fontSize: 14 },
  shortcuts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14 },
  footer: { borderTopWidth: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14 },
  linkButton: { minHeight: 44, maxWidth: "100%", justifyContent: "center" },
  link: { fontSize: 14, fontWeight: "600" },
  stop: { marginLeft: "auto", minWidth: 44, alignItems: "center" }
});
