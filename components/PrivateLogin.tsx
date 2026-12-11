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
        await db.action(api.privateAuth.install, { currentPassword: old, ...record });
        setMessage("Private sign-in is ready. Keep your recovery key. Use the new password only on the private sign-in screen.");
      } else {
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
        const key = await result;
        onUnlocked?.(key);
      }
    } catch {
      setMessage(journal ? "Couldn’t set up private sign-in. Keep your recovery key and check the original account password."
        : "Private sign-in didn’t complete. Check your details or use the original account recovery process.");
    } finally { setBusy(false); change(""); confirm(""); changeOld(""); }
  }
  const field = (label: string, value: string, set: (v: string) => void, secure = true) =>
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor="#53677e" editable={!busy}
      secureTextEntry={secure} autoCapitalize="none" autoCorrect={false} autoComplete="off" value={value} onChangeText={set}
      style={{ color: "#162940", backgroundColor: "white", borderRadius: 10, borderWidth: 1, borderColor: "#72859c", padding: 12 }} />;
  return <View style={{ gap: 12, padding: 16, backgroundColor: "#eef3f7", borderRadius: 14 }}>
    <Text style={{ fontWeight: "700", fontSize: 18, color: "#162940" }}>Private sign-in · Admin preview</Text>
    {journal ? <>
      <Text style={{ color: "#243e55" }}>Confirm your original account password once. Choose a fresh password just for private sign-in. It will open your account and journal on a new browser. The original account login stays available for recovery. Resetting it disables this preview login until you set it up again.</Text>
      {field("Original account password", old, changeOld)}
    </> : field("Email address", email, setEmail, false)}
    {field(journal ? "New private sign-in password" : "Private sign-in password", password, change)}
    {journal && field("Repeat new password", repeat, confirm)}
    <AppButton label={busy ? "Please wait…" : journal ? "Set up private sign-in" : "Sign in and unlock"} disabled={busy} onPress={submit} />
    {!!message && <Text accessibilityLiveRegion="polite" style={{ color: "#243e55" }}>{message}</Text>}
  </View>;
}
