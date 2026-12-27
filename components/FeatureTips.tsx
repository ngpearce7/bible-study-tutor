import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState, type KeyboardEvent } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import storage from "@/data/deviceStorage";
import { theme } from "./theme";

const tips = {
  bible: ["Select a passage", "Select the first verse, then the last to include everything in between. Choose Memory to practise the passage later."],
  study: ["Insert Scripture as you write", "Type Psalm 1:1 in an answer and pause. Choose Insert to add the verse. You can turn the prompt on or off in Editor settings."],
  plans: ["Keep track of each day", "After reading, return to the day in Active plans and choose Mark complete. Mark incomplete undoes a tick."],
  methods: ["Choosing a method", "Try OIA for a first study. Start with what the passage says, then consider what it means and how to respond."],
  memory: ["Practise a saved verse", "Open Verses, then All Verses. Select a verse and choose Practice or Review now to start with the full text before filling in missing words."],
  journal: ["Find a past study", "Choose Scripture to browse by book and chapter, or Calendar if you remember when you wrote it."],
  resources: ["Try a worked example", "Choose Study by Bible book to see a passage worked through. Open Printable worksheets for a blank sheet to try yourself."],
  accountability: ["Check who will see your message", "Before posting, check the selected friends or circle. Leave private journal details out of the message."],
  help: ["Search across topics", "Try a few words like “missing draft” or “print cards”. Searching includes every topic, even when you have a category open."]
} as const;

type Feature = keyof typeof tips;
type Props = { scope: string; dark: boolean; tab?: string; ready?: boolean };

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

export default function FeatureTips({ scope, dark, tab, ready }: Props) {
  const key = "bst.tips.v1." + scope;
  const feature = tab && Object.hasOwn(tips, tab) ? tab as Feature : undefined;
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
    if (!tab) {
      void read(key).then(value => { if (current) setEnabled(value !== "off"); });
    } else if (ready && feature) {
      const seen = key + "." + feature;
      void Promise.all([read(key), read(seen)]).then(([setting, viewed]) => {
        if (!current || setting === "off" || viewed === "yes") return;
        show(true);
        void write(seen, "yes");
      });
    }
    return () => { current = false; };
  }, [key, tab, ready, feature]);

  async function change(next: boolean) {
    setBusy(true);
    setEnabled(next);
    const saved = await write(key, next ? "on" : "off");
    setStatus(saved ? "" : "This change only applies until you close the app.");
    setBusy(false);
  }
  async function reset() {
    setBusy(true);
    const saved = await Promise.all(Object.keys(tips).map(id => write(key + "." + id, "no")));
    setStatus(saved.every(Boolean) ? "Tips will appear again when you visit each feature." : "Some tips were reset for this session only.");
    setBusy(false);
  }

  if (!tab) {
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
          <Text style={body}>Show a short tip once per feature on this device. When tips are on, you can reset them to see them again.</Text>
        </View>
        <Text style={link}>{enabled ? "On" : "Off"}</Text>
      </Pressable>
      {enabled && <Pressable accessibilityRole="button" disabled={busy} onPress={reset} style={s.action}>
        <Text style={link}>Reset tips</Text>
      </Pressable>}
      {!!status && <Text accessibilityLiveRegion="polite" style={body}>{status}</Text>}
    </View>;
  }
  if (!visible || !feature) return null;
  const [heading, text] = tips[feature];
  return <View style={[s.card, { backgroundColor: dark ? theme.dark.raised : theme.light.soft, borderColor: palette.line }]}>
    <Ionicons name="bulb-outline" size={20} color={dark ? theme.dark.bronze : theme.light.bronzeText} />
    <View style={s.copy}>
      <Text style={title}>{heading}</Text>
      <Text style={body}>{text}</Text>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" onPress={() => show(false)} style={s.action}><Text style={link}>Got it</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => { show(false); void write(key, "off"); }} style={s.action}>
          <Text style={[s.body, { color: palette.muted }]}>Turn off tips</Text>
        </Pressable>
      </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  card: { width: "100%", maxWidth: 760, alignSelf: "center", flexDirection: "row", gap: 10, padding: 14, paddingBottom: 2, borderRadius: 14, borderWidth: 1 },
  switch: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 12, padding: 14 },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontSize: 15, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 20 },
  link: { fontSize: 14, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: 22 },
  action: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 }
});
