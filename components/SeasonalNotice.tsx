import { useEffect, useRef, useState } from "react";
import { AppState, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { seasonalDefaults, seasonalNoticeKey, seasonalPlanIds, seasonForDay, type Season } from "@/data/seasons";
import { theme } from "./theme";

const messages: Record<Season, string> = {
  advent: "Trace God’s promise to David through the announcements and songs of Luke 1.",
  christmas: "Read the good news of Jesus’ birth with the shepherds, then hear Simeon’s prayer.",
  holyWeek: "Follow Jesus from His entry into Jerusalem to His burial in Mark’s Gospel.",
  easter: "Meet the risen Jesus in John’s Gospel and explore the hope of resurrection in 1 Corinthians 15."
};
type SeasonWindow = NonNullable<ReturnType<typeof seasonForDay>["season"]>;

export function SeasonalNoticeCard({ season, dark, dismiss, open }: {
  season: SeasonWindow; dark: boolean; dismiss?: () => void; open?: () => void;
}) {
  const colors = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  return (
    <View style={[s.card, { backgroundColor: dark ? theme.dark.raised : theme.light.soft, borderColor: colors.line }]}>
      <View style={s.copy} accessibilityLiveRegion="polite">
        <Text accessibilityRole="header" style={[s.strong, { color: colors.ink }]}>{season.label} · Seasonal reading</Text>
        <Text style={[s.body, { color: colors.muted }]}>{messages[season.id]}</Text>
      </View>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={`View 7-day ${season.label} reading plan`}
          disabled={!open} onPress={open} style={s.button}>
          <Text style={[s.strong, { color: accent }]}>View 7-day plan</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Dismiss ${season.label} notice`}
          disabled={!dismiss} onPress={dismiss} style={s.button}>
          <Text style={[s.body, { color: colors.muted }]}>Dismiss</Text>
        </Pressable>
      </View>
    </View>
  );
}

type Props = {
  dark: boolean;
  canPresent: boolean;
  seen: Record<string, unknown>;
  claim: (start: string, utcOffsetMinutes: number) => Promise<boolean>;
  onPlan: (id: string) => void;
};

// Check on open and foreground only. A hidden browser tab must not consume a notice.
function foregroundSeason() {
  if (Platform.OS === "web" ? typeof document === "undefined" || document.hidden
    : AppState.currentState && AppState.currentState !== "active") return;
  const now = new Date();
  const utcOffsetMinutes = -now.getTimezoneOffset();
  const day = new Date(now.getTime() + utcOffsetMinutes * 60000).toISOString().slice(0, 10);
  const { season } = seasonForDay(day, seasonalDefaults);
  return season && { season, utcOffsetMinutes };
}

export function SeasonalNotice(props: Props) {
  const [current, setCurrent] = useState(foregroundSeason);
  useEffect(() => {
    const refresh = () => setCurrent(foregroundSeason());
    if (Platform.OS === "web") {
      document.addEventListener("visibilitychange", refresh);
      return () => document.removeEventListener("visibilitychange", refresh);
    }
    const listener = AppState.addEventListener("change", refresh);
    return () => listener.remove();
  }, []);
  if (!current) return null;
  return <NoticeAttempt key={current.season.start} {...props} {...current} />;
}

function NoticeAttempt({ season, utcOffsetMinutes, canPresent, seen, claim, onPlan, dark }: Props & {
  season: SeasonWindow; utcOffsetMinutes: number;
}) {
  const [shown, setShown] = useState(false);
  const settled = useRef(false);
  const request = useRef<Promise<boolean> | null>(null);
  const alreadySeen = seen[seasonalNoticeKey(season.id)] === season.start;
  useEffect(() => {
    // The profile subscription can update before the winning mutation resolves.
    if (!canPresent || settled.current || (!request.current && alreadySeen)) return;
    request.current ??= claim(season.start, utcOffsetMinutes);
    let active = true;
    request.current.then(won => {
      if (!active || settled.current) return;
      settled.current = true;
      if (won && foregroundSeason()?.season.start === season.start) setShown(true);
    }).catch(() => { /* Retry on the next foreground event without disrupting study. */ });
    return () => { active = false; };
  }, [claim, canPresent, alreadySeen, season.start, utcOffsetMinutes]);
  if (!shown) return null;
  return <SeasonalNoticeCard season={season} dark={dark} dismiss={() => setShown(false)}
    open={() => { setShown(false); onPlan(seasonalPlanIds[season.id]); }} />;
}

const s = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 18, rowGap: 4 },
  copy: { flexBasis: 300, flexGrow: 1, flexShrink: 1, gap: 3 },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: 20 },
  button: { minHeight: 44, justifyContent: "center" },
  strong: { fontSize: 15, lineHeight: 21, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 21 }
});
