import { ContextTip } from "./ContextTip";
import { InlineHelpLink } from "./InlineHelpLink";
import { deviceErrorMessage, JournalDeviceError } from "../data/journalDeviceError";
import { BrowseSettings, LockedBrowse } from "./LockedBrowse";
import { accountBrowseChoices, browseChoices, browsePreference, browseTabs, type BrowseChoices, type BrowseTab } from "../data/journalAccess";
import { EncryptionBadge } from "@/components/EncryptionBadge";
import React, { useContext, useEffect, useMemo, useState } from "react";
import { AppState, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { confirmDevice, type PendingPasskey, deviceAvailable, forgetDevice, hasDevice, loadDevice, rememberDevice, repairDevice } from "../data/journalDevice";
import { passwordMaterial, takeJournalSignIn } from "../data/journalSignIn";
import { enablePasswordUnlock, forgetPasswordUnlock, hasPasswordUnlock, unlockPassword } from "../data/journalPassword";
import storage from "../data/deviceStorage";
import { takePrivateLogin } from "../data/privateLoginHandoff";
import { journalTimer } from "../data/journalIdle";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { JournalContext, JournalPilotContext, PilotServicesContext } from "../data/journalContext";
import { useWritingConsent } from "./WritingConsent";
import type { Id } from "../convex/_generated/dataModel";
import { encryptWrite, decryptRead, migrationWrite, restoreWriting, type JournalKey } from "../data/journalFields";
import { newKey, normalizeKey, verifier } from "../data/journalCrypto";

const PrivateLogin = React.lazy(() => import("./PrivateLogin"));
const RecoveryKeyControl = React.lazy(() => import("./PrivateLogin").then(module => ({ default: module.RecoveryKeyControl })));
const Control = React.createContext({ idle: true, toggleIdle: async () => {}, unlock: (_code: string) => {}, lock: () => {} });
const web = Platform.OS === "web";
const unlockLabel = web ? "Unlock with passkey" : "Use device unlock";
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
  const [failure, setFailure] = useState("");
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      await confirmDevice(journal.profile, journal.code, pending);
      finish(true);
    } catch (error) { setFailure(deviceErrorMessage(error)); }
    finally { setBusy(false); }
  }
  return <Modal transparent onRequestClose={() => { if (!busy) finish(false); }}>
    <View style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#0008" }}>
      <View style={s.card}>
        <Text accessibilityRole="header" style={s.heading}>Your journal is unlocked</Text>
        <Text accessibilityLiveRegion="polite" style={s.body}>{failure || "Confirm the new passkey to check that it can unlock your journal in this browser."}</Text>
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
function PasswordField({ value, set, label }: { value: string; set: (v: string) => void; label: string }) {
  return <TextInput secureTextEntry accessibilityLabel={label} autoComplete="current-password"
    autoCapitalize="none" autoCorrect={false} style={s.input} placeholder={label}
    placeholderTextColor="#556579" value={value} onChangeText={set} />;
}

function SignInSettings({ journal }: { journal: JournalKey }) {
  const [enabled, setEnabled] = useState(() => hasPasswordUnlock(journal.profile));
  const [editing, edit] = useState(false);
  const [password, change] = useState("");
  const [repeat, confirm] = useState("");
  const [busy, work] = useState(false);
  const [message, notify] = useState("");
  function clear() { change(""); confirm(""); edit(false); }
  async function save() {
    if (busy || password.length < 8 || password !== repeat) return;
    work(true);
    try {
      await enablePasswordUnlock(journal, password);
      setEnabled(true); clear();
      notify("Saved for this browser. Keep your recovery key for new devices or password resets.");
    } catch { notify("Couldn’t save on this browser. Keep using your existing unlock method."); }
    finally { work(false); }
  }
  return <>
    <Text style={s.heading}>Unlock with sign-in · {enabled ? "On" : "Off"}</Text>
    <Text style={s.body}>On a personal browser, use your account password to unlock your journal when you sign in. Anyone with your password and access to this browser could read your writing.</Text>
    {editing ? <>
      <Text style={s.body}>Enter your current sign-in password twice. This setup stays on this browser and cannot check it against your account. If you change your password, update this setting too.</Text>
      <PasswordField label="Current sign-in password" value={password} set={change} />
      <PasswordField label="Repeat sign-in password" value={repeat} set={confirm} />
      {!!repeat && password !== repeat && <Text style={s.body}>Passwords don’t match.</Text>}
      <Button label={busy ? "Saving…" : "Save on this browser"} disabled={busy || password.length < 8 || password !== repeat} onPress={save} />
      <Button label="Cancel" disabled={busy} onPress={clear} />
    </> : <>
      <Button label={enabled ? "Update saved unlock" : "Enable on this browser"} onPress={() => { edit(true); notify(""); }} />
      {enabled && <Button label="Turn off sign-in unlock" onPress={() => {
        try { forgetPasswordUnlock(journal.profile); setEnabled(false); notify("Sign-in unlock removed from this browser."); }
        catch { notify("Couldn’t remove the saved unlock. Check your browser settings."); }
      }} />}
    </>}
    {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
  </>;
}

function PilotServices({ profile, children, unlockScreen, unlockFields }: React.PropsWithChildren<{
  profile: Id<"profiles">;
  unlockScreen?: (cancel: () => void, cancelLabel?: string) => React.ReactNode;
  unlockFields?: React.ReactNode;
}>) {
  const writing = useWritingConsent(profile);
  const journal = useContext(JournalContext);
  const { lock } = useContext(Control);
  const storageKey = "bst.locked-tabs.v1." + profile;
  const encryptionEnabled = !!unlockScreen || !!journal;
  const [choices, setChoices] = useState<BrowseChoices>();
  const savePreference = useMutation(api.accountability.saveUiPreference);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!encryptionEnabled) return;
    let active = true;
    storage.getItem(storageKey).then(value => {
      if (active) setChoices(browseChoices(value));
    }).catch(() => {
      if (active) {
        setChoices(browseChoices(""));
        setStatus("Couldn’t load the choices saved on this device.");
      }
    });
    return () => { active = false; };
  }, [storageKey, encryptionEnabled]);
  async function change(current: BrowseChoices, synced: boolean, tab?: BrowseTab) {
    if (!journal || journal.profile !== profile || saving) return;
    setSaving(true);
    setStatus("");
    try {
      if (!synced && tab) {
        const next = { ...current, [tab]: !current[tab] };
        await storage.setItem(storageKey, JSON.stringify(next));
        setChoices(next);
        setStatus("Saved on this device only.");
      } else {
        await savePreference({
          profileId: profile,
          key: tab ? browsePreference + "." + tab : browsePreference,
          value: tab ? !current[tab] : browseTabs.filter(name => current[name])
        });
        setStatus("Saved to your account.");
      }
    } catch { setStatus("Couldn’t save your choices. Please try again."); }
    finally { setSaving(false); }
  }
  function selection(prefs?: Record<string, unknown>) {
    if (!prefs) return undefined;
    const result = accountBrowseChoices(prefs) ?? choices;
    return result && (!web || process.env.EXPO_PUBLIC_ENABLE_COMMUNITY_CIRCLES === "false")
      ? { ...result, accountability: false } : result;
  }
  return <PilotServicesContext.Provider value={{ writing, encryptWrite, decryptRead, unlockScreen, lockJournal: journal ? lock : undefined,
    browse: unlockScreen ? {
      choices: selection,
      render: unlock => <LockedBrowse profile={profile} unlock={unlock} />
    } : undefined,
    settings: prefs => {
      const current = selection(prefs);
      const synced = prefs?.[browsePreference] !== undefined;
      return <>
        <PrivacySettings>{unlockFields}</PrivacySettings>
        {journal && current && <BrowseSettings choices={current} synced={synced}
          change={tab => change(current, synced, tab)} saving={saving} status={status} />}
      </>;
    } }}>{children}</PilotServicesContext.Provider>;
}

// Private queries run in the screen itself, above its individual tab boundaries.
// Keep verification and the idle lock mounted if the screen fails to render.
class JournalScreenBoundary extends React.Component<React.PropsWithChildren<{
  unlocked: boolean; lock: () => void;
}>> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <ScrollView contentContainerStyle={s.screen}>
      <View style={[s.card, s.unlockCard]}>
        <Text accessibilityRole="alert" style={s.heading}>This screen couldn’t load</Text>
        <Text style={s.body}>{this.props.unlocked ? "Your journal is unlocked. " : ""}Try again or reopen the app{web ? " in a new tab without clearing your browser data" : ""}.</Text>
        <Button label="Try again" onPress={() => this.setState({ failed: false })} />
        {this.props.unlocked && <Button label="Lock journal" onPress={this.props.lock} />}
      </View>
    </ScrollView>;
  }
}

export default function JournalPrivacy({ state, children }: React.PropsWithChildren<{
  state: { profile: Id<"profiles">; verifier: string; ready: boolean; recommendSetup?: boolean; privateSignIn?: boolean; primaryPassword?: boolean }
}>) {
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [attempt, retry] = useState(0);
  const { signIn, signOut } = useAuthActions();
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
  const [idle, setIdle] = useState(true);
  const idleId = "bst.journal.idle." + profile;
  const [useRecovery, setUseRecovery] = useState(false);
  const [manual, setManual] = useState(false);
  const quickUnlock = device.saved && !manual;
  const privatePassword = web && state.privateSignIn && process.env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT === "enabled";
  const canUsePassword = privatePassword || (web && hasPasswordUnlock(profile));
  const passwordMode = canUsePassword && !useRecovery;
  const passwordLabel = privatePassword ? "Account password" : "Journal password";
  const [password, setPassword] = useState("");
  const pendingPrivate = React.useRef<ReturnType<typeof takePrivateLogin>>(undefined);
  useEffect(() => {
    if (!web || !expected || code || session || process.env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT !== "enabled") return;
    let active = true;
    pendingPrivate.current ??= takePrivateLogin(profile, () => client.query(api.privateAccess.envelope, {}));
    void pendingPrivate.current?.then(result => {
      if (!active) return;
      pendingPrivate.current = undefined;
      if (result && result.profile === profile && verifier(result.code, profile) === expected) setCode(result.code);
      else setMessage("Signed in. Please unlock your journal.");
    });
    return () => { active = false; };
  }, [profile, expected, code, session, client]);
  const login = React.useRef<ReturnType<typeof takeJournalSignIn>>(undefined);
  useEffect(() => {
    let active = true;
    storage.getItem(idleId).then(value => { if (active) setIdle(value !== "off"); }).catch(() => {});
    return () => { active = false; };
  }, [idleId]);
  const lock = React.useCallback(() => {
    resetSession(n => n + 1); setPending(undefined); setSaveFailed(false); setRememberHere(false);
    setManual(false); setPassword(""); setUseRecovery(false); setInput(""); setMessage(""); setCode("");
  }, [profile]);
  const controls = useMemo(() => ({ unlock: setCode, lock, idle, toggleIdle: async () => {
    await storage.setItem(idleId, idle ? "off" : "on");
    setIdle(!idle);
  } }), [idle, idleId, lock]);
  useEffect(() => {
    if (!web || !expected || !state.ready || session || code) return;
    let active = true;
    login.current ??= takeJournalSignIn();
    const attempt = login.current;
    if (!attempt) return;
    void attempt.then(async material => {
      if (!active) return;
      login.current = undefined;
      if (!material || !hasPasswordUnlock(profile)) return;
      const recovered = await unlockPassword(profile, expected, material);
      if (active) { setPassword(""); setInput(""); setCode(recovered); }
    }).catch(() => {
      if (active) setMessage("Signed in. Use your previous password, passkey or recovery key to unlock this browser.");
    });
    return () => { active = false; };
  }, [profile, expected, state.ready, session, code]);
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
    if (!key || !state.ready || !controls.idle) return;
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
  const resetForm = React.useCallback((recovery = false) => {
    setUseRecovery(recovery);
    setRememberHere(false);
    setPassword("");
    setInput("");
    setMessage("");
  }, []);
  const clearUnlock = React.useCallback(() => {
    setManual(false);
    resetForm();
  }, [resetForm]);

  async function unlock(saved: boolean) {
    if (!profile || working) return;
    if (!saved && !(passwordMode ? password : input.trim())) {
      setMessage(passwordMode ? "Enter your password to unlock your journal." : "Enter your journal recovery key.");
      return;
    }
    setMessage("");
    setWorking(true);
    try {
      let candidate;
      if (saved) {
        candidate = await loadDevice(profile);
      } else if (passwordMode && privatePassword) {
        const { authPasswordAccountId: email } = await client.query(api.accountability.accountIdentity, { profileId: profile });
        if (!email) throw Error("Account unavailable");
        const { signInWithJournal } = await import("./PrivateLogin");
        const recovered = await signInWithJournal(client, signIn, email, password, profile);
        if (recovered.profile !== profile) throw Error("Account mismatch");
        candidate = recovered.code;
      } else if (passwordMode) {
        candidate = await unlockPassword(profile, expected, await passwordMaterial(password));
      } else {
        candidate = normalizeKey(input);
      }
      if (!candidate || verifier(candidate, profile) !== expected) {
        if (saved && web) throw new JournalDeviceError("mismatch");
        throw Error();
      }
      if (!saved && !passwordMode && rememberHere && !device.saved) {
        try {
          const next = await rememberDevice(profile, candidate);
          setPending(next);
          device.setSaved(!next);
        } catch {
          // A verified recovery key always unlocks this session, even when storage fails.
          setSaveFailed(true);
        }
      }
      setManual(false);
      resetForm();
      setCode(candidate);
    } catch (error) {
      setMessage(saved ? deviceErrorMessage(error)
        : passwordMode ? "Couldn’t unlock your journal. Check your password and try again."
        : "Check your journal recovery key and try again.");
    }
    finally { setWorking(false); }
  }
  const unlockFields = state && !key && expected ? (
    <UnlockFields onClose={clearUnlock}>
      {!!message && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.notice}>{message}</Text>}
      {quickUnlock ? <>
        <Button label={working ? "Verifying…" : unlockLabel} disabled={working} onPress={() => unlock(true)} />
        <Text style={s.hint}>Confirm on this device with Face ID, Touch ID or your device passcode, where supported.</Text>
        <Pressable accessibilityRole="button" style={s.linkButton} disabled={working} onPress={() => { resetForm(); setManual(true); }}>
          <Text style={s.link}>{canUsePassword ? "Use password instead" : "Use recovery key instead"}</Text>
        </Pressable>
      </> : <>
        {passwordMode ? (
          <TextInput secureTextEntry autoComplete="current-password" autoCapitalize="none" autoCorrect={false}
            accessibilityLabel={passwordLabel}
            placeholder={passwordLabel}
            placeholderTextColor="#556579" style={[s.input, s.unlockInput]} value={password} editable={!working}
            onChangeText={value => { setMessage(""); setPassword(value); }}
            returnKeyType="go" onSubmitEditing={() => { if (password) void unlock(false); }} />
        ) : <>
          <Text style={s.body}>Use the journal recovery key you saved during setup. An account recovery code won’t work here.</Text>
          <KeyInput value={input} set={value => { setMessage(""); setInput(value); }} />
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
        </>}
        <Button label={working ? "Verifying…" : "Unlock journal"} disabled={working} onPress={() => unlock(false)} />
        {(device.saved || !web) && <Pressable accessibilityRole="button" style={s.alternative} disabled={working} onPress={() => unlock(true)}>
          <Text style={s.link}>{unlockLabel}</Text>
        </Pressable>}
        {canUsePassword && <Pressable accessibilityRole="button" style={s.linkButton} disabled={working} onPress={() => resetForm(passwordMode)}>
          <Text style={s.link}>{passwordMode ? "Use recovery key" : "Use password"}</Text>
        </Pressable>}
      </>}
    </UnlockFields>
  ) : null;
  function prompt(cancel?: () => void, cancelLabel = "Back to Home") {
    return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.screen}>
      <View style={[s.card, s.unlockCard]}>
        <Text accessibilityRole="header" style={s.heading}>{!state ? "Checking journal privacy…" : key ? "Encrypting existing entries…" : "Unlock your journal"}</Text>
        {unlockFields}
        {unlockFields && <InlineHelpLink id="unlock-journal" label="Help unlocking your journal" />}
        {unlockFields && cancel && idle && <Text style={s.hint}>Locks after 15 minutes of inactivity.</Text>}
        {key && <Text style={s.body}>Keep this screen open while your device encrypts saved writing. If interrupted, unlock again to resume.</Text>}
        {key && !!message && <>
          <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>
          <Button label="Retry encryption" onPress={() => retry(n => n + 1)} />
        </>}
        <View style={s.footer}>
          {cancel && <Pressable accessibilityRole="button" style={s.linkButton} disabled={working} onPress={cancel}>
            <Text style={s.footerText}>{cancelLabel}</Text>
          </Pressable>}
          <Pressable accessibilityRole="button" style={s.linkButton} disabled={working} onPress={() => void signOut()}>
            <Text style={s.footerText}>Sign out</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>;
  }
  // Keep interrupted migrations exclusive until every row is protected.
  if (expected && !state.ready) return prompt();
  const content = web ? children : <View style={{ flex: 1 }} onTouchStart={() => timer.current?.activity()} onTouchMove={() => timer.current?.activity()}>{children}</View>;
  return <JournalPilotContext.Provider value={!!state}><Control.Provider value={controls}><JournalContext.Provider value={key}><PilotServices key={session + ":" + expected} profile={state.profile} unlockScreen={unlockFields ? prompt : undefined} unlockFields={unlockFields}>
    {key && pending && <PasskeyConfirmation journal={key} pending={pending} finish={saved => {
      device.setSaved(saved); setPending(undefined);
    }} />}
    {key && saveFailed && <Modal transparent onRequestClose={() => setSaveFailed(false)}>
      <View style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#0008" }}>
        <View style={s.card}>
          <Text style={s.heading}>Your journal is unlocked</Text>
          <Text style={s.body}>This device wasn’t remembered. You can use your journal now. Keep your recovery key for next time.</Text>
          <Button label="Continue" onPress={() => setSaveFailed(false)} />
        </View>
      </View>
    </Modal>}
    {state.recommendSetup && !expected ? (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.screen}>
        <PrivacySettings onboarding />
      </ScrollView>
    ) : <JournalScreenBoundary unlocked={!!key} lock={lock}>{content}</JournalScreenBoundary>}
  </PilotServices></JournalContext.Provider></Control.Provider></JournalPilotContext.Provider>;
}

function UnlockFields({ children, onClose }: React.PropsWithChildren<{ onClose: () => void }>) {
  // Discard partial credentials when leaving either unlock surface.
  useEffect(() => onClose, [onClose]);
  return <>{children}</>;
}

type PrivacySection = "lock" | "device" | "signIn" | "recovery" | "encryption";

export function PrivacySettings({ children, onboarding = false }: React.PropsWithChildren<{ onboarding?: boolean }>) {
  const key = useContext(JournalContext);
  const control = useContext(Control);
  const state = useQuery(api.journal.status, {});
  const device = useDevice(key?.profile);
  const [pending, setPending] = useState<PendingPasskey>();
  const checkStudies = useMutation(api.journal.checkStudies);
  const client = useConvex();
  const [section, setSection] = useState<PrivacySection>();
  const closeRecovery = React.useCallback(() => setSection(undefined), []);
  const [disabling, setDisabling] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const disableAttempt = React.useRef(0);
  useEffect(() => () => { disableAttempt.current++; }, [key, state?.primaryPassword, state?.privateSignIn]);
  const enable = useMutation(api.journal.enable);
  const skipSetup = useMutation(api.journal.skipSetup);
  const [keyOnly, setKeyOnly] = useState(false);
  const linked = !!(state?.primaryPassword || state?.privateSignIn);
  const [candidate, setCandidate] = useState("");
  const [confirmation, confirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setSection(undefined);
    setDisabling(false);
    setCurrentPassword("");
    confirm("");
  }, [key, state?.primaryPassword, state?.privateSignIn]);
  if (!state) return onboarding ? <Text style={s.body}>Loading journal settings…</Text> : null;
  const linkedWebLogin = web && process.env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT === "enabled";
  function toggleSection(next: PrivacySection) {
    setSection(current => current === next ? undefined : next);
    setDisabling(false);
    setCurrentPassword("");
    confirm("");
    setMessage("");
  }
  function row(id: PrivacySection, title: string, content: React.ReactNode, summary?: string) {
    const expanded = section === id;
    return <View key={id} style={s.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={summary ? title + ", " + summary : title}
        accessibilityState={{ expanded }} disabled={busy} onPress={() => toggleSection(id)}
        style={({ pressed }) => [s.rowHeader, pressed && { opacity: 0.6 }]}>
        <Text style={s.rowTitle}>{title}</Text>
        {!!summary && <Text style={s.rowSummary}>{summary}</Text>}
        <View accessible={false} style={[s.chevron, expanded && s.chevronOpen]} />
      </Pressable>
      {expanded && <View style={s.rowContent}>{content}</View>}
    </View>;
  }
  const canShowKey = linked && linkedWebLogin;
  const offerPassword = linkedWebLogin && state.privateSignIn === false && !state.verifier;
  const usePassword = offerPassword && !keyOnly;
  const recoveryControl = canShowKey && row("recovery", "Show recovery key",
    <React.Suspense fallback={<Text style={s.body}>Loading recovery options…</Text>}>
      <RecoveryKeyControl key={state.profile + state.verifier} profile={state.profile} verifier={state.verifier}
        onClose={closeRecovery} />
    </React.Suspense>);
  const encryptionHelp = <>
    <Text style={s.body}>{!key && "Unlock your journal first. "}Make sure writing sync is on. Select “Turn off journal encryption”, enter {linked ? "your current account password and " : ""}your journal recovery key, then confirm.{linked && " Your password stays the same."}</Text>
    {canShowKey && <Text style={s.body}>Need your key? Select “Show recovery key” above.</Text>}
    <Text style={s.body}>Turning off encryption makes synced writing readable to people with database access.</Text>
  </>;
  const helpTitle = "How to turn off journal encryption";
  if (state.verifier && !key) return <View style={s.card}>
    <Text style={s.heading}>Journal encryption is on</Text>
    <Text style={s.body}>Unlock your journal to manage encryption settings.</Text>
    {children}
    <View>
      {recoveryControl}
      {row("encryption", helpTitle, encryptionHelp)}
    </View>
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
      if (usePassword) {
        setMessage("Checking your password and linking your journal…");
        const { linkJournalPassword } = await import("./PrivateLogin");
        await linkJournalPassword(client, { profile: state.profile, code: candidate }, currentPassword, true);
      } else {
        await enable({ profile: state.profile, verifier: verifier(candidate, state.profile) });
      }
      control.unlock(candidate);
      setCandidate(""); confirm(""); setMessage("");
    } catch { setMessage(usePassword ? "Setup couldn’t be confirmed. Check your account password and connection. Keep your recovery key." : "Could not confirm setup. Keep your recovery key and reconnect before trying again."); }
    finally { setCurrentPassword(""); setBusy(false); }
  }
  async function disableEncryption() {
    if (!key || !state?.ready || busy || !disabling || normalizeKey(confirmation) !== key.code ||
        (linked && !currentPassword)) return;
    const attempt = ++disableAttempt.current;
    setBusy(true);
    setCurrentPassword("");
    confirm("");
    try {
      if (linked) {
        setMessage("Checking your account password…");
        try {
          const { confirmJournalPassword } = await import("./PrivateLogin");
          const recovered = await confirmJournalPassword(client, state.profile, currentPassword);
          if (recovered.profile !== key.profile || recovered.code !== key.code) throw Error("Journal changed");
        } catch {
          setMessage("Couldn’t verify your account password. Check it and try again.");
          return;
        }
      }
      if (attempt !== disableAttempt.current) return;
      setMessage("Checking and decrypting your writing on this device…");
      const snapshot = await client.query(api.journal.previewDisable, { verifier: state.verifier });
      if (attempt !== disableAttempt.current) return;
      const writing = restoreWriting(key, state.verifier, snapshot);
      if (linked) {
        await client.action(api.privateAuth.disableJournal, { currentPassword, writing });
      } else {
        await client.mutation(api.journal.disable, writing);
      }
      control.lock();
      setDisabling(false);
      confirm("");
      setMessage("Journal encryption is off. Keep your old key for any encrypted backups.");
      try { if (web) forgetPasswordUnlock(key.profile); await forgetDevice(key.profile); }
      catch { setMessage("Encryption is off. This device may still have a saved key."); }
    } catch {
      setMessage("Could not confirm the change. Check your connection, writing sync and encryption status before retrying. Large journals may exceed the size limit.");
    } finally { setBusy(false); }
  }
  async function repair() {
    if (!web || !key || !state || busy || verifier(key.code, key.profile) !== state.verifier) return;
    setBusy(true);
    setMessage("");
    try {
      await repairDevice(key.profile, key.code);
      setMessage("Passkey unlock repaired in this browser. Lock your journal to test it.");
    } catch (error) { setMessage(deviceErrorMessage(error)); }
    finally { setBusy(false); }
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
    } catch (error) { setMessage(deviceErrorMessage(error)); }
    finally { setBusy(false); }
  }
  return <View style={s.card}>
    <View style={s.header}>
      <View style={s.status}>
        <Text accessibilityRole="header" style={s.heading}>{onboarding ? "Protect your journal" : "Journal privacy"}</Text>
        <EncryptionBadge mode="account" />
      </View>
      {key && <Button label="Lock now" onPress={control.lock} disabled={busy} />}
    </View>
    {key && pending && <PasskeyConfirmation journal={key} pending={pending} finish={saved => {
      device.setSaved(saved); setPending(undefined);
      setMessage(saved ? "Device unlock enabled. Keep your recovery key." : "This device wasn’t remembered.");
    }} />}
    {!key && <>
      <Text style={s.body}>{onboarding ? "We recommend encrypting your private writing before you start. You can also set this up later in Account → Privacy & data." : "Journal encryption is off. You can encrypt your private writing before it syncs."}</Text>
      <Text style={s.body}>This setting applies to study answers, drafts, review notes, private encouragements, bookmark notes and memory verse notes. Passage references, dates, account details and shared copies remain visible to the service. Edit shared copies separately.</Text>
    </>}
    {key ? <View>
      {row("lock", "Auto-lock", <>
        <Text style={s.body}>Restarting or signing out locks your journal. Save unfinished work before leaving.</Text>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: control.idle }} style={s.button}
          onPress={() => control.toggleIdle().catch(() => setMessage("Couldn’t save the lock preference."))}>
          <Text style={s.label}>Lock after 15 minutes · {control.idle ? "On" : "Off"}</Text>
        </Pressable>
        {!control.idle && <Text style={s.body}>Anyone using this open session can read your writing until you lock it or sign out.</Text>}
      </>, control.idle ? "15 minutes" : "Off")}
      {web && device.available && !device.saved && !pending && !section && <ContextTip feature="passkey" />}
      {row("device", "Quick unlock on this device", <>
        {device.saved ? <Text style={s.body}>Quick unlock is on. Each device still locks separately.</Text>
          : device.available ? <>
            <Text style={s.body}>Set this up once in each browser you trust. Your device may offer Face ID, Touch ID or a passcode. Keep your recovery key.</Text>
            {web && <Text style={s.body}>Your password manager may sync the passkey. The protected copy of your journal key stays in this browser.</Text>}
            <Button label={web ? "Set up passkey unlock" : "Set up device unlock"} disabled={busy} onPress={() => remember(true)} />
          </> : <Text style={s.body}>Quick unlock is unavailable here. Use your usual journal unlock method.</Text>}
        {device.saved && web && <>
          <Text style={s.body}>If verification succeeds but your journal stays locked, refresh this browser’s saved key with the same passkey.</Text>
          <Button label="Repair passkey unlock" disabled={busy} onPress={repair} />
        </>}
        {(device.saved || !web) && <Pressable accessibilityRole="button" style={s.linkButton} disabled={busy} onPress={() => remember(false)}>
          <Text style={s.link}>{web ? "Remove passkey unlock" : "Forget this device"}</Text>
        </Pressable>}
      </>, device.saved ? "On" : device.available ? "Off" : "Unavailable")}
      {!linked && web && (state.privateSignIn !== undefined && linkedWebLogin
        ? row("signIn", "Account password", <React.Suspense fallback={<Text>Loading private sign-in…</Text>}><PrivateLogin journal={key} /></React.Suspense>)
        : globalThis.crypto?.subtle && row("signIn", "Unlock with sign-in", <SignInSettings journal={key} />))}
      {recoveryControl}
      {row("encryption", helpTitle, <>
        {!disabling && encryptionHelp}
        {linked && !linkedWebLogin ? <Text style={s.body}>Open the web app with private sign-in enabled to turn off encryption.</Text> : disabling ? <>
          <Text style={s.body}>Save drafts and close other sessions first. This will send your existing writing to the service in readable form. Future synced writing and backups may also be readable by people with database access. Turning encryption back on won’t erase older copies.</Text>
          {linked && <>
            <Text style={s.body}>The service will verify your account password. Your password stays the same. Your journal recovery key stays on this device.</Text>
            <PasswordField label="Current account password" value={currentPassword} set={setCurrentPassword} />
          </>}
          <Text style={s.body}>Writing sync must be on. Enter your journal recovery key to confirm.</Text>
          <KeyInput value={confirmation} set={confirm} />
          {normalizeKey(confirmation).length >= key.code.length && normalizeKey(confirmation) !== key.code &&
            <Text accessibilityRole="alert" style={s.notice}>That recovery key doesn’t match this journal.</Text>}
          <Button label="Decrypt writing and turn off encryption" disabled={busy || (linked && !currentPassword) || normalizeKey(confirmation) !== key.code} onPress={disableEncryption} />
          <Button label="Cancel" disabled={busy} onPress={() => { setDisabling(false); setCurrentPassword(""); confirm(""); setMessage(""); }} />
        </> : <Button label="Turn off journal encryption" onPress={() => { confirm(""); setDisabling(true); setMessage(""); }} />}
      </>)}
    </View> : candidate ? <>
      <Text style={s.body}>Save this key in a password manager, separately from this device. Anyone with the key and the encrypted data can read your writing. Never send it to support.</Text>
      <Text selectable style={s.code}>{candidate.match(/.{8}/g)?.join("-")}</Text>
      <Text style={s.body}>Enter the saved key to confirm. Turning encryption off requires this key and is limited to smaller journals. Keep it for new devices and whenever device unlock is unavailable. Losing it can permanently lock you out of this account’s content, even after a password reset.</Text>
      <KeyInput value={confirmation} set={confirm} />
      {offerPassword && <>
        {usePassword && <>
          <Text style={s.body}>Enter your current account password to unlock your journal automatically when you sign in on the web. Your password stays the same.</Text>
          <PasswordField label="Current account password" value={currentPassword} set={setCurrentPassword} />
        </>}
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setKeyOnly(!keyOnly); setCurrentPassword(""); }}>
          <Text style={s.link}>{usePassword ? "Use recovery key only" : "Also unlock with my account password"}</Text>
        </Pressable>
      </>}
      <Button disabled={busy || (usePassword && !currentPassword) || normalizeKey(confirmation) !== candidate} label="Encrypt existing and future writing" onPress={activate} />
      <Button disabled={busy} label="Cancel" onPress={() => { setCandidate(""); setCurrentPassword(""); setKeyOnly(false); confirm(""); setMessage(""); }} />
    </> : <>
      <Text style={s.body}>{onboarding ? "You’ll need to save a recovery key. Without it, a password reset could leave you unable to open your writing." : "Save open drafts and close other sessions first. Setup encrypts eligible saved entries on this device before syncing them back to the cloud. Older backups and previously shared copies may remain readable."}</Text>
      <Button disabled={busy} label="Set up journal encryption" onPress={() => {
        try { setCandidate(newKey()); } catch { setMessage("Secure key generation unavailable. Use a supported app or HTTPS."); }
      }} />
    </>}
    {onboarding && !candidate && !state.verifier && <Pressable accessibilityRole="button" disabled={busy} style={s.linkButton} onPress={async () => {
      setBusy(true);
      try { await skipSetup({ profile: state.profile }); }
      catch { setMessage("Couldn’t save this choice. Check your connection and try again."); }
      finally { setBusy(false); }
    }}><Text style={s.link}>Skip for now</Text></Pressable>}
    {!!message && <Text accessibilityLiveRegion="polite" style={s.body}>{message}</Text>}
  </View>;
}
const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 },
  status: { alignItems: "flex-start", flexShrink: 1 },
  row: { borderTopWidth: 1, borderTopColor: "#d6e0e8" },
  rowHeader: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingRight: 6 },
  rowTitle: { flex: 1, fontSize: 15, fontWeight: "600", color: "#182941" },
  rowSummary: { color: "#52657a", fontSize: 14, flexShrink: 1 },
  chevron: { width: 9, height: 9, borderColor: "#52657a", borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: "45deg" }] },
  chevronOpen: { transform: [{ rotate: "225deg" }] },
  rowContent: { gap: 12, paddingBottom: 16 },
  screen: { flexGrow: 1, justifyContent: "center", backgroundColor: "#eef3f7", paddingHorizontal: 16, paddingVertical: 24 },
  unlockCard: { maxWidth: 420, backgroundColor: "white", padding: 22, paddingBottom: 10 },
  unlockInput: { borderColor: "#a6b6c6", padding: 12 },
  linkButton: { minHeight: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 8 },
  link: { color: "#244a70", fontSize: 15, fontWeight: "600", textAlign: "center" },
  alternative: { minHeight: 46, borderWidth: 1, borderColor: "#ccd8e2", borderRadius: 24, justifyContent: "center" },
  hint: { color: "#52657a", fontSize: 13, textAlign: "center" },
  notice: { color: "#903727", fontSize: 14, lineHeight: 20 },
  footer: { borderTopWidth: 1, borderColor: "#e1e7ed", flexDirection: "row", justifyContent: "space-around", flexWrap: "wrap", paddingTop: 4 },
  footerText: { color: "#50647a", fontSize: 14 },
  card: { width: "100%", maxWidth: 640, alignSelf: "center", backgroundColor: "#f3f7fa", padding: 16, gap: 12, borderRadius: 16, marginVertical: 10 },
  heading: { fontSize: 19, fontWeight: "700", color: "#182941" },
  body: { fontSize: 14, lineHeight: 21, color: "#29425c" },
  code: { color: "#162940", fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", fontSize: 16, lineHeight: 24 },
  input: { fontSize: 16, minHeight: 46, borderWidth: 1, borderColor: "#72859c", color: "#162940", backgroundColor: "white", padding: 10, borderRadius: 10 },
  button: { backgroundColor: "#244a70", padding: 13, borderRadius: 24, alignItems: "center" },
  label: { color: "white", textAlign: "center", fontWeight: "600" }
});
