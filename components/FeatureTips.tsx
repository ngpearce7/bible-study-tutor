import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState, type KeyboardEvent } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import storage from "@/data/deviceStorage";
import { theme } from "./theme";

const tips = {
  range: "Select the last verse you want. The verses in between will be selected too.",
  insert: "Type Psalm 1:1 and pause after the last digit. Choose Insert to add the verse to your answer.",
  highlight: "Press and hold H to choose a different highlight colour.",
  review: "Open Review later and choose Tomorrow to revisit this study in Journal.",
  collection: "In Memory, open the verse and choose Collections to group it with related verses.",
  catchUp: "Catch me up moves your next unfinished reading to today and keeps the days you’ve completed.",
  passkey: "On a personal device, open Quick unlock on this device and choose Set up passkey unlock to use your device’s screen lock next time."
} as const;

export type Feature = keyof typeof tips;
type Props = { scope: string; dark: boolean; feature?: Feature; phone?: boolean };

// Several plans may be overdue at once. Reserve a single spot per profile.
const active = new Map<string, () => void>();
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

export default function FeatureTips({ scope, dark, feature, phone }: Props) {
  const key = "bst.tips.v1." + scope;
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
      const seen = key + "." + feature;
      void Promise.all([read(key), read(seen)]).then(([setting, viewed]) => {
        if (!current || setting === "off" || viewed === "yes" || temporary.get(seen) === "yes") return;
        active.get(key)?.();
        active.set(key, hide);
        show(true);
        void write(seen, "yes");
      });
    }
    return () => {
      current = false;
      listeners.delete(onChange);
      if (active.get(key) === hide) active.delete(key);
    };
  }, [key, feature]);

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
  return <View style={[s.card, { backgroundColor: dark ? theme.dark.raised : theme.light.soft, borderColor: palette.line }]}>
    <Ionicons name="bulb-outline" size={20} color={dark ? theme.dark.bronze : theme.light.bronzeText} />
    <View style={s.copy}>
      <Text style={[s.body, { color: palette.ink }]}>{text}</Text>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" onPress={() => { active.delete(key); show(false); }} style={s.action}><Text style={link}>Got it</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => change(false)} style={s.action}>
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
