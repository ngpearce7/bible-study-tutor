import Ionicons from "@expo/vector-icons/Ionicons";
import { useConnectionNotice } from "@/data/useConnectionNotice";
import { lazy, Suspense, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { CommunityReference } from "@/data/communityScripture";
import { useQuery } from "@/data/profileClient";
import type { useNotificationPreference } from "@/data/useNotificationPreference";
import { PreferenceSwitch } from "./CommunityPreferences";
import { theme } from "./theme";

const Inbox = lazy(() => import("./CommunityNotifications").then(m => ({ default: m.CommunityNotifications })));

type Props = {
  dark: boolean;
  profileId: Id<"profiles"> | null;
  unread: boolean;
  badges: ReturnType<typeof useNotificationPreference>;
  previews: ReturnType<typeof useNotificationPreference>;
  help: () => void;
  locked: boolean;
  communityEnabled: boolean;
  readerPending: boolean;
  storageWarning: boolean;
  profileFailed: boolean;
  checkingProfile: boolean;
  savingDraft: boolean;
  draftFailed: boolean;
  draftConflict?: boolean;
  retryDraft: () => void;
  retryProfile: () => void;
  retryStorage: () => void;
  review: () => void;
  unlock: () => void;
  community: (destination: "friends" | "preferences" | CommunityReference) => void;
};

export function NotificationCentre(props: Props) {
  const { dark, locked, communityEnabled, readerPending, storageWarning, profileFailed, community } = props;
  const profileId = communityEnabled && !locked ? props.profileId : null;
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [settings, setSettings] = useState(false);
  const showInbox = props.previews.visible || revealed;
  const connection = useConnectionNotice();
  const data = useQuery(api.community.notifications, profileId && showInbox && (open || (props.badges.visible && props.unread)) ? { profileId } : "skip");
  const unread = profileId ? (props.previews.visible ? data?.recent.filter(item => !item.read).length : undefined) : 0;
  const count = props.badges.visible ? (unread ?? (props.unread ? 1 : 0)) : 0;
  const draftFailed = !locked && props.draftFailed;
  const attention = connection.warning || profileFailed || readerPending || storageWarning || draftFailed;
  const checking = props.checkingProfile || (communityEnabled && !locked && !profileId);
  const pending = connection.saving || (!locked && props.savingDraft);
  const connectionTitle = connection.offline ? "You’re offline" : "Reconnecting";
  const status = connection.warning ? connectionTitle
    : profileFailed ? "Saving is temporarily unavailable"
    : connection.disconnected || checking ? "Checking connection…"
    : pending ? "Waiting for changes to save…"
    : attention ? "Needs attention"
    : connection.restored ? "Connection restored on this device." : "";
  const caughtUp = !status && (!communityEnabled ||
    (profileId && showInbox && data && !data.recent.some(item => !item.read)));
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const bronze = dark ? theme.dark.bronze : theme.light.bronzeText;
  const title = [styles.title, { color: palette.ink }];
  const body = [styles.body, { color: palette.muted }];
  const close = () => {
    setOpen(false);
    setRevealed(false);
    setSettings(false);
  };
  function leave(action: () => void) { close(); action(); }
  function action(label: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Text style={{ color: accent, fontSize: 15, fontWeight: "700" }}>{label}</Text>
    </Pressable>;
  }
  const card = [styles.card, { backgroundColor: dark ? theme.dark.raised : theme.light.soft }];
  return <>
    <Pressable accessibilityRole="button" aria-expanded={open}
      accessibilityLabel={["Notification Centre", attention && "Needs attention", count && (unread === undefined ? "Unread Community alerts" : count + (count === 1 ? " unread Community alert" : " unread Community alerts"))].filter(Boolean).join(", ")}
      onPress={() => setOpen(true)} style={styles.icon}>
      <Ionicons name={count || attention ? "notifications" : "notifications-outline"} size={21} color={accent} />
      {!!count && <View style={[styles.badge, { backgroundColor: bronze }]}>
        <Text style={{ color: palette.surface, fontSize: 11, fontWeight: "700" }}>{unread === undefined ? "•" : count > 99 ? "99+" : count}</Text>
      </View>}
      {attention && <View style={[styles.badge, { left: 0, right: "auto", width: 17, backgroundColor: bronze }]}>
        <Text style={{ color: palette.surface, fontSize: 12, fontWeight: "800" }}>!</Text>
      </View>}
    </Pressable>
    {open && <Modal transparent visible accessibilityLabel="Notification Centre" animationType="fade" onRequestClose={close}>
      <View style={styles.scrim}>
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.row, { borderBottomColor: palette.line }]}>
            <Text accessibilityRole="header" style={[title, { flex: 1, fontSize: 20 }]}>Notification Centre</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Notification Centre help" onPress={() => leave(props.help)} style={styles.icon}>
              <Ionicons name="help-circle-outline" size={23} color={accent} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Close Notification Centre" onPress={close} style={styles.icon}>
              <Ionicons name="close" size={23} color={accent} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14 }}>
            <View accessibilityLiveRegion="polite" aria-live="polite" style={{ gap: 6, marginBottom: status || caughtUp ? 14 : 0 }}>
              {!!(status || caughtUp) && <>
                <Text accessibilityRole="header" style={[title, attention && { color: bronze }]}>
                  {attention ? "Needs attention" : caughtUp ? "You’re all caught up" : status}
                </Text>
                {caughtUp && <Text style={body}>No new notifications or sync issues to review.</Text>}
              </>}
              {(connection.warning || profileFailed) && <View style={card}>
                <Text style={title}>{status}</Text>
                <Text style={body}>{connection.warning
                  ? "Keep this app open. We’ll reconnect automatically. Changes may still be waiting to save."
                  : "Check your connection and retry before saving changes."}</Text>
                {profileFailed && action("Retry connection", props.retryProfile)}
              </View>}
            </View>
            <View style={styles.content}>
              {readerPending && <View style={card}>
                <Text style={title}>Reader changes on this device</Text>
                <Text style={body}>A saved copy needs review. Your private notes stay protected.</Text>
                {action(locked ? "Unlock to review" : "Review changes", () => leave(props.review))}
              </View>}
              {draftFailed && <View style={card}>
                <Text style={title}>Study draft waiting to sync</Text>
                <Text style={body}>{props.draftConflict ? "Two copies need review before syncing can continue." : "Keep this screen open until the draft saves."}</Text>
                {props.draftConflict ? action("Review drafts", () => leave(props.retryDraft)) : action("Retry draft sync", props.retryDraft)}
              </View>}
              {storageWarning && <View style={card}>
                <Text style={title}>Check local drafts</Text>
                <Text style={body}>Some drafts couldn’t be opened or protected. Keep this device’s data and check cloud saves before editing.</Text>
                {action(locked ? "Unlock to check drafts" : "Retry opening drafts", locked ? () => leave(props.unlock) : props.retryStorage)}
              </View>}
              {profileId && !showInbox ? <View style={card}>
                <Text accessibilityRole="header" style={title}>Community</Text>
                {action("Show alerts this time", () => setRevealed(true))}
              </View> : profileId ? <Suspense fallback={<Text style={body}>Loading Community…</Text>}>
                <Inbox profileId={profileId} data={data} dark={dark} close={close}
                  grouped
                  connections={() => leave(() => community("friends"))}
                  openScripture={ref => leave(() => community(ref))} />
              </Suspense> : communityEnabled && locked ? <View style={card}>
                <Text accessibilityRole="header" style={title}>Community</Text>
                {action("Unlock Community alerts", () => leave(props.unlock))}
              </View> : null}
              {profileId && <View>
                <Pressable accessibilityRole="button" aria-expanded={settings}
                  accessibilityLabel="Notification settings" accessibilityState={{ expanded: settings }} onPress={() => setSettings(!settings)} style={styles.settingRow}>
                  <Text style={[styles.title, { color: accent, flex: 1 }]}>Notification settings</Text>
                  <Ionicons name={settings ? "chevron-up" : "chevron-down"} size={18} color={accent} />
                </Pressable>
                {settings && <>
                  {action("Community preferences", () => leave(() => community("preferences")))}
                  <Text style={body}>Choose which Community alerts you receive across devices.</Text>
                  <Text accessibilityRole="header" style={[title, { marginTop: 14 }]}>Display &amp; privacy</Text>
                  <PreferenceSwitch label="Community badges" dark={dark}
                    on={props.badges.visible} disabled={props.badges.disabled} toggle={props.badges.toggle} />
                  <Text style={body}>Show unread activity on the bell and navigation tabs on this device. Sync warnings stay visible.</Text>
                  <PreferenceSwitch label="Show alert previews" dark={dark}
                    on={props.previews.visible} disabled={props.previews.disabled}
                    toggle={() => { setRevealed(false); void props.previews.toggle(); }} />
                  <Text style={body}>Turn off to hide Community alerts until you choose to show them. The bell uses a dot instead of a count when badges are on.</Text>
                  {!!(props.badges.error || props.previews.error) && <Text accessibilityRole="alert" style={body}>{props.badges.error || props.previews.error}</Text>}
                </>}
              </View>}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>}
  </>;
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 0, right: 0, minWidth: 17, height: 17, paddingHorizontal: 3, pointerEvents: "none", alignItems: "center", justifyContent: "center", borderRadius: 10 },
  scrim: { flex: 1, backgroundColor: "rgba(10,22,39,0.42)", justifyContent: "center", alignItems: "center", padding: 12 },
  sheet: { width: "100%", maxWidth: 540, maxHeight: "90%", borderRadius: 18, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 8, paddingVertical: 8, borderBottomWidth: 1 },
  content: { gap: 14 },
  title: { fontWeight: "700", fontSize: 17 },
  body: { fontSize: 14, lineHeight: 21 },
  settingRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  action: { minHeight: 44, justifyContent: "center" },
  card: { padding: 14, borderRadius: 14, gap: 6 }
});
