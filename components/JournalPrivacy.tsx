import { EncryptionBadge } from "@/components/EncryptionBadge";
import React, { useContext, useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { JournalContext, JournalPilotContext, PilotServicesContext } from "../data/journalContext";
import * as legal from "../data/journalPilotLegal";
import { useWritingConsent } from "./WritingConsent";
import type { Id } from "../convex/_generated/dataModel";
import { encryptWrite, decryptRead, migrationWrite, restoreWriting, type JournalKey } from "../data/journalFields";
import { newKey, normalizeKey, verifier } from "../data/journalCrypto";

const Control = React.createContext({ unlock: (_code: string) => {}, lock: () => {} });
const biometric = { requireAuthentication: true, authenticationPrompt: "Unlock your Bible Study Tutor journal",
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const alias = (id: string) => "bst.journal." + id;
function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={[s.button, disabled && { opacity: 0.5 }]}><Text style={s.label}>{label}</Text></Pressable>;
}
function KeyInput({ value, set }: { value: string; set: (code: string) => void }) {
  return <TextInput accessibilityLabel="Journal recovery key" secureTextEntry autoCorrect={false} autoCapitalize="none"
    autoComplete="off" spellCheck={false} style={s.input} placeholder="Journal recovery key" placeholderTextColor="#556579"
    value={value} onChangeText={set} />;
}
function PilotServices({ profile, children, unlockScreen }: React.PropsWithChildren<{ profile: Id<"profiles">; unlockScreen?: (cancel: () => void) => React.ReactNode }>) {
  const writing = useWritingConsent(profile);
  return <PilotServicesContext.Provider value={{ writing, legal, encryptWrite, decryptRead, unlockScreen,
    settings: <PrivacySettings /> }}>{children}</PilotServicesContext.Provider>;
}

export default function JournalPrivacy({ state, children }: React.PropsWithChildren<{
  state: { profile: Id<"profiles">; verifier: string; ready: boolean }
}>) {
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [attempt, retry] = useState(0);
  const { signOut } = useAuthActions();
  const client = useConvex();
  const profile = state?.profile;
  const expected = state?.verifier;
  const key = useMemo(() => profile && expected && code && verifier(code, profile) === expected
    ? { profile, code } : null, [profile, expected, code]);
  useEffect(() => { if (!expected) { setCode(""); setInput(""); } }, [expected]);
  const [session, resetSession] = useState(0);
  const controls = useMemo(() => ({ unlock: setCode, lock: () => { resetSession(n => n + 1); setInput(""); setMessage(""); setCode(""); } }), []);
  useEffect(() => {
    if (!key || !expected || state?.ready) return;
    let stopped = false;
    async function migrate(active: JournalKey, hash: string) {
      setMessage("");
      while (!stopped) {
        const item = await client.query(api.journal.next, { verifier: hash });
        if (stopped) return;
        const done = await client.mutation(api.journal.replace, { verifier: hash, ...migrationWrite(active, item, hash) });
        if (done) break;
      }
    }
    migrate(key, expected).catch(() => { if (!stopped) setMessage("Encryption paused. Your remaining entries still need protection. Reconnect and retry, or contact support without sending your key."); });
    return () => { stopped = true; };
  }, [key, expected, state?.ready, client, attempt]);
  async function unlock(device: boolean) {
    if (!profile) return;
    try {
      const candidate = device ? await SecureStore.getItemAsync(alias(profile), biometric) : normalizeKey(input);
      if (!candidate || verifier(candidate, profile) !== expected) throw Error();
      setInput(""); setMessage(""); setCode(candidate);
    } catch { setMessage("Could not unlock. Check your journal recovery key or try again."); }
  }
  function prompt(cancel?: () => void) {
    return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.screen}>
      <View style={s.card}>
        <Text style={s.heading}>{!state ? "Checking journal privacy…" : key ? "Encrypting existing entries…" : "Unlock your journal"}</Text>
        {state && !key && <>
          <Text style={s.body}>Enter the journal recovery key saved during setup. Your account password and account recovery code cannot unlock your writing.</Text>
          <KeyInput value={input} set={setInput} />
          {cancel && <Text style={s.body}>Unlock once for this session to access private writing. You can keep browsing without unlocking.</Text>}
          <Button label="Unlock" onPress={() => unlock(false)} />
          {Platform.OS !== "web" && <Button label="Use saved biometric key" onPress={() => unlock(true)} />}
        </>}
        {key && <Text style={s.body}>Keep this screen open while your device encrypts saved writing. If interrupted, unlock again to resume.</Text>}
        {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
        {!!message && key && <Button label="Retry encryption" onPress={() => retry(n => n + 1)} />}
        {cancel && <Button label="Back to Home" onPress={() => { setInput(""); setMessage(""); cancel(); }} />}
        <Button label="Sign out" onPress={() => void signOut()} />
      </View>
    </ScrollView>;
  }
  // Keep interrupted migrations exclusive until every row is protected.
  if (expected && !state.ready) return prompt();
  return <JournalPilotContext.Provider value={!!state}><Control.Provider value={controls}><JournalContext.Provider value={key}><PilotServices key={session + ":" + expected} profile={state.profile} unlockScreen={expected && !key ? prompt : undefined}>{children}</PilotServices></JournalContext.Provider></Control.Provider></JournalPilotContext.Provider>;
}

export function PrivacySettings() {
  const key = useContext(JournalContext);
  const control = useContext(Control);
  const state = useQuery(api.journal.status, {});
  const checkStudies = useMutation(api.journal.checkStudies);
  const client = useConvex();
  const [disabling, setDisabling] = useState(false);
  const enable = useMutation(api.journal.enable);
  const [candidate, setCandidate] = useState("");
  const [confirmation, confirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!key) { setDisabling(false); confirm(""); }
  }, [key]);
  if (!state) return null;
  if (state.verifier && !key) return <View style={s.card}>
    <Text style={s.heading}>Journal encryption is on</Text>
    <Text style={s.body}>Your journal is locked. Open the Journal tab to unlock it for this session, then return here to manage encryption.</Text>
  </View>;
  async function activate() {
    if (!state || !candidate || normalizeKey(confirmation) !== candidate) return;
    setBusy(true);
    try {
      setMessage("Checking saved studies and drafts before enabling encryption…");
      let check = await checkStudies({ profile: state.profile });
      while (check === "continue") check = await checkStudies({ profile: state.profile });
      if (check !== "ready") {
        setMessage("A saved study or draft is too large to encrypt. Setup has stopped. Your writing is unchanged. Contact support without sharing your key or writing.");
        return;
      }
      await enable({ profile: state.profile, verifier: verifier(candidate, state.profile) });
      control.unlock(candidate);
      setCandidate(""); confirm(""); setMessage("");
    } catch { setMessage("Could not confirm setup. Keep your recovery key and reconnect before trying again."); }
    finally { setBusy(false); }
  }
  async function disableEncryption() {
    if (!key || !state?.ready || busy || !disabling || normalizeKey(confirmation) !== key.code) return;
    setBusy(true);
    setMessage("Checking and decrypting your writing on this device…");
    try {
      const snapshot = await client.query(api.journal.previewDisable, { verifier: state.verifier });
      const restored = restoreWriting(key, state.verifier, snapshot);
      await client.mutation(api.journal.disable, restored);
      control.lock();
      setDisabling(false);
      confirm("");
      setMessage("Journal encryption is off. Keep your old key for any encrypted backups.");
      if (Platform.OS !== "web") {
        try { await SecureStore.deleteItemAsync(alias(key.profile), biometric); }
        catch { setMessage("Encryption is off. This device may still have a saved key."); }
      }
    } catch {
      setMessage("Could not confirm the change. Check your connection, writing sync and encryption status before retrying. Large journals may exceed the test limit.");
    } finally { setBusy(false); }
  }
  async function remember(save: boolean) {
    if (!key) return;
    try {
      if (save) {
        if (!SecureStore.canUseBiometricAuthentication()) throw Error();
        await SecureStore.setItemAsync(alias(key.profile), key.code, biometric);
      } else await SecureStore.deleteItemAsync(alias(key.profile), biometric);
      setMessage(save ? "Biometric unlock enabled on this device. Keep your recovery key." : "Saved key removed from this device.");
    } catch { setMessage("Device key change failed. Check your biometric settings and keep your recovery key."); }
  }
  return <View style={s.card}>
    <Text style={s.heading}>Journal privacy · Admin preview</Text>
    <EncryptionBadge mode="account" />
    {!key && <Text style={s.body}>Journal encryption is off. Optional encryption can help protect the writing listed below when it syncs.</Text>}
    <Text style={s.body}>This setting applies to study answers, drafts, review notes, private encouragements, bookmark notes and memory verse notes. Passage references, dates, account details and shared copies remain visible to the service. Edit shared copies separately.</Text>
    {key ? <>
      <Text style={s.body}>Lock before leaving a shared device. Save unfinished work first. Restarting the app or signing out also locks your journal.</Text>
      <Button label="Lock now" onPress={control.lock} disabled={busy} />
      {disabling ? <>
        <Text style={s.body}>Save drafts and close other sessions first. This will send your existing writing to the service in readable form. Future synced writing and backups may also be readable by people with database access. Turning encryption back on won’t erase older copies.</Text>
        <Text style={s.body}>Writing sync must be on. Enter your journal recovery key again to confirm.</Text>
        <KeyInput value={confirmation} set={confirm} />
        <Button label="Decrypt writing and turn off encryption" disabled={busy || normalizeKey(confirmation) !== key.code} onPress={disableEncryption} />
        <Button label="Cancel" disabled={busy} onPress={() => { setDisabling(false); confirm(""); setMessage(""); }} />
      </> : <Button label="Turn off journal encryption" onPress={() => { confirm(""); setDisabling(true); setMessage(""); }} />}
      {Platform.OS !== "web" && <>
        <Button label="Enable biometric unlock" onPress={() => remember(true)} />
        <Button label="Remove saved key" onPress={() => remember(false)} />
      </>}
    </> : candidate ? <>
      <Text style={s.body}>Save this key in a password manager, separately from this device. Anyone with the key and the encrypted data can read your writing. Never send it to support.</Text>
      <Text selectable style={s.code}>{candidate.match(/.{8}/g)?.join("-")}</Text>
      <Text style={s.body}>Enter the saved key to confirm. Turning encryption off during the admin preview requires this key and is limited to smaller journals. You’ll need it on other devices and after restarting. Losing it can permanently lock you out of this account’s content, even after a password reset.</Text>
      <KeyInput value={confirmation} set={confirm} />
      <Button disabled={busy || normalizeKey(confirmation) !== candidate} label="Encrypt existing and future writing" onPress={activate} />
      <Button disabled={busy} label="Cancel" onPress={() => { setCandidate(""); confirm(""); setMessage(""); }} />
    </> : <>
      <Text style={s.body}>Save open drafts and close other sessions first. Setup converts eligible saved entries on this device before syncing them back to the cloud. Older backups and previously shared copies may remain readable.</Text>
      <Button label="Set up journal encryption" onPress={() => {
        try { setCandidate(newKey()); } catch { setMessage("Secure key generation unavailable. Use a supported app or HTTPS."); }
      }} />
    </>}
    {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
  </View>;
}
const s = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: "center", backgroundColor: "#eef3f7", padding: 24, paddingVertical: 64 },
  card: { width: "100%", maxWidth: 640, alignSelf: "center", backgroundColor: "#f3f7fa", padding: 16, gap: 12, borderRadius: 16, marginVertical: 10 },
  heading: { fontSize: 19, fontWeight: "700", color: "#182941" },
  body: { fontSize: 14, lineHeight: 21, color: "#29425c" },
  code: { color: "#162940", fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", fontSize: 16, lineHeight: 24 },
  input: { minHeight: 46, borderWidth: 1, borderColor: "#72859c", color: "#162940", backgroundColor: "white", padding: 10, borderRadius: 10 },
  button: { backgroundColor: "#244a70", padding: 13, borderRadius: 24, alignItems: "center" },
  label: { color: "white", textAlign: "center", fontWeight: "600" }
});
