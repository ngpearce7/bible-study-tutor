import { useContext, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { JournalContext, JournalPilotContext } from "@/data/journalContext";
import { isEncryptedWriting } from "@/data/encryptionIndicator";

type Props = { dark?: boolean; iconOnly?: boolean } & (
  | { mode: "editor" | "journal" | "account" }
  | { mode: "saved"; record: Parameters<typeof isEncryptedWriting>[1]; label?: string }
);

export function EncryptionBadge(props: Props) {
  const key = useContext(JournalContext);
  const pilot = useContext(JournalPilotContext);
  const [visible, show] = useState(false);
  if (!pilot || !key || (props.mode === "saved" && !isEncryptedWriting(key.profile, props.record))) return null;
  const label = props.mode === "saved" ? props.label : props.mode === "editor" ? "Encrypted when synced"
    : props.mode === "account" ? "Journal encryption enabled" : "Encrypted writing";
  const color = props.dark ? "#92d8b6" : "#226449";
  const close = () => show(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={label || "Encrypted writing"}
      accessibilityHint="Explains what journal encryption covers" hitSlop={5}
      onPress={event => { event.stopPropagation(); show(true); }}
      style={({ pressed }) => [s.badge, { opacity: pressed ? 0.6 : 1 }]}>
      <View accessible={false} style={s.icon}>
        <View style={[s.arch, { borderColor: color }]} />
        <View style={[s.base, { borderColor: color }]}><View style={[s.pin, { backgroundColor: color }]} /></View>
      </View>
      {!props.iconOnly && !!label && <Text style={[s.label, { color }]}>{label}</Text>}
    </Pressable>
    {visible && <Modal transparent visible onRequestClose={close} animationType="fade">
      <View style={s.overlay}>
        <ScrollView style={[s.panel, { backgroundColor: props.dark ? "#202a31" : "#fff" }]} contentContainerStyle={s.content}>
          <Text accessibilityRole="header" style={[s.heading, { color }]}>Encrypted writing</Text>
          <Text style={[s.body, { color: props.dark ? "#f0f4f6" : "#23374a" }]}>Your device encrypts personal entries (including titles and references), private study answers, drafts, review notes, encouragements, bookmark notes and memory notes before syncing. The lock doesn’t confirm that syncing has finished.</Text>
          <Text style={[s.body, { color: props.dark ? "#f0f4f6" : "#23374a" }]}>Shared copies, passage references outside personal entries, saved verse text and dates are outside journal encryption. A shared copy can still be read by its recipients.</Text>
          <Pressable accessibilityRole="button" onPress={close} style={s.close}><Text style={s.closeText}>Close</Text></Pressable>
        </ScrollView>
      </View>
    </Modal>}
  </>;
}

const s = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", alignSelf: "center", minHeight: 30, minWidth: 24, gap: 6, justifyContent: "center" },
  icon: { width: 14, height: 16, alignItems: "center" },
  arch: { width: 9, height: 7, borderWidth: 1.7, borderBottomWidth: 0, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  base: { width: 14, height: 10, marginTop: -1, borderWidth: 1.7, borderRadius: 3, alignItems: "center", justifyContent: "center" },
  pin: { width: 2, height: 4, borderRadius: 2 },
  label: { fontSize: 13, fontWeight: "600", flexShrink: 1 },
  overlay: { flex: 1, backgroundColor: "rgba(10,20,30,0.55)", justifyContent: "center", alignItems: "center", padding: 20 },
  panel: { flexGrow: 0, width: "100%", maxWidth: 410, maxHeight: "85%", borderRadius: 18 },
  content: { padding: 22, gap: 14 },
  heading: { fontSize: 19, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
  close: { backgroundColor: "#23496d", borderRadius: 24, padding: 13, alignItems: "center" },
  closeText: { color: "#fff", fontWeight: "600" }
});
