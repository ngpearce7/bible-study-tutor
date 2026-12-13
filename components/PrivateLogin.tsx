import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useAuthActions } from "@convex-dev/auth/react";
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

export default function PrivateLogin({ journal, lockedProfile, onUnlocked }: {
  journal?: JournalKey; lockedProfile?: string; onUnlocked?: (key: JournalKey) => void;
}) {
  const db = useConvex();
  const { signIn } = useAuthActions();
  const [email, setEmail] = useState("");
  const [old, changeOld] = useState("");
  const [password, change] = useState("");
  const [repeat, confirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit() {
    if (busy) return;
    const account = email.trim().toLowerCase();
    if (journal && (password.length < 12 || password !== repeat || password === old || !old)) {
      setMessage("Choose a different password of at least 12 characters and confirm it."); return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (journal) {
        const { record } = await prepareEnrollment(journal.profile, password,
          request => db.action(api.privateAuth.register, { request }),
          { code: journal.code, verifier: verifier(journal.code, journal.profile) });
        let confirmation: { challenge: string; proof: string } | undefined;
        const recovered = await privateLogin(password, {
          start: request => db.action(api.privateAuth.prepareReplacement, { currentPassword: old, request, ...record }),
          async finish(challenge, proof) {
            confirmation = { challenge, proof };
            return record;
          }
        });
        if (!confirmation || recovered.profile !== journal.profile || recovered.code !== journal.code) throw Error("Key mismatch");
        await db.action(api.privateAuth.replacePassword, confirmation);
        setMessage("Your account password has been replaced.");
      } else {
        const key = await signInWithJournal(db, signIn, account, password, lockedProfile);
        onUnlocked?.(key);
      }
    } catch {
      setMessage(journal ? "Couldn’t confirm the change. Check your account status and current password before trying again."
        : "Private sign-in didn’t complete. Check your details or use the original account recovery process.");
    } finally { setBusy(false); change(""); confirm(""); changeOld(""); }
  }
  const field = (label: string, value: string, set: (v: string) => void, secure = true) =>
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor="#53677e" editable={!busy}
      secureTextEntry={secure} autoCapitalize="none" autoCorrect={false} autoComplete="off" value={value} onChangeText={set}
      style={{ color: "#162940", backgroundColor: "white", borderRadius: 10, borderWidth: 1, borderColor: "#72859c", padding: 12 }} />;
  return <View style={{ gap: 12, padding: 16, backgroundColor: "#eef3f7", borderRadius: 14 }}>
    <Text style={{ fontWeight: "700", fontSize: 18, color: "#162940" }}>{journal ? "Replace your account password" : "Unlock with your password"}</Text>
    {journal ? <>
      <Text style={{ color: "#243e55" }}>Confirm your current account password and choose a new password of at least 12 characters. Once confirmed, the old password stops working. Use the new password on the preview’s regular Sign in screen to open your existing journal. Keep your journal recovery key for account recovery.</Text>
      {field("Current account password", old, changeOld)}
    </> : field("Email address", email, setEmail, false)}
    {field(journal ? "New account password" : "Account password", password, change)}
    {journal && field("Repeat new password", repeat, confirm)}
    <AppButton label={busy ? "Please wait…" : journal ? "Replace my account password" : "Sign in and unlock"} disabled={busy} onPress={submit} />
    {!!message && <Text accessibilityLiveRegion="polite" style={{ color: "#243e55" }}>{message}</Text>}
  </View>;
}

export function RecoveryKeyControl({ profile, verifier: expected }: {
  profile: import("../convex/_generated/dataModel").Id<"profiles">; verifier: string;
}) {
  const db = useConvex();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = React.useRef(0);

  const hide = React.useCallback(() => {
    attempt.current++;
    setOpen(false);
    setPassword("");
    setCode("");
    setBusy(false);
    setError("");
  }, []);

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
      const { authPasswordAccountId: email } = await db.query(api.accountability.accountIdentity, { profileId: profile });
      if (!email) throw Error("Account unavailable");
      // Decrypt the owner's sealed key with a fresh password exchange. Never
      // display the key from the already-unlocked journal context.
      const recovered = await privateLogin(entered, {
        async start(request) {
          const response = await db.action(api.privateAuth.start, { email, request });
          if (response.profile !== profile) throw Error("Account changed");
          return response;
        },
        finish: () => db.query(api.privateAccess.envelope, {})
      });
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
