import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { walkthroughs, type Walkthrough, type WalkthroughFrame } from "@/data/helpWalkthroughs";
import { theme } from "./theme";

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  Settings: "settings-outline", List: "list-outline", Undo: "arrow-undo-outline", Redo: "arrow-redo-outline"
};

function Example({ frame, dark }: { frame: WalkthroughFrame; dark: boolean }) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.light.bronzeText;
  const { screen, kind, sample, choices, focus } = frame;
  const menu = kind === "menu";
  const options = kind === "options";
  const status = kind === "status";
  const field = kind === "field";
  const controls = choices ?? [focus];
  return (
    <View style={[s.screen, { backgroundColor: palette.surface, borderColor: palette.line }]}
      accessible accessibilityLabel={`Example screen, illustration only · ${screen}. ${sample ?? ""} ${focus}`}>
      <Text style={[s.caption, { color: palette.muted }]}>Example screen · illustration only</Text>
      <View style={[s.bar, { borderColor: palette.line }]}>
        <Text style={[s.screenTitle, { color: palette.ink }]}>{screen}</Text>
        <View style={s.dots}>{[0, 1, 2].map(n => <View key={n} style={[s.dot, { backgroundColor: palette.line }]} />)}</View>
      </View>
      {sample && <Text style={[s.sample, { color: palette.ink, backgroundColor: palette.page }]}>{sample}</Text>}
      <View style={[s.controls, (menu || options || field) && s.stack]}>
        {controls.map(label => {
          const selected = label === focus;
          const color = selected ? accent : palette.ink;
          const icon = kind === "toolbar" ? icons[label] : undefined;
          return (
            <View key={label} style={[s.control, { borderColor: palette.line }, field && s.field,
              selected && { backgroundColor: dark ? theme.dark.selected : "#fff5e2", borderColor: theme.brand.bronze }]}>
              {status && <Ionicons name="lock-closed-outline" size={17} color={color} />}
              {options && <Ionicons name={label === frame.checked ? "checkbox" : "square-outline"} size={18} color={color} />}
              {icon ? <Ionicons name={icon} size={19} color={color} /> :
                <Text style={[s.controlText, { color }, (menu || options) && s.grow, field && s.entry,
                  kind === "toolbar" && label === "I" && s.italic, kind === "toolbar" && label === "U" && s.underline]}>
                  {label}{field && <Text style={{ color: accent }}>│</Text>}
                </Text>}
              {menu && <Ionicons name="chevron-down-outline" size={16} color={color} />}
              {selected && !field && !status && <Ionicons name="arrow-back-circle" size={16} color={accent} />}
            </View>
          );
        })}
        {!controls.includes(focus) && <View style={[s.control, s.save, { borderColor: theme.brand.bronze }]}>
          <Text style={[s.controlText, { color: accent }]}>{focus}</Text>
          <Ionicons name="arrow-back-circle" size={16} color={accent} />
        </View>}
      </View>
    </View>
  );
}

export function HelpWalkthrough({ id, steps, dark, children }: {
  id: Walkthrough; steps: string[]; dark: boolean; children: ReactNode;
}) {
  const [position, setPosition] = useState<number | null>(null);
  const resume = useRef(0);
  const panel = useRef<View>(null);
  useEffect(() => {
    if (position === null) return;
    resume.current = position;
    if (Platform.OS !== "web") return;
    const frame = requestAnimationFrame(() => {
      const element = panel.current as unknown as HTMLElement | null;
      element?.scrollIntoView?.({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [position]);
  const frames = walkthroughs[id];
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const last = frames.length - 1;
  const label = position === null ? "Visual walkthrough" : "Show all steps";
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={label} aria-expanded={position !== null}
        accessibilityState={{ expanded: position !== null }} style={s.toggle}
        onPress={() => setPosition(position === null ? resume.current : null)}>
        <Ionicons name={position === null ? "play-circle-outline" : "list-outline"} size={20} color={accent} />
        <Text style={[s.buttonText, { color: accent }]}>{label}</Text>
      </Pressable>
      {position === null ? children : (
        <View ref={panel} style={[s.panel, { backgroundColor: dark ? theme.dark.raised : theme.light.soft }]}>
          <View style={s.row}>
            <Text style={[s.caption, { color: palette.muted }]}>Walkthrough · {position + 1} of {frames.length}</Text>
            <View style={s.dots}>{frames.map((_, i) => <View key={i} style={[s.progress, { backgroundColor: i <= position ? accent : palette.line }]} />)}</View>
          </View>
          <Example frame={frames[position]} dark={dark} />
          <Text accessibilityLiveRegion="polite" style={[s.step, { color: palette.ink }]}>{steps[position]}</Text>
          <View style={[s.row, { borderTopWidth: 1, borderColor: palette.line, paddingTop: 8 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous step" disabled={position === 0}
              accessibilityState={{ disabled: position === 0 }} onPress={() => setPosition(position - 1)}
              style={[s.nav, !position && s.disabled]}>
              <Ionicons name="chevron-back" size={16} color={accent} />
              <Text style={[s.buttonText, { color: accent }]}>Back</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={position === last ? "Finish walkthrough" : "Next example"}
              onPress={() => {
                if (position === last) resume.current = 0;
                setPosition(position === last ? null : position + 1);
              }} style={[s.nav, s.next]}>
              <Text style={[s.buttonText, s.white]}>{position === last ? "Done" : "Next example"}</Text>
              <Ionicons name={position === last ? "checkmark" : "chevron-forward"} size={16} color="white" />
            </Pressable>
          </View>
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  toggle: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 38 },
  panel: { borderRadius: 14, padding: 12, gap: 12, width: "100%", maxWidth: 560, alignSelf: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 6 },
  dots: { flexDirection: "row", gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  progress: { width: 14, height: 5, borderRadius: 3 },
  caption: { fontSize: 12, fontWeight: "700" },
  screen: { borderRadius: 12, padding: 12, borderWidth: 1, gap: 12, justifyContent: "center", minHeight: 136 },
  bar: { flexDirection: "row", gap: 6, alignItems: "center", paddingBottom: 10, borderBottomWidth: 1 },
  screenTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  sample: { fontSize: 14, lineHeight: 20, borderRadius: 8, padding: 9 },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" },
  stack: { flexDirection: "column", alignItems: "stretch", flexWrap: "nowrap" },
  control: { maxWidth: "100%", minHeight: 36, padding: 8, borderWidth: 1.5, borderRadius: 9, gap: 5, flexDirection: "row", alignItems: "center" },
  controlText: { fontSize: 13, fontWeight: "700", flexShrink: 1 },
  entry: { fontSize: 16, fontWeight: "500" },
  italic: { fontStyle: "italic" },
  underline: { textDecorationLine: "underline" },
  field: { minHeight: 62, alignItems: "flex-start" },
  save: { alignSelf: "flex-end" },
  grow: { flex: 1 },
  step: { fontSize: 14, lineHeight: 21 },
  buttonText: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  nav: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44 },
  next: { backgroundColor: theme.brand.navy, paddingHorizontal: 11, borderRadius: 22 },
  disabled: { opacity: 0.45 },
  white: { color: "white" }
});
