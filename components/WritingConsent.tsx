import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { PRIVACY_POLICY_SECTIONS } from "../data/journalPilotLegal";
import { JournalContext, JournalPilotContext, WritingSyncOff } from "../data/journalContext";
// The signed-in pilot mounts before HomeScreen initializes the guest device key.
import { useMutation, useQuery } from "convex/react";

export function useWritingConsent(profileId: Id<"profiles"> | null) {
  const pilot = useContext(JournalPilotContext);
  const key = useContext(JournalContext);
  const allowed = useQuery(api.journal.writingConsent, pilot && profileId ? { profileId } : "skip");
  const save = useMutation(api.journal.setWritingConsent);
  const [visible, show] = useState(false);
  const [policy, expand] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Pending operations can outlive the render that started them (e.g. a
  // check-in followed by a separately requested share, or queued reader edits).
  const latest = useRef({ profileId, allowed });
  useEffect(() => { latest.current = { profileId, allowed }; }, [profileId, allowed]);
  const waiting = useRef<Array<(ok: boolean) => void>>([]);
  const finish = useCallback((ok: boolean) => {
    for (const resolve of waiting.current.splice(0)) resolve(ok);
    show(false);
    expand(false);
    setError("");
  }, []);
  useEffect(() => () => { for (const resolve of waiting.current.splice(0)) resolve(false); }, [profileId]);
  const request = useCallback(async (id: string, automatic: boolean) => {
    if (!pilot) return;
    const { profileId, allowed } = latest.current;
    if (!profileId || id !== profileId) throw new WritingSyncOff();
    if (allowed === true) return;
    if (allowed === false && automatic) throw new WritingSyncOff();
    const accepted = await new Promise<boolean>(resolve => {
      waiting.current.push(resolve);
      show(true);
    });
    if (!accepted) throw new WritingSyncOff();
  }, [pilot]);
  async function choose(next: boolean) {
    if (!profileId || busy) return;
    setBusy(true);
    try {
      await save({ profileId, allowed: next, version: WRITING_CONSENT_VERSION });
      if (latest.current.profileId !== profileId) return;
      latest.current.allowed = next;
      finish(next);
    } catch { setError("Could not save this choice. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  const status = allowed === true ? "On" : allowed === false ? "Off" : allowed === null ? "Not set" : "Checking…";
  const settings = <Pressable accessibilityRole="button" style={s.setting} disabled={!profileId} onPress={() => show(true)}>
    <Text style={s.title}>Writing sync · {status}</Text>
    <Text style={s.body}>Manage how the app saves personal writing to the cloud.</Text>
  </Pressable>;
  const dialog = <Modal visible={visible} animationType="fade" transparent onRequestClose={() => { if (!busy) finish(false); }}>
    <View style={s.overlay}>
      <ScrollView style={s.panel} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={s.title}>Allow writing to sync?</Text>
        <Text style={s.body}>Study answers, automatic drafts, reflections, encouragements and notes may include religious beliefs or other sensitive details. With your permission, the app stores this writing on US servers for saving and syncing during this admin preview.</Text>
        <Text style={s.body}>{key ? "Journal encryption is enabled for eligible writing." : "Optional journal encryption is off. Without it, people with database access may be able to read your writing."} Sharing sends a separate readable copy to the people you choose.</Text>
        <Text style={s.body}>You can read the Bible without allowing writing sync. Local recovery copies may remain on this device. Turning sync off in Account stops future writing uploads and leaves existing records in place.</Text>
        <Pressable accessibilityRole="button" onPress={() => expand(!policy)}><Text style={s.link}>{policy ? "Hide Privacy Policy" : "Read Privacy Policy"}</Text></Pressable>
        {policy && PRIVACY_POLICY_SECTIONS.map(section => <View key={section.title}><Text style={s.title}>{section.title}</Text><Text style={s.body}>{section.body}</Text></View>)}
        {!!error && <Text accessibilityRole="alert" style={s.body}>{error}</Text>}
        {allowed !== true && <Pressable accessibilityRole="button" disabled={busy || allowed === undefined} style={s.button} onPress={() => choose(true)}>
          <Text style={s.label}>I consent to saving and syncing my writing</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" disabled={busy} style={s.secondary} onPress={() => allowed === false ? finish(false) : choose(false)}>
          <Text style={s.link}>{allowed ? "Turn off writing sync" : "Keep writing sync off"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => finish(false)}><Text style={s.link}>Cancel</Text></Pressable>
      </ScrollView>
    </View>
  </Modal>;
  return { request, settings: pilot ? settings : null, dialog: pilot ? dialog : null, canSync: () => !pilot || latest.current.allowed === true };
}
const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.55)", padding: 20 },
  panel: { backgroundColor: "white", width: "100%", maxWidth: 510, maxHeight: "90%", flexGrow: 0, borderRadius: 18 },
  content: { padding: 20, gap: 14 },
  setting: { backgroundColor: "#eef4fa", padding: 16, borderRadius: 16, gap: 6, marginVertical: 10 },
  title: { fontWeight: "700", fontSize: 18, color: "#182941" },
  body: { fontSize: 15, lineHeight: 22, color: "#29425c" },
  link: { color: "#244a70", fontWeight: "600", textAlign: "center", paddingVertical: 6 },
  button: { backgroundColor: "#244a70", borderRadius: 22, padding: 14 },
  secondary: { borderWidth: 1, borderColor: "#7891ac", borderRadius: 22, padding: 8 },
  label: { color: "white", textAlign: "center", fontWeight: "600" }
});
