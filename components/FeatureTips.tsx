import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent } from "react";
import { AppState, Dimensions, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import storage from "@/data/deviceStorage";
import { theme } from "./theme";

const tips = {
  community: "Invite a friend to share encouragements one-to-one, or start a private circle for your Bible study group.",
  range: "Select the last verse you want. The verses in between will be selected too.",
  insert: "Type Psalm 1:1 and pause after the last digit. Choose Insert to add the verse to your answer.",
  highlight: "Press and hold H to choose a different highlight colour.",
  review: "Open Review later and choose Tomorrow to revisit this study in Journal.",
  collection: "In Memory, expand a verse and choose More (…) → Collections. Adding it to another collection keeps its review progress.",
  catchUp: "Catch me up moves your next unfinished reading to today and keeps the days you’ve completed.",
  passkey: "On a personal device, open Quick unlock on this device and choose Set up passkey unlock to use your device’s screen lock next time."
} as const;

export type Feature = keyof typeof tips;
type Props = { scope: string; dark: boolean; feature?: Feature; phone?: boolean; children?: ReactNode };

// Several plans may be overdue at once. Reserve a single spot per profile.
const active = new Map<string, { feature: Feature; hide: () => void }>();
const listeners = new Set<(key: string, enabled: boolean) => void>();
// Separate flags keep visits in different tabs from overwriting a global opt-out.
// If device storage is unavailable, honour changes for this session.
const temporary = new Map<string, string>();
async function read(key: string) {
  if (temporary.has(key)) return temporary.get(key);
  return storage.getItem(key).catch(() => null);
}
async function write(key: string, value: string) {
  temporary.set(key, value);
  try {
    await storage.setItem(key, value);
    if (temporary.get(key) === value) temporary.delete(key);
    return true;
  } catch { return false; }
}

// A mounted card may still be several screens below the reader.
function watchCard(card: View, phone: boolean, onRead: () => void) {
  const bottom = phone ? 65 : 0;
  if (Platform.OS === "web" && typeof IntersectionObserver !== "undefined") {
    let inView = false;
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      if (inView && !document.hidden) timer = setTimeout(() => {
        stop();
        onRead();
      }, 400);
    };
    const observer = new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].intersectionRatio >= 0.5;
      update();
    }, { threshold: 0.5, rootMargin: `0px 0px -${bottom}px 0px` });
    const stop = () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
    document.addEventListener("visibilitychange", update);
    observer.observe(card as unknown as Element);
    return stop;
  }

  // Native views and older browsers have no IntersectionObserver.
  let stopped = false;
  let previouslyVisible = false;
  const stopPolling = () => { stopped = true; clearInterval(interval); };
  const interval = setInterval(() => {
    card.measureInWindow((x, y, width, height) => {
      if (stopped) return;
      const screen = Dimensions.get("window");
      const foreground = Platform.OS === "web" ? !document.hidden : AppState.currentState === "active";
      const visible = foreground && width > 0 && height > 0 && x < screen.width && x + width > 0 &&
        y + height / 2 >= 0 && y + height / 2 <= screen.height - bottom;
      if (visible && previouslyVisible) {
        stopPolling();
        onRead();
      }
      previouslyVisible = visible;
    });
  }, 400);
  return stopPolling;
}

export default function FeatureTips({ scope, dark, feature, phone, children }: Props) {
  const key = "bst.tips.v1." + scope;
  const card = useRef<View>(null);
  const seen = key + "." + feature;
  const [visible, show] = useState(false);
  const [enabled, setEnabled] = useState<boolean>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const title = [s.title, { color: palette.ink }];
  const body = [s.body, { color: palette.muted }];
  const link = [s.link, { color: accent }];

  useEffect(() => {
    let current = true;
    const hide = () => show(false);
    const onChange = (changed: string, next: boolean) => {
      if (changed !== key) return;
      setEnabled(next);
      if (!next) {
        current = false;
        show(false);
        active.delete(key);
      }
    };
    listeners.add(onChange);
    if (!feature) {
      void read(key).then(value => { if (current) setEnabled(value !== "off"); });
    } else {

      void Promise.all([read(key), read(seen)]).then(([setting, viewed]) => {
        if (!current || setting === "off" || viewed === "yes" || temporary.get(seen) === "yes") return;
        const previous = active.get(key);
        if (previous?.feature === feature) return;
        previous?.hide();
        active.set(key, { feature, hide });
        show(true);
      });
    }
    return () => {
      current = false;
      listeners.delete(onChange);
      if (active.get(key)?.hide === hide) active.delete(key);
    };
  }, [key, feature, seen]);

  useEffect(() => {
    if (feature && visible && card.current) {
      return watchCard(card.current, !!phone, () => { void write(seen, "yes"); });
    }
  }, [feature, visible, phone, seen]);

  async function change(next: boolean) {
    setBusy(true);
    listeners.forEach(listener => listener(key, next));
    const saved = await write(key, next ? "on" : "off");
    setStatus(saved ? "" : "This change only applies until you close the app.");
    setBusy(false);
  }
  async function reset() {
    setBusy(true);
    const saved = await Promise.all(Object.keys(tips).map(id => write(key + "." + id, "no")));
    setStatus(saved.every(Boolean) ? "Tips will appear again as you use these features." : "Some tips were reset for this session only.");
    setBusy(false);
  }

  if (!feature) {
    if (enabled === undefined) return null;
    return <View>
      <Pressable accessibilityRole="switch" accessibilityLabel="First-time tips" aria-checked={enabled}
        accessibilityState={{ checked: enabled, disabled: busy }} disabled={busy} onPress={() => change(!enabled)}
        {...(Platform.OS === "web" && { onKeyDown: (event: KeyboardEvent) => {
          if (event.key !== " ") return;
          event.preventDefault();
          if (!busy && !event.repeat) void change(!enabled);
        } })}
        style={[s.switch, { borderColor: palette.line }]}>
        <View style={s.copy}>
          <Text style={title}>First-time tips</Text>
          <Text style={body}>Show a short suggestion the first time you use a feature on this device.</Text>
        </View>
        <Text style={link}>{enabled ? "On" : "Off"}</Text>
      </Pressable>
      {enabled && <Pressable accessibilityRole="button" disabled={busy} onPress={reset} style={s.action}>
        <Text style={link}>Reset tips</Text>
      </Pressable>}
      {!!status && <Text accessibilityLiveRegion="polite" style={body}>{status}</Text>}
    </View>;
  }
  if (!visible) return null;
  const text = feature === "highlight" && phone
    ? "Select text and tap the colour swatch beside H on the floating toolbar to change the highlight colour."
    : tips[feature];
  return <View ref={card} collapsable={false} style={[s.card, { backgroundColor: dark ? theme.dark.raised : theme.light.soft, borderColor: palette.line }]}>
    <Ionicons name="bulb-outline" size={20} color={dark ? theme.dark.bronze : theme.light.bronzeText} />
    <View style={s.copy}>
      {feature === "community" && <Text accessibilityRole="header" style={title}>Faith is something we can share</Text>}
      <Text style={[s.body, { color: palette.ink }]}>{text}</Text>
      {children}
      <View style={s.actions}>
        <Pressable accessibilityRole="button" onPress={() => { void write(seen, "yes"); active.delete(key); show(false); }} style={s.action}><Text style={link}>{feature === "community" ? "Dismiss" : "Got it"}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => { void write(seen, "yes"); void change(false); }} style={s.action}>
          <Text style={[s.body, { color: palette.muted }]}>Turn off tips</Text>
        </Pressable>
      </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  card: { width: "100%", maxWidth: 760, alignSelf: "center", flexDirection: "row", gap: 10, padding: 10, paddingBottom: 0, borderRadius: 14, borderWidth: 1 },
  switch: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 12, padding: 14 },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontSize: 15, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 20 },
  link: { fontSize: 14, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: 22 },
  action: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 }
});
