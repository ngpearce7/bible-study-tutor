import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import type { useAuthActions } from "@convex-dev/auth/react";
import { useConvex } from "convex/react";
import { api } from "../convex/_generated/api";
import { prepareEnrollment, privateLogin } from "../data/privateLogin";
import { handoff } from "../data/privateLoginHandoff";
import { verifier } from "../data/journalCrypto";
import type { JournalKey } from "../data/journalFields";
import { AppButton } from "./ui";

export async function signInWithJournal(db: ReturnType<typeof useConvex>, signIn: ReturnType<typeof useAuthActions>["signIn"],
  account: string, password: string, lockedProfile?: string) {
  let envelope!: ReturnType<typeof handoff>;
  const result = privateLogin(password, {
    async start(request) {
      const response = await db.action(api.privateAuth.start, { email: account, request });
      if (lockedProfile && response.profile !== lockedProfile) throw Error("Account mismatch");
      envelope = lockedProfile ? () => db.query(api.privateAccess.envelope, {}) : handoff(response.profile, result);
      return response;
    },
    async finish(challenge, proof) {
      const auth = await signIn("password", { flow: "private-login", email: account, challenge, proof });
      if (!auth.signingIn) throw Error("Sign-in failed");
      return envelope();
    }
  });
  return result;
}

// Link the current credential without replacing it. A fresh password check
// and the profile binding protect against a concurrent password reset.
export async function linkJournalPassword(db: ReturnType<typeof useConvex>, journal: JournalKey, password: string, enable = false) {
  const { record } = await prepareEnrollment(journal.profile, password,
    request => db.action(api.privateAuth.register, { request }),
    { code: journal.code, verifier: verifier(journal.code, journal.profile) });
  await db.action(api.privateAuth.install, { ...record, currentPassword: password, enable });
}

export default function PrivateLogin({ journal }: { journal: JournalKey }) {
  const db = useConvex();
  const [password, change] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit() {
    if (busy || !password) return;
    setBusy(true);
    setMessage("");
    try {
      await linkJournalPassword(db, journal, password);
      setMessage("Sign-in unlock enabled.");
    } catch {
      setMessage("Couldn’t link your password. Check your current account password and try again.");
    } finally { setBusy(false); change(""); }
  }
  return <View style={{ gap: 12, padding: 16, backgroundColor: "#eef3f7", borderRadius: 14 }}>
    <Text style={{ color: "#243e55" }}>Use your existing account password to unlock your journal when signing in on the web. Keep your recovery key for password resets.</Text>
    <TextInput accessibilityLabel="Current account password" placeholder="Current account password" placeholderTextColor="#53677e" editable={!busy}
      secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" value={password} onChangeText={change}
      style={{ color: "#162940", backgroundColor: "white", borderRadius: 10, borderWidth: 1, borderColor: "#72859c", padding: 12 }} />
    <AppButton label={busy ? "Please wait…" : "Enable sign-in unlock"} disabled={busy || !password} onPress={submit} />
    {!!message && <Text accessibilityLiveRegion="polite" style={{ color: "#243e55" }}>{message}</Text>}
  </View>;
}

// Check the password on this device before releasing any readable writing.
export async function confirmJournalPassword(db: ReturnType<typeof useConvex>, profile: import("../convex/_generated/dataModel").Id<"profiles">, entered: string) {
  const { authPasswordAccountId: email } = await db.query(api.accountability.accountIdentity, { profileId: profile });
  if (!email) throw Error("Account unavailable");
  // Decrypt the owner's sealed key with a fresh password exchange. Never
  // display the key from the already-unlocked journal context.
  return privateLogin(entered, {
    async start(request) {
      const response = await db.action(api.privateAuth.start, { email, request });
      if (response.profile !== profile) throw Error("Account changed");
      return response;
    },
    finish: () => db.query(api.privateAccess.envelope, {})
  });
}

export function RecoveryKeyControl({ profile, verifier: expected, onClose }: {
  profile: import("../convex/_generated/dataModel").Id<"profiles">; verifier: string; onClose?: () => void;
}) {
  const db = useConvex();
  const [open, setOpen] = useState(!!onClose);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = React.useRef(0);

  const hide = React.useCallback(() => {
    attempt.current++;
    setOpen(false);
    onClose?.();
    setPassword("");
    setCode("");
    setBusy(false);
    setError("");
  }, [onClose]);

  React.useEffect(() => {
    const visibility = () => { if (document.hidden) hide(); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", hide);
    return () => {
      attempt.current++;
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", hide);
    };
  }, [hide]);
  React.useEffect(() => {
    if (!code) return;
    const timer = setTimeout(hide, 60000);
    return () => clearTimeout(timer);
  }, [code, hide]);

  async function reveal() {
    if (!password || busy) return;
    const id = ++attempt.current;
    setBusy(true);
    setError("");
    const entered = password;
    setPassword("");
    try {
      const recovered = await confirmJournalPassword(db, profile, entered);
      if (recovered.profile !== profile || verifier(recovered.code, profile) !== expected) throw Error("Journal changed");
      if (attempt.current === id && !document.hidden) setCode(recovered.code);
    } catch {
      if (attempt.current === id) setError("Couldn’t confirm your password. Check your password and connection, then try again.");
    } finally {
      if (attempt.current === id) setBusy(false);
    }
  }

  if (!open) return <AppButton label="Show recovery key" variant="secondary" onPress={() => setOpen(true)} />;
  return <View style={{ gap: 10 }}>
    {code ? <>
      <Text>Save this journal recovery key in your password manager. It will hide in one minute.</Text>
      <Text selectable style={{ fontFamily: "monospace" }}>{code.match(/.{1,8}/g)?.join("-")}</Text>
    </> : <>
      <Text>Confirm your current account password to show your journal recovery key.</Text>
      <TextInput accessibilityLabel="Confirm account password" placeholder="Account password" secureTextEntry
        autoComplete="current-password" autoCapitalize="none" autoCorrect={false} editable={!busy}
        value={password} onChangeText={setPassword} onSubmitEditing={reveal}
        style={{ color: "#162940", backgroundColor: "white", borderRadius: 10, borderWidth: 1, borderColor: "#72859c", padding: 12 }} />
      <AppButton label={busy ? "Confirming…" : "Confirm and show key"} disabled={!password || busy} onPress={reveal} />
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
    </>}
    <AppButton label={code ? "Hide recovery key" : "Cancel"} variant="secondary" onPress={hide} />
  </View>;
}
