import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexConnectionState } from "convex/react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { CommunityReference } from "@/data/communityScripture";
import { useQuery } from "@/data/profileClient";
import { theme } from "./theme";

const Inbox = lazy(() => import("./CommunityNotifications").then(m => ({ default: m.CommunityNotifications })));

type Props = {
  dark: boolean;
  profileId: Id<"profiles"> | null;
  unread: boolean;
  locked: boolean;
  communityEnabled: boolean;
  readerPending: boolean;
  storageWarning: boolean;
  profileFailed: boolean;
  draftFailed: boolean;
  retryDraft: () => void;
  retryProfile: () => void;
  retryStorage: () => void;
  review: () => void;
  unlock: () => void;
  community: (destination: "friends" | "preferences" | CommunityReference) => void;
};

// Convex retries transport failures itself. Don't replay mutations or briefly
// flash an alarm when a phone wakes up or changes networks.
function useConnectionNotice() {
  const { isWebSocketConnected, hasEverConnected, connectionRetries } = useConvexConnectionState();
  const disconnected = !isWebSocketConnected && (hasEverConnected || connectionRetries > 0);
  const [delayed, setDelayed] = useState(false);
  useEffect(() => {
    if (!disconnected) { setDelayed(false); return; }
    const timer = setTimeout(() => setDelayed(true), 12000);
    return () => clearTimeout(timer);
  }, [disconnected]);
  return disconnected && delayed;
}

export function NotificationCentre(props: Props) {
  const { dark, locked, communityEnabled, readerPending, storageWarning, profileFailed, community } = props;
  const profileId = communityEnabled && !locked ? props.profileId : null;
  const [open, setOpen] = useState(false);
  const [hadConnectionIssue, setHadConnectionIssue] = useState(false);
  const offline = useConnectionNotice();
  useEffect(() => {
    if (offline) setHadConnectionIssue(true);
  }, [offline]);
  const data = useQuery(api.community.notifications, profileId && (open || props.unread) ? { profileId } : "skip");
  const unread = profileId ? data?.recent.filter(item => !item.read).length : 0;
  const count = unread ?? (props.unread ? 1 : 0);
  const draftFailed = !locked && props.draftFailed;
  const attention = offline || profileFailed || readerPending || storageWarning || draftFailed;
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const bronze = dark ? theme.dark.bronze : theme.light.bronzeText;
  const title = [styles.title, { color: palette.ink }];
  const body = [styles.body, { color: palette.muted }];
  const close = () => setOpen(false);
  function leave(action: () => void) { close(); action(); }
  function action(label: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Text style={{ color: accent, fontSize: 15, fontWeight: "700" }}>{label}</Text>
    </Pressable>;
  }
  const card = [styles.card, { backgroundColor: dark ? theme.dark.raised : theme.light.soft }];
  return <>
    <Pressable accessibilityRole="button" aria-expanded={open}
      accessibilityLabel={["Notification Centre", attention && "Needs attention", count && (unread === undefined ? "Unread Community alerts" : count + " unread Community alerts")].filter(Boolean).join(", ")}
      onPress={() => setOpen(true)} style={styles.icon}>
      <Ionicons name={count || attention ? "notifications" : "notifications-outline"} size={21} color={accent} />
      {!!count && <View style={[styles.badge, { backgroundColor: bronze }]}>
        <Text style={{ color: palette.surface, fontSize: 11, fontWeight: "700" }}>{unread === undefined ? "•" : count > 99 ? "99+" : count}</Text>
      </View>}
      {attention && <View style={[styles.badge, { left: 0, right: undefined, backgroundColor: bronze }]}>
        <Text style={{ color: palette.surface, fontSize: 12, fontWeight: "800" }}>!</Text>
      </View>}
    </Pressable>
    {open && <Modal transparent visible animationType="fade" onRequestClose={close}>
      <View style={styles.scrim}>
        <View accessibilityLabel="Notification Centre" accessibilityViewIsModal style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.row, { borderBottomColor: palette.line }]}>
            <Text accessibilityRole="header" style={[title, { flex: 1, fontSize: 20 }]}>Notification Centre</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close Notification Centre" onPress={close} style={styles.icon}>
              <Ionicons name="close" size={23} color={accent} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            {attention && <>
              <Text accessibilityRole="header" style={[title, { color: bronze }]}>Needs attention</Text>
              {(offline || profileFailed) && <View style={card}>
                <Text style={title}>{offline ? "Connection interrupted" : "Saving is temporarily unavailable"}</Text>
                <Text style={body}>{offline ? "Reconnecting automatically. Keep this app open until your changes sync." : "Check your connection and retry before saving changes."}</Text>
                {profileFailed && action("Retry connection", props.retryProfile)}
              </View>}
              {readerPending && <View style={card}>
                <Text style={title}>Reader changes on this device</Text>
                <Text style={body}>A saved copy needs review. Your private notes stay protected.</Text>
                {action(locked ? "Unlock to review" : "Review changes", () => leave(props.review))}
              </View>}
              {draftFailed && <View style={card}>
                <Text style={title}>Study draft waiting to sync</Text>
                <Text style={body}>Keep this screen open until the draft saves.</Text>
                {action("Retry draft sync", props.retryDraft)}
              </View>}
              {storageWarning && <View style={card}>
                <Text style={title}>Check local drafts</Text>
                <Text style={body}>Some drafts couldn’t be opened or protected. Keep this device’s data and check cloud saves before editing.</Text>
                {action(locked ? "Unlock to check drafts" : "Retry opening drafts", locked ? () => leave(props.unlock) : props.retryStorage)}
              </View>}
            </>}
            {profileId ? <Suspense fallback={<Text style={body}>Loading Community…</Text>}>
              <Inbox profileId={profileId} data={data} dark={dark} close={close}
                preferences={() => leave(() => community("preferences"))}
                connections={() => leave(() => community("friends"))}
                openScripture={ref => leave(() => community(ref))} />
            </Suspense> : communityEnabled && locked ? <View style={card}>
              <Text accessibilityRole="header" style={title}>Community</Text>
              {action("Unlock Community alerts", () => leave(props.unlock))}
            </View> : null}
            <View style={{ gap: 5 }}>
              <Text accessibilityRole="header" style={title}>Activity</Text>
              <Text accessibilityLiveRegion="polite" style={body}>{hadConnectionIssue && !offline && !profileFailed
                ? "Connection restored on this device." : attention ? "Issues clear automatically when resolved." : "No sync issues reported on this device."}</Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>}
  </>;
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 0, right: 0, minWidth: 17, height: 17, paddingHorizontal: 3, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  scrim: { flex: 1, backgroundColor: "rgba(10,22,39,0.42)", justifyContent: "center", alignItems: "center", padding: 12 },
  sheet: { width: "100%", maxWidth: 540, maxHeight: "90%", borderRadius: 18, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 8, paddingVertical: 8, borderBottomWidth: 1 },
  content: { padding: 14, gap: 14 },
  title: { fontWeight: "700", fontSize: 17 },
  body: { fontSize: 14, lineHeight: 21 },
  action: { minHeight: 44, justifyContent: "center" },
  card: { padding: 14, borderRadius: 14, gap: 6 }
});
