import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "./theme";

export type ConnectionShortcut = "friend" | "create" | "join";
export type QuickActions = {
  initial: "menu" | "friend" | "create";
  signedIn: boolean;
  ready: boolean;
  hasDraft: boolean;
  close: () => void;
  write: () => void;
  pray: () => void;
  signIn: () => void;
};

export function CommunityQuickActions({ dark, actions, open }: {
  dark: boolean;
  actions: QuickActions;
  open: (action: ConnectionShortcut) => void;
}) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  function item(icon: keyof typeof Ionicons.glyphMap, label: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [s.item, { backgroundColor: pressed ? palette.selected : dark ? theme.dark.raised : theme.light.soft }]}>
      <Ionicons name={icon} size={21} color={accent} />
      <Text style={[s.label, { color: palette.ink }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={accent} />
    </Pressable>;
  }
  return <View style={s.group}>
    {item("create-outline", actions.hasDraft ? "Continue your encouragement" : "Write an encouragement", actions.write)}
    {actions.ready ? <>
      {item("heart-outline", "Share a prayer request", actions.pray)}
      <View style={[s.divider, { backgroundColor: palette.line }]} />
      {item("person-add-outline", "Add a friend", () => open("friend"))}
      {item("people-outline", "Create a circle", () => open("create"))}
      {item("arrow-forward-circle-outline", "Join a circle", () => open("join"))}
    </> : actions.signedIn ? <Text style={{ color: palette.muted }}>Waiting for your Community profile…</Text> : <>
      <Text style={{ color: palette.muted, lineHeight: 20 }}>Guest encouragements stay private. Sign in to share prayer requests, add friends or join a circle.</Text>
      {item("person-outline", "Sign in or create an account", actions.signIn)}
    </>}
  </View>;
}

const s = StyleSheet.create({
  group: { gap: 8 },
  divider: { height: 1, marginVertical: 4 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, padding: 13, borderRadius: 12 },
  label: { flex: 1, fontSize: 15, fontWeight: "700", lineHeight: 21 }
});
