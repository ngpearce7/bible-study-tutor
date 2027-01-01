import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { methods } from "@/data/methods";
import {
  fetchBiblePlanReadingPassage,
  type BibleApiTranslationId,
} from "@/data/biblePassage";
import type { CommunityReference } from "@/data/communityScripture";
import { scriptureType } from "./scriptureType";
import { cards } from "./methodCards";
import { theme } from "./theme";

export function journalPalette(dark: boolean) {
  return {
    ...(dark ? theme.dark : theme.light),
    blue: dark ? "#c7def4" : theme.brand.navy,
    gold: dark ? theme.dark.bronze : theme.light.bronzeText,
    soft: dark ? "#2b2c2f" : theme.light.soft,
    warm: dark ? theme.dark.selected : "#fbf2e6",
    button: dark ? "#bcd9f3" : theme.brand.navy,
    onButton: dark ? theme.light.ink : theme.light.surface,
    track: dark ? "#445465" : "#cfdeea",
  };
}
type Palette = ReturnType<typeof journalPalette>;
type IconName = keyof typeof Ionicons.glyphMap;

export function JournalButton({
  label,
  icon,
  onPress,
  color,
  text,
  selected,
  expanded,
  style,
  count,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  color: string;
  text?: string;
  selected?: boolean;
  expanded?: boolean;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
  count?: number | string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, expanded }}
      style={({ pressed }) => [j.button, style, pressed && { opacity: 0.65 }]}
      onPress={onPress}
    >
      {icon && <Ionicons name={icon} size={text ? 18 : 21} color={color} />}
      {text && <Text style={[j.buttonText, { color }]}>{text}</Text>}
      {count !== undefined && (
        <Text style={[j.buttonText, { color }]}>{count}</Text>
      )}
    </Pressable>
  );
}

export function JournalTitle({
  title,
  description,
  icon,
  warm,
  phone,
  palette: c,
  expanded,
  toggle,
}: {
  title: string;
  description: string;
  icon: IconName;
  warm?: boolean;
  phone: boolean;
  palette: Palette;
  expanded: boolean;
  toggle: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={toggle}
      style={[j.row, j.grow, { gap: phone ? 9 : 14, minHeight: 44 }]}
    >
      <View
        style={[
          j.tile,
          phone && { width: 35, height: 35 },
          { backgroundColor: warm ? c.warm : c.soft },
        ]}
      >
        <Ionicons
          name={icon}
          size={phone ? 18 : 21}
          color={warm ? c.gold : c.blue}
        />
      </View>
      <View style={j.grow}>
        <Text
          numberOfLines={expanded ? undefined : 2}
          style={{ color: c.ink, fontSize: phone ? 16 : 17, fontWeight: "700" }}
        >
          {title}
        </Text>
        <Text
          style={{ marginTop: 3, color: c.muted, fontSize: phone ? 13 : 14 }}
        >
          {description}
        </Text>
      </View>
    </Pressable>
  );
}

export function ContinueStudying({
  draft,
  index,
  phone,
  palette: c,
  resume,
  showDrafts,
  actionsOpen,
  toggleActions,
}: {
  draft: { methodId: string; passage: string; passageReference?: string };
  index: number;
  phone: boolean;
  palette: Palette;
  resume: () => void;
  showDrafts: () => void;
  actionsOpen: boolean;
  toggleActions: () => void;
}) {
  const method = methods.find((m) => m.id === draft.methodId);
  if (!method) return null;
  const step = Math.max(0, Math.min(index, method.steps.length - 1));
  const reference = draft.passageReference || draft.passage;
  const progress = `Step ${step + 1} of ${method.steps.length}`;
  return (
    <View
      style={[
        j.feature,
        { backgroundColor: c.soft },
        phone && {
          flexDirection: "column",
          padding: 13,
          gap: 12,
          alignItems: "stretch",
        },
      ]}
    >
      <Pressable
        style={[j.row, !phone && j.grow, { gap: phone ? 12 : 22 }]}
        accessibilityRole="button"
        accessibilityLabel={`Continue studying ${reference}, ${method.short}, ${progress}. Show drafts`}
        onPress={showDrafts}
      >
        <Image
          accessible={false}
          source={cards[method.id][0]}
          resizeMode="cover"
          style={[j.art, phone && { width: 72, height: 76 }]}
        />
        <View style={[j.grow, { gap: 4 }]}>
          <Text
            style={{
              fontSize: phone ? 11 : 12,
              letterSpacing: 0.9,
              fontWeight: "700",
              color: c.gold,
            }}
          >
            CONTINUE STUDYING
          </Text>
          <Text
            style={{
              fontSize: phone ? 19 : 23,
              fontWeight: "700",
              color: c.ink,
            }}
          >
            {reference}
          </Text>
          <Text style={{ fontSize: phone ? 13 : 14, color: c.muted }}>
            {method.short} · {progress} · {method.steps[step].title}
          </Text>
          <View
            style={{
              backgroundColor: c.track,
              maxWidth: 330,
              height: 6,
              borderRadius: 6,
              marginTop: 6,
            }}
          >
            <View
              style={{
                backgroundColor: c.blue,
                width: `${(100 * step) / method.steps.length}%`,
                height: 6,
                borderRadius: 6,
              }}
            />
          </View>
        </View>
      </Pressable>
      <View style={j.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Resume ${reference}`}
          style={[
            j.button,
            phone && j.grow,
            { backgroundColor: c.button, paddingHorizontal: 20 },
          ]}
          onPress={resume}
        >
          <Text style={{ color: c.onButton, fontSize: 15, fontWeight: "700" }}>
            Resume
          </Text>
          <Ionicons name="arrow-forward-outline" size={18} color={c.onButton} />
        </Pressable>
        <JournalButton
          label="Draft actions"
          icon="ellipsis-horizontal"
          color={c.blue}
          expanded={actionsOpen}
          onPress={toggleActions}
        />
      </View>
    </View>
  );
}

// Only a recognised Bible reference is looked up, after the reader requests it.
export function JournalScripture({
  reference,
  translation,
  palette: c,
}: {
  reference: CommunityReference;
  translation: BibleApiTranslationId | "bsb";
  palette: Palette;
}) {
  const [shown, show] = useState(false);
  const [text, setText] = useState("");
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const controller = new AbortController();
    fail(false);
    fetchBiblePlanReadingPassage(
      reference.reference,
      translation,
      controller.signal,
    )
      .then((passage) => {
        if (!controller.signal.aborted) setText(passage.text);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [shown, reference.reference, translation]);
  return (
    <View>
      <JournalButton
        label={shown ? "Hide Scripture" : "Show Scripture"}
        expanded={shown}
        color={c.gold}
        text={
          shown
            ? reference.reference + " · " + translation.toUpperCase()
            : "Show Scripture"
        }
        icon={shown ? "chevron-up-outline" : "book-outline"}
        onPress={() => show(!shown)}
        style={{ alignSelf: "flex-start" }}
      />
      {shown && (
        <Text selectable style={[j.verse, { color: c.ink }]}>
          {failed
            ? "Unable to load Scripture. Close and reopen to retry."
            : text || "Loading Scripture…"}
        </Text>
      )}
    </View>
  );
}

export const j = StyleSheet.create({
  shell: {
    width: "100%",
    maxWidth: 1060,
    alignSelf: "center",
    padding: 26,
    borderRadius: 20,
    borderWidth: 1,
    gap: 18,
  },
  row: { flexDirection: "row", alignItems: "center" },
  grow: { flex: 1, minWidth: 0 },
  button: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    minHeight: 44,
    minWidth: 44,
    gap: 7,
    borderRadius: 11,
  },
  buttonText: { fontWeight: "600", fontSize: 14, flexShrink: 1 },
  heading: { fontSize: 19, fontWeight: "700", letterSpacing: -0.35 },
  entry: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 12 },
  tile: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 22,
    borderRadius: 17,
  },
  art: { width: "26%", maxWidth: 224, height: 116, borderRadius: 12 },
  verse: { ...scriptureType, fontSize: 18, lineHeight: 29 },
  panel: { padding: 12, borderRadius: 14, gap: 8 },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
  outline: {
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  shortcuts: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    borderBottomWidth: 1,
    paddingBottom: 10,
  },
});
