import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Switch, Text, View } from "react-native";
import storage from "@/data/deviceStorage";
import { serif } from "./scriptureType";
import { theme } from "./theme";

const choices = {
  font: ["Serif", "Modern"],
  spacing: ["Compact", "Regular", "Relaxed"],
  layout: ["Verses", "Paragraph"],
  width: ["Standard", "Wide"],
  appearance: ["Auto", "Light", "Warm", "Dark"],
};
const defaults = {
  size: 0,
  font: 0,
  spacing: 1,
  layout: 0,
  width: 0,
  appearance: 0,
  numbers: true,
  headings: true,
  redLetters: false,
  marks: true,
};
type Prefs = typeof defaults;
export function useReading(profile: string, phone: boolean, appDark: boolean) {
  const key = "bible-study-tutor-reader-style-" + profile;
  const [saved, setSaved] = useState({ key: "", value: defaults });
  const prefs = saved.key === key ? saved.value : defaults;
  useEffect(() => {
    let stale = false;
    storage
      .getItem(key)
      .then((raw) => {
        if (!raw || stale) return;
        const obj = JSON.parse(raw);
        const value = { ...defaults };
        for (const k of Object.keys(choices) as (keyof typeof choices)[]) {
          if (Number.isInteger(obj[k]) && choices[k][obj[k]]) value[k] = obj[k];
        }
        if (Number.isInteger(obj.size) && obj.size >= 15 && obj.size <= 32) value.size = obj.size;
        value.numbers = obj.numbers !== false;
        value.headings = obj.headings !== false;
        value.redLetters = obj.redLetters === true;
        value.marks = obj.marks !== false;
        setSaved((prev) => (prev.key === key ? prev : { key, value }));
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [key]);
  function change(update: Partial<Prefs>) {
    const value = { ...prefs, ...update };
    setSaved({ key, value });
    storage.setItem(key, JSON.stringify(value)).catch(() => {});
  }
  const dark = prefs.appearance === 3 || (!prefs.appearance && appDark);
  const warm = prefs.appearance === 2;
  const palette = dark
    ? theme.dark
    : warm
      ? {
          ...theme.light,
          surface: "#fff8e9",
          page: "#f5ead5",
          soft: "#f3e7d0",
          line: "#dfd1ba",
          ink: "#352817",
          muted: "#705c43",
        }
      : theme.light;
  const size = prefs.size || (phone ? 18 : 22);
  return {
    prefs,
    change,
    dark,
    warm,
    palette,
    size,
    phone,
    activeFill: dark ? theme.dark.bronze : theme.brand.navy,
    activeText: dark ? theme.dark.page : theme.light.surface,
    blue: dark ? palette.ink : theme.brand.navy,
    accent: dark ? theme.dark.bronze : theme.light.bronzeText,
    maxWidth: prefs.width ? 970 : 735,
    text: {
      fontSize: size,
      lineHeight: Math.round(size * [1.38, 1.62, 1.92][prefs.spacing]),
      fontFamily: prefs.font ? undefined : serif,
      color: palette.ink,
    },
  };
}
export type Reading = ReturnType<typeof useReading>;

export function readerControls(reading: Reading) {
  const { phone, accent, blue, palette: c } = reading;
  function label(t: string) {
    return (
      <Text style={{ fontWeight: "700", fontSize: 12, letterSpacing: 1, color: accent, marginTop: 6 }}>
        {t.toUpperCase()}
      </Text>
    );
  }
  function button(
    t: string,
    fn: () => void,
    chosen = false,
    kind: "num" | "segment" | "full" = "full",
    name = t,
    completed = false,
  ) {
    return (
      <Pressable
        key={t}
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityState={{ selected: chosen }}
        onPress={fn}
        style={{
          alignItems: "center",
          justifyContent: "center",
          minHeight: kind === "segment" ? 37 : 44,
          paddingHorizontal: 4,
          borderRadius: 10,
          backgroundColor: chosen ? reading.activeFill : undefined,
          borderWidth: kind === "segment" ? 0 : 1,
          borderColor: c.line,
          width: kind === "num" ? (phone ? "14%" : "9%") : undefined,
          flex: kind === "segment" ? 1 : undefined,
        }}
      >
        <Text
          style={{
            fontWeight: "600",
            fontSize: kind === "segment" ? 13 : 14,
            color: chosen ? reading.activeText : blue,
            textAlign: "center",
          }}
        >
          {t}
        </Text>
        {completed && (
          <View
            aria-hidden
            style={{
              position: "absolute",
              bottom: 4,
              width: 5,
              height: 5,
              borderRadius: 3,
              backgroundColor: chosen ? reading.activeText : accent,
            }}
          />
        )}
      </Pressable>
    );
  }
  const row = { flexDirection: "row", gap: 6, flexWrap: "wrap" } as const;
  function segments(items: string[], index: number, fn: (i: number) => void) {
    return (
      <View
        style={{
          flexDirection: "row",
          padding: 4,
          borderRadius: 13,
          backgroundColor: "soft" in c ? c.soft : c.raised,
        }}
      >
        {items.map((t, i) => button(t, () => fn(i), i === index, "segment"))}
      </View>
    );
  }
  const line = {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  } as const;
  return { label, button, row, segments, line };
}

export function ReadingPreferences({ reading, close }: { reading: Reading; close: () => void }) {
  const title = "Reading preferences";
  const { prefs, change, size, phone, dark, blue, palette: c } = reading;
  const { label, button, row, segments, line } = readerControls(reading);
  return (
    <Modal visible transparent accessibilityLabel={title} animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          backgroundColor: dark ? "#00000099" : "#10233b44",
          justifyContent: phone ? "flex-end" : "center",
          alignItems: !phone ? "flex-end" : "center",
          paddingHorizontal: phone ? 0 : 32,
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            zIndex: 1,
            width: "100%",
            maxWidth: 405,
            maxHeight: "92%",
            backgroundColor: c.surface,
            borderRadius: 20,
            paddingHorizontal: phone ? 17 : 24,
            paddingTop: 10,
            paddingBottom: phone ? 32 : 18,
          }}
        >
          <View style={line}>
            <Text accessibilityRole="header" style={{ flex: 1, fontSize: 21, fontWeight: "700", color: c.ink }}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close reader panel"
              onPress={close}
              style={{ padding: 12 }}
            >
              <Ionicons name="close-outline" size={22} color={blue} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingVertical: 8 }}>
            <Text style={{ color: c.muted, lineHeight: 20 }}>
              Applies to Scripture in Bible and Study on this device.
            </Text>
            {label("Text size")}
            <View style={line}>
              {Platform.OS === "web" ? (
                <input
                  type="range"
                  aria-label="Text size"
                  style={{ width: "80%", accentColor: reading.activeFill }}
                  min={15}
                  max={32}
                  value={size}
                  onChange={(e) => change({ size: +e.target.value })}
                />
              ) : (
                <View style={row}>
                  {button(" A− ", () => change({ size: Math.max(15, size - 1) }))}
                  {button(" A+ ", () => change({ size: Math.min(32, size + 1) }))}
                </View>
              )}
              <Text style={{ color: c.ink }}>{size} px</Text>
            </View>
            {(Object.keys(choices) as (keyof typeof choices)[]).map((k, i) =>
              phone && k === "width" ? null : (
                <View key={k} style={{ gap: 8 }}>
                  {label(["Typeface", "Line spacing", "Reading layout", "Reading width", "Appearance"][i])}
                  {segments(choices[k], prefs[k], (n) => change({ [k]: n }))}
                </View>
              ),
            )}
            {(["numbers", "headings", "redLetters", "marks"] as const).map((k) => {
              const name = {
                numbers: "Verse numbers",
                headings: "Section headings",
                redLetters: "Words of Jesus in red",
                marks: "Highlights & annotations",
              }[k];
              return (
                <View key={k} style={line}>
                  <Text style={{ color: c.ink, fontWeight: "600", flexShrink: 1 }}>{name}</Text>
                  <Switch
                    accessibilityLabel={name}
                    trackColor={{ true: reading.activeFill, false: dark ? "#746e65" : "#8494a3" }}
                    {...(Platform.OS === "web" ? { activeThumbColor: reading.activeText } : {})}
                    thumbColor={dark && prefs[k] ? theme.dark.page : "white"}
                    value={prefs[k]}
                    onValueChange={(v) => change({ [k]: v })}
                  />
                </View>
              );
            })}
          </ScrollView>
          <View style={[line, { paddingTop: 8, borderTopWidth: 1, borderTopColor: c.line }]}>
            {button("  Reset  ", () => change(defaults))}
            {button("  Done  ", close, true)}
          </View>
        </View>
        <Pressable style={{ position: "absolute", inset: 0 }} accessible={false} tabIndex={-1} onPress={close} />
      </View>
    </Modal>
  );
}
