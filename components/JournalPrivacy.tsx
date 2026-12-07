import { EncryptionBadge } from "@/components/EncryptionBadge";
import React, { useContext, useEffect, useMemo, useState } from "react";
import { AppState, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { confirmDevice, type PendingPasskey, deviceAvailable, forgetDevice, hasDevice, loadDevice, rememberDevice } from "../data/journalDevice";
import { journalTimer } from "../data/journalIdle";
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
const web = Platform.OS === "web";
const unlockLabel = web ? "Unlock with passkey" : "Use saved biometric key";
const explanation = web
  ? "On a personal device, create a passkey and confirm it to protect a local copy of your journal key. Your device may use Face ID, Touch ID or a passcode. Your passkey provider may sync the passkey. Keep your recovery key."
  : "Use device biometrics to protect a saved journal key on this personal device. Keep your recovery key.";
function useDevice(profile?: string, session = 0) {
  const [available, setAvailable] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let active = true;
    if (!profile) { setSaved(false); setAvailable(false); }
    if (profile) {
      try { setSaved(hasDevice(profile)); } catch { setSaved(false); }
      deviceAvailable().then(ok => { if (active) setAvailable(ok); }).catch(() => {});
    }
    return () => { active = false; };
  }, [profile, session]);
  return { available, saved, setSaved };
}
function PasskeyConfirmation({ journal, pending, finish }: {
  journal: JournalKey; pending: PendingPasskey; finish: (saved: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      await confirmDevice(journal.profile, journal.code, pending);
      finish(true);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return <Modal transparent onRequestClose={() => { if (!busy) finish(false); }}>
    <View style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#0008" }}>
      <View style={s.card}>
        <Text accessibilityRole="header" style={s.heading}>Your journal is unlocked</Text>
        <Text accessibilityLiveRegion="polite" style={s.body}>{failed
          ? "This browser couldn’t verify the passkey for journal encryption. Try again or continue using your recovery key."
          : "Confirm the passkey you just created to finish remembering this browser."}</Text>
        <Button label={busy ? "Verifying…" : "Confirm passkey"} disabled={busy} onPress={confirm} />
        <Button label="Continue without saving" disabled={busy} onPress={() => finish(false)} />
      </View>
    </View>
  </Modal>;
}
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
  const [session, resetSession] = useState(0);
  const device = useDevice(expected ? profile : undefined, session);
  const [pending, setPending] = useState<PendingPasskey>();
  const [saveFailed, setSaveFailed] = useState(false);
  const [rememberHere, setRememberHere] = useState(false);
  const [working, setWorking] = useState(false);
  const timer = React.useRef<ReturnType<typeof journalTimer> | null>(null);
  const key = useMemo(() => profile && expected && code && verifier(code, profile) === expected
    ? { profile, code } : null, [profile, expected, code]);
  useEffect(() => { if (!expected) { setCode(""); setInput(""); } }, [expected]);
  const controls = useMemo(() => ({ unlock: setCode, lock: () => { resetSession(n => n + 1); setPending(undefined); setSaveFailed(false); setRememberHere(false); setInput(""); setMessage(""); setCode(""); } }), []);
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
  useEffect(() => {
    if (!key || !state.ready) return;
    const idle = journalTimer(controls.lock);
    timer.current = idle;
    const events = ["pointerdown", "touchstart", "keydown", "input", "wheel", "touchmove"];
    const activity = (event: Event) => { if (event.isTrusted && !document.hidden) idle.activity(); };
    const resume = () => idle.resume();
    const subscription = web ? null : AppState.addEventListener("change", value => {
      if (value === "active") resume();
    });
    if (web) {
      events.forEach(name => document.addEventListener(name, activity, { capture: true, passive: true }));
      document.addEventListener("visibilitychange", resume);
      window.addEventListener("pageshow", resume);
      window.addEventListener("focus", resume);
    }
    return () => {
      idle.stop();
      timer.current = null;
      subscription?.remove();
      if (web) {
        events.forEach(name => document.removeEventListener(name, activity, true));
        document.removeEventListener("visibilitychange", resume);
        window.removeEventListener("pageshow", resume);
        window.removeEventListener("focus", resume);
      }
    };
  }, [key, state.ready, controls]);
  async function unlock(saved: boolean) {
    if (!profile || working) return;
    setMessage("");
    setWorking(true);
    try {
      const candidate = saved ? await loadDevice(profile) : normalizeKey(input);
      if (!candidate || verifier(candidate, profile) !== expected) throw Error();
      if (!saved && rememberHere && !device.saved) {
        try {
          const next = await rememberDevice(profile, candidate);
          setPending(next);
          device.setSaved(!next);
        } catch {
          // A verified recovery key always unlocks this session, even when storage fails.
          setSaveFailed(true);
        }
      }
      setRememberHere(false); setInput(""); setMessage(""); setCode(candidate);
    } catch { setMessage(saved ? "Device unlock failed or was cancelled. Use your recovery key instead." : "Could not unlock. Check your journal recovery key or try again."); }
    finally { setWorking(false); }
  }
  function prompt(cancel?: () => void) {
    return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.screen}>
      <View style={s.card}>
        <Text style={s.heading}>{!state ? "Checking journal privacy…" : key ? "Encrypting existing entries…" : "Unlock your journal"}</Text>
        {state && !key && <>
          {(device.saved || !web) && <Button label={unlockLabel} disabled={working} onPress={() => unlock(true)} />}
          <Text style={s.body}>Enter the journal recovery key saved during setup. Your account password and account recovery code cannot unlock your writing.</Text>
          <KeyInput value={input} set={setInput} />
          {device.available && !device.saved && state.ready && <>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: rememberHere }} disabled={working}
              style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }} onPress={() => setRememberHere(value => !value)}>
              <View style={{ borderWidth: 2, borderColor: "#23496d", borderRadius: 5, width: 23, height: 23, alignItems: "center", justifyContent: "center", backgroundColor: rememberHere ? "#23496d" : "#fff" }}>
                {rememberHere && <Text style={{ color: "#fff", fontWeight: "700" }}>✓</Text>}
              </View>
              <Text style={s.body}>Remember this device</Text>
            </Pressable>
            {rememberHere && <Text style={s.body}>{explanation}</Text>}
          </>}
          {cancel && <Text style={s.body}>Your journal locks after 15 minutes of inactivity. Save unfinished work before stepping away.</Text>}
          <Button label={working ? "Verifying…" : "Unlock"} disabled={working} onPress={() => unlock(false)} />
        </>}
        {key && <Text style={s.body}>Keep this screen open while your device encrypts saved writing. If interrupted, unlock again to resume.</Text>}
        {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
        {!!message && key && <Button label="Retry encryption" onPress={() => retry(n => n + 1)} />}
        {cancel && <Button label="Back to Home" disabled={working} onPress={() => { setRememberHere(false); setInput(""); setMessage(""); cancel(); }} />}
        <Button label="Sign out" disabled={working} onPress={() => void signOut()} />
      </View>
    </ScrollView>;
  }
  // Keep interrupted migrations exclusive until every row is protected.
  if (expected && !state.ready) return prompt();
  const content = web ? children : <View style={{ flex: 1 }} onTouchStart={() => timer.current?.activity()} onTouchMove={() => timer.current?.activity()}>{children}</View>;
  return <JournalPilotContext.Provider value={!!state}><Control.Provider value={controls}><JournalContext.Provider value={key}><PilotServices key={session + ":" + expected} profile={state.profile} unlockScreen={expected && !key ? prompt : undefined}>
    {key && pending && <PasskeyConfirmation journal={key} pending={pending} finish={saved => {
      device.setSaved(saved); setPending(undefined);
    }} />}
    {key && saveFailed && <Modal transparent onRequestClose={() => setSaveFailed(false)}>
      <View style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#0008" }}>
        <View style={s.card}>
          <Text style={s.heading}>Your journal is unlocked</Text>
          <Text style={s.body}>This device wasn’t remembered. You can use your journal now. Keep your recovery key for next time.</Text>
          <Button label="Continue to journal" onPress={() => setSaveFailed(false)} />
        </View>
      </View>
    </Modal>}
    {content}
  </PilotServices></JournalContext.Provider></Control.Provider></JournalPilotContext.Provider>;
}

export function PrivacySettings() {
  const key = useContext(JournalContext);
  const control = useContext(Control);
  const state = useQuery(api.journal.status, {});
  const device = useDevice(key?.profile);
  const [pending, setPending] = useState<PendingPasskey>();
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
    <Text style={s.body}>Open the Journal tab to unlock your writing, then return here to manage device unlock. Your journal locks after 15 minutes of inactivity.</Text>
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
      try { await forgetDevice(key.profile); }
      catch { setMessage("Encryption is off. This device may still have a saved key."); }
    } catch {
      setMessage("Could not confirm the change. Check your connection, writing sync and encryption status before retrying. Large journals may exceed the test limit.");
    } finally { setBusy(false); }
  }
  async function remember(save: boolean) {
    if (!key || busy) return;
    setBusy(true);
    try {
      if (save) {
        const next = await rememberDevice(key.profile, key.code);
        if (next) { setPending(next); return; }
      } else await forgetDevice(key.profile);
      device.setSaved(save);
      setMessage(save ? "Device unlock enabled. Keep your recovery key." : web
        ? "Saved journal key removed from this browser. You can remove the passkey separately in your password manager."
        : "Saved key removed from this device.");
    } catch { setMessage("Couldn’t update this device. Keep using your recovery key."); }
    finally { setBusy(false); }
  }
  return <View style={s.card}>
    <Text style={s.heading}>Journal privacy · Admin preview</Text>
    {key && pending && <PasskeyConfirmation journal={key} pending={pending} finish={saved => {
      device.setSaved(saved); setPending(undefined);
      setMessage(saved ? "Device unlock enabled. Keep your recovery key." : "This device wasn’t remembered.");
    }} />}
    <EncryptionBadge mode="account" />
    {!key && <Text style={s.body}>Journal encryption is off. Optional encryption can help protect the writing listed below when it syncs.</Text>}
    <Text style={s.body}>This setting applies to study answers, drafts, review notes, private encouragements, bookmark notes and memory verse notes. Passage references, dates, account details and shared copies remain visible to the service. Edit shared copies separately.</Text>
    {key ? <>
      <Text style={s.body}>Your journal locks after 15 minutes of inactivity, on restart or when you sign out. Save unfinished work before leaving.</Text>
      <Button label="Lock now" onPress={control.lock} disabled={busy} />
      {disabling ? <>
        <Text style={s.body}>Save drafts and close other sessions first. This will send your existing writing to the service in readable form. Future synced writing and backups may also be readable by people with database access. Turning encryption back on won’t erase older copies.</Text>
        <Text style={s.body}>Writing sync must be on. Enter your journal recovery key again to confirm.</Text>
        <KeyInput value={confirmation} set={confirm} />
        <Button label="Decrypt writing and turn off encryption" disabled={busy || normalizeKey(confirmation) !== key.code} onPress={disableEncryption} />
        <Button label="Cancel" disabled={busy} onPress={() => { setDisabling(false); confirm(""); setMessage(""); }} />
      </> : <Button label="Turn off journal encryption" onPress={() => { confirm(""); setDisabling(true); setMessage(""); }} />}
      {device.available && !device.saved && <>
        <Text style={s.body}>{explanation}</Text>
        <Button label="Remember this device" disabled={busy} onPress={() => remember(true)} />
      </>}
      {(device.saved || !web) && <Button label="Forget this device" disabled={busy} onPress={() => remember(false)} />}
    </> : candidate ? <>
      <Text style={s.body}>Save this key in a password manager, separately from this device. Anyone with the key and the encrypted data can read your writing. Never send it to support.</Text>
      <Text selectable style={s.code}>{candidate.match(/.{8}/g)?.join("-")}</Text>
      <Text style={s.body}>Enter the saved key to confirm. Turning encryption off during the admin preview requires this key and is limited to smaller journals. Keep it for new devices and whenever device unlock is unavailable. Losing it can permanently lock you out of this account’s content, even after a password reset.</Text>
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
