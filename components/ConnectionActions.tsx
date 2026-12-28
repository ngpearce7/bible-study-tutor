import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type Dispatch, type SetStateAction } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "./theme";
import { AppButton } from "./ui";

const actions = {
  friend: "Add a friend",
  share: "Share my code",
  create: "Create a circle",
  join: "Join a circle",
  ready: "Your circle is ready"
};
type Action = keyof typeof actions;
type Toggle = Dispatch<SetStateAction<boolean>>;
type Props = {
  communityDarkMode: boolean;
  myFriendCode: string;
  acceptedCommunityFriends: unknown[];
  communityCircles?: { _id: string; inviteCode: string }[];
  friendToolsOpen: boolean;
  circleManagerOpen: boolean;
  setFriendToolsOpen: Toggle;
  setCircleManagerOpen: Toggle;
  toggleRememberedPanel: (set: Toggle, key: string) => void;
  revealCircle: () => void;
  onSelect: (list: "friends" | "circles") => void;
  inviteFriend: (email: string) => Promise<boolean | undefined>;
  inviteFriendWithCode: (code: string) => Promise<boolean | undefined>;
  createCircle: (name: string) => Promise<string | undefined>;
  joinCircle: (code: string) => Promise<string | undefined>;
  friendStatus: string;
  circleStatus: string;
};

export function ConnectionActions(props: Props) {
  const dark = props.communityDarkMode;
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const [action, setAction] = useState<Action>();
  const [value, setValue] = useState("");
  const [email, setEmail] = useState(false);
  const [invalidEmail, setInvalidEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [created, setCreated] = useState("");
  const [feedback, setFeedback] = useState("");
  const friend = action === "friend";
  const create = action === "create";
  const ready = action === "ready";
  const code = ready ? props.communityCircles?.find(c => c._id === created)?.inviteCode : props.myFriendCode;
  const label = friend ? (email ? "Friend’s account email" : "Friend’s code") : create ? "Circle name" : "Circle invite code";
  const muted = [s.body, { color: palette.muted }];
  const heading = [s.heading, { color: palette.ink }];

  function open(next?: Action) {
    setValue("");
    setEmail(false);
    setInvalidEmail(false);
    setAttempted(false);
    setFeedback("");
    setAction(next);
  }

  async function submit() {
    if (busy || !value.trim()) return;
    if (email && !/^[^\s@]+@[^\s@]+$/.test(value.trim())) {
      setInvalidEmail(true);
      return;
    }
    setBusy(true);
    setAttempted(true);
    try {
      if (friend) {
        const sent = await (email ? props.inviteFriend : props.inviteFriendWithCode)(value.trim());
        if (sent) {
          props.onSelect("friends");
          open();
        }
      } else {
        const id = await (create ? props.createCircle : props.joinCircle)(value.trim());
        if (id) {
          props.onSelect("circles");
          if (create) setCreated(id);
          else props.revealCircle();
          open(create ? "ready" : undefined);
        }
      }
    } finally {
      setBusy(false);
    }
  }

  const canShare = Platform.OS !== "web" || (typeof navigator !== "undefined" && !!navigator.share);
  const invitation = ready
    ? `Join my private circle on Bible Study Tutor. Sign in at https://biblestudytutor.org and open Community → Connections → Join a circle. Enter this invite code: ${code}`
    : `I’d love to connect on Bible Study Tutor. Sign in at https://biblestudytutor.org and open Community → Connections → Add a friend. Enter my friend code: ${code}`;

  async function share(message: string, copy: boolean) {
    setFeedback("");
    try {
      if (Platform.OS !== "web") {
        await Share.share({ message });
      } else if (!copy && navigator.share) {
        await navigator.share({ text: message });
      } else {
        await navigator.clipboard.writeText(message);
        setFeedback(message === code ? "Code copied." : "Invitation copied. Paste it into a private message.");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setFeedback("Select the code above and copy it manually.");
    }
  }

  function card(group: boolean) {
    const count = group ? props.communityCircles?.length ?? 0 : props.acceptedCommunityFriends.length;
    const expanded = group ? props.circleManagerOpen : props.friendToolsOpen;
    const primary = group ? "create" : "friend";
    const secondary = group ? "join" : "share";
    return (
      <View style={[s.card, { backgroundColor: dark ? theme.dark.raised : theme.light.soft }]}>
        <View style={s.row}>
          <Ionicons name={group ? "people-outline" : "person-outline"} size={22} color={dark ? accent : theme.light.bronzeText} />
          <Text accessibilityRole="header" style={heading}>{group ? "Private circles" : "Friends"} ({count})</Text>
        </View>
        <Text style={muted}>{group ? "Study and pray together in an invite-only group." : "Connect one-to-one to share encouragements and prayer requests."}</Text>
        <View style={s.row}>
          <AppButton style={s.action} label={actions[primary]} onPress={() => open(primary)} />
          <AppButton style={s.action} label={actions[secondary]} variant="secondary" onPress={() => open(secondary)} />
        </View>
        <Pressable accessibilityRole="button" aria-expanded={expanded} style={s.row}
          onPress={() => group ? props.toggleRememberedPanel(props.setCircleManagerOpen, "communityCircleToolsOpen")
            : props.toggleRememberedPanel(props.setFriendToolsOpen, "communityFriendToolsOpen")}>
          <Text style={[s.link, { color: accent }]}>{group ? "Who can join?" : "How do requests work?"}</Text>
          <Ionicons name={expanded ? "chevron-up" : "chevron-down"} color={accent} size={15} />
        </Pressable>
        {expanded && <Text style={muted}>{group
          ? "Anyone signed in with the invite code can join. Share it privately. The owner can replace it in circle Settings."
          : "Enter their code or account email, or share your code so they can send you a request. Check Pending friend requests below to accept or decline."}</Text>}
      </View>
    );
  }

  return <>
    <View style={s.row}>{card(false)}{card(true)}</View>
    <View style={s.row}>
      <Ionicons name="lock-closed-outline" color={palette.muted} size={16} />
      <Text style={[muted, { flex: 1 }]}>Your journal stays private. Only the entries you choose to share are copied to Community.</Text>
    </View>
    {action && <Modal transparent animationType="fade" onRequestClose={() => !busy && open()}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={s.overlay}>
        <View style={[s.dialog, { backgroundColor: palette.surface }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
            <Text accessibilityRole="header" style={heading}>{actions[action]}</Text>
            {action === "share" || ready ? <>
              <Text style={muted}>{ready ? "Share this code privately. Anyone with this code can join your circle after signing in." : "Send this code privately to someone you know. You can accept or decline their request."}</Text>
              {code ? <>
                <Text selectable style={[s.code, { backgroundColor: palette.selected, color: palette.ink }]}>{code}</Text>
                <AppButton label={canShare ? "Share invitation" : "Copy invitation"} onPress={() => share(invitation, false)} />
                <View style={s.row}>
                  <AppButton style={s.action} variant="secondary" label={Platform.OS === "web" ? "Copy code" : "Share code only"} onPress={() => share(code, true)} />
                  {Platform.OS === "web" && canShare && <AppButton style={s.action} variant="secondary" label="Copy invitation" onPress={() => share(invitation, true)} />}
                </View>
                {!!feedback && <Text accessibilityLiveRegion="polite" style={muted}>{feedback}</Text>}
              </> : <Text style={muted}>{ready ? "If the code doesn’t appear, open Settings in your circle." : "Waiting for your code. If it doesn’t appear, reopen Community."}</Text>}
            </> : <>
              <Text style={muted}>{friend ? (email
                ? "Use the email they signed up with. The request appears in the app if they have an account."
                : "Ask your friend to open Community → Connections → Share my code. You’ll connect once they accept.")
                : create ? "Choose a name members will recognise. You’ll get an invite code to share next."
                : "Ask a member for the code in their circle’s Settings. Other members will see your name when you participate."}</Text>
              {friend && <View style={s.row}>
                {["Friend code", "Email"].map((method, index) => {
                  const active = email === !!index;
                  return <Pressable key={method} accessibilityRole="button" accessibilityState={{ selected: active }} disabled={busy}
                    style={[s.action, s.method, { backgroundColor: active ? palette.selected : palette.surface, borderColor: active ? accent : palette.line }]}
                    onPress={() => { if (!active) { setEmail(!email); setInvalidEmail(false); setValue(""); setAttempted(false); } }}>
                    <Text style={[s.link, { color: accent }]}>{method}</Text>
                  </Pressable>;
                })}
              </View>}
              <Text style={[s.link, { color: palette.ink }]}>{label}</Text>
              <TextInput key={label} accessibilityLabel={label} value={value} editable={!busy} autoCorrect={false}
                keyboardType={email ? "email-address" : "default"} autoCapitalize={email ? "none" : create ? "words" : "characters"}
                maxLength={create ? 80 : undefined} placeholder={create ? "e.g. Thursday Bible study" : undefined} placeholderTextColor={palette.muted}
                style={[s.input, { color: palette.ink, borderColor: palette.muted }]}
                onChangeText={text => { setAttempted(false); setInvalidEmail(false); setValue(email || create ? text : text.toUpperCase()); }} onSubmitEditing={submit} />
              {invalidEmail && <Text accessibilityRole="alert" style={muted}>Enter a complete email address.</Text>}
              {attempted && <Text accessibilityLiveRegion="polite" style={muted}>{friend ? props.friendStatus : props.circleStatus}</Text>}
              <AppButton disabled={busy || !value.trim()} label={friend ? "Send friend request" : create ? "Create circle" : "Join circle"} onPress={submit} />
            </>}
            <AppButton variant="secondary" disabled={busy} label={ready ? "Open circle" : action === "share" ? "Done" : "Cancel"} onPress={() => { open(); if (ready) props.revealCircle(); }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>}
  </>;
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 },
  card: { alignSelf: "stretch", flexBasis: 330, flexGrow: 1, flexShrink: 1, borderRadius: 16, padding: 16, gap: 10 },
  heading: { fontSize: 18, fontWeight: "700", flexShrink: 1 },
  body: { fontSize: 14, lineHeight: 21 },
  action: { flexBasis: 140, flexGrow: 1, flexShrink: 1 },
  link: { fontSize: 14, fontWeight: "700", lineHeight: 30 },
  method: { borderWidth: 1, borderRadius: 22, alignItems: "center", padding: 5 },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", padding: 16 },
  dialog: { width: "100%", maxWidth: 440, maxHeight: "95%", borderRadius: 18, overflow: "hidden" },
  content: { padding: 20, gap: 12 },
  input: { borderRadius: 10, borderWidth: 1, fontSize: 16, padding: 12 },
  code: { fontSize: 20, fontWeight: "700", letterSpacing: 1, textAlign: "center", padding: 12, borderRadius: 10 }
});
