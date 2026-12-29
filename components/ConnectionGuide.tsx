import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "./theme";

export function ConnectionGuide({ dark, welcome = false }: { dark: boolean; welcome?: boolean }) {
  const [open, setOpen] = useState(false);
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const body = [s.body, { color: palette.muted }];
  const title = [s.title, { color: palette.ink }];
  return <View>
    <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={s.toggle}>
      <Ionicons name="shield-checkmark-outline" size={18} color={accent} />
      <Text style={[s.title, { color: accent, flexShrink: 1 }]}>{welcome ? "How does sharing work?" : "How connections work"}</Text>
      <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={accent} />
    </Pressable>
    {open && <View style={[s.details, { borderColor: palette.line }]}>
      <Text style={title}>Friends · one-to-one</Text>
      <Text style={body}>Send a request to someone you know. Once accepted, you can see each other’s account email if available. When you post to several friends, each gets a separate conversation.</Text>
      <Text style={title}>Private circles · group discussion</Text>
      <Text style={body}>Anyone signed in with the invitation can join. Members discuss posts shared during their membership. Joining a circle doesn’t add its members as friends.</Text>
      <Text style={title}>What stays private?</Text>
      <Text style={body}>Connecting never opens your journal to others. Save privately keeps an encouragement out of Community conversations. Post shares a separate copy that the service and your chosen audience can read.</Text>
      <Text style={body}>You can share Scripture and prayer requests with either audience. Muting alerts keeps the connection and access to shared posts.</Text>
    </View>}
  </View>;
}

const s = StyleSheet.create({
  toggle: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  title: { fontSize: 14, fontWeight: "700", lineHeight: 20 },
  body: { fontSize: 14, lineHeight: 21 },
  details: { gap: 7, borderTopWidth: 1, paddingTop: 12, paddingBottom: 6 }
});
