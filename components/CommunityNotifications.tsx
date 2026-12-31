import { PreferenceSwitch, type CommunityDevice } from "./CommunityPreferences";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { CommunityReference } from "@/data/communityScripture";
import { useMutation } from "@/data/profileClient";
import { CommunityPrayers } from "./CommunityPrayers";
import { CommunityReplies } from "./CommunityReplies";
import { theme } from "./theme";

type Inbox = FunctionReturnType<typeof api.community.notifications>;
type Notice = Inbox["recent"][number];
type Change = FunctionArgs<typeof api.community.manageNotifications>["action"];
const labels: Record<Notice["kind"], string> = {
  invite: "New friend invitation", accepted: "Friend invitation accepted",
  post: "A post was shared with you", reply: "New reply in a conversation",
  reaction: "Someone reacted to your post", prayer: "New prayer request",
  update: "A prayer request was updated", answered: "A prayer was marked answered",
  reopened: "A prayer request was reopened"
};
const groups = [
  ["friends", "Friend invitations and acceptances"],
  ["posts", "Shared posts"],
  ["replies", "Replies"],
  ["reactions", "Reactions"],
  ["prayers", "Prayer requests and updates"]
] as const;

type NotificationProps = {
  device: CommunityDevice; profileId: Id<"profiles">; data?: Inbox; dark: boolean;
  openScripture: (ref: CommunityReference) => void; connections: () => void;
};

export function ConnectionActivity({ connection, muted, ...props }: NotificationProps & {
  connection: { circleId: Id<"communityCircles"> } | { friendProfileId: Id<"profiles"> };
  muted: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const { dark, data } = props;
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  if (muted) return <View style={s.row}>
    <Ionicons name="notifications-off-outline" color={palette.muted} size={15} />
    <Text style={[s.muted, { color: palette.muted }]}>Alerts muted</Text>
  </View>;
  if (!data) return null;
  const recent = data.recent.filter(item => "circleId" in connection
    ? !!item.circleId && item.circleId === connection.circleId
    : !!item.friendProfileId && item.friendProfileId === connection.friendProfileId);
  if (expanded && recent.length) return <CommunityNotifications {...props} data={{ ...data, recent }}
    scoped close={() => setExpanded(false)} />;
  const unread = recent.filter(item => !item.read);
  if (!unread.length) return null;
  const counts = new Map<string, number>();
  for (const { kind } of unread) {
    const label = kind === "post" ? "post" : kind === "prayer" ? "prayer request"
      : kind === "reply" ? "reply" : kind === "reaction" ? "reaction" : "prayer update";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const summary = Array.from(counts, ([label, count]) =>
    count + " " + (count === 1 ? label : label === "reply" ? "replies" : label + "s")).join(" · ");
  return <Pressable accessibilityRole="button" onPress={() => setExpanded(true)}
    style={[s.row, s.activity, { backgroundColor: dark ? theme.dark.raised : palette.surface, borderColor: palette.line }]}>
    <Ionicons name="notifications-outline" size={16} color={accent} />
    <Text style={[s.link, s.grow, { color: accent }]}>Unread · {summary}</Text>
    <Ionicons name="chevron-forward" size={16} color={accent} />
  </Pressable>;
}

export function CommunityNotifications({ device, profileId, data, dark, openScripture, connections, close, scoped, grouped, settingsOnly }: Omit<NotificationProps, "device"> & {
  device?: CommunityDevice; grouped?: boolean; settingsOnly?: boolean;
  close: () => void; scoped?: boolean;
}) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const link = [s.link, { color: accent }];
  const muted = [s.muted, { color: palette.muted }];
  const manage = useMutation(api.community.manageNotifications);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [settings, setSettings] = useState(!!settingsOnly);
  const [clear, setClear] = useState<number>();
  const [focus, setFocus] = useState<Notice>();
  const [earlier, setEarlier] = useState(false);
  const [earlierLimit, setEarlierLimit] = useState(5);
  const [limit, setLimit] = useState(5);
  const recent = data?.recent ?? [];
  const through = recent[0]?.id ?? 0;
  const allOff = data?.muted.length === groups.length;
  async function change(action: Change) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await manage({ profileId, action });
      setClear(undefined);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  function open(item: Notice) {
    if (!item.read) void change({ kind: "read", id: item.id });
    if (item.kind === "invite" || item.kind === "accepted") connections();
    else setFocus(item);
  }
  function action(label: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" disabled={busy} style={s.action} onPress={onPress}>
      <Text style={link}>{label}</Text>
    </Pressable>;
  }
  const current = grouped ? recent.filter(item => !item.read) : recent;
  const past = grouped ? recent.filter(item => item.read) : [];
  function renderNotice(item: Notice) {
    const date = new Date(item.createdAt).toLocaleString();
    return <Pressable key={item.id} accessibilityRole="button" disabled={busy} onPress={() => open(item)}
      accessibilityLabel={(item.read ? "Read" : "Unread") + ", " + labels[item.kind] + ", " + date}
      style={[s.item, s.row, { borderColor: palette.line }]}>
      <Ionicons name={item.read ? "ellipse-outline" : "ellipse"} size={10} color={item.read ? palette.muted : accent} />
      <View style={s.grow}>
        <Text style={[s.link, { fontWeight: item.read ? "400" : "700", color: palette.ink }]}>{labels[item.kind]}</Text>
        <Text style={muted}>{date}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={accent} />
    </Pressable>;
  }
  if (grouped && data && !recent.length && !focus && !error && !allOff) return null;
  return <View style={[s.panel, { borderColor: palette.line, backgroundColor: palette.surface }]}>
    <View style={s.row}>
      <Text accessibilityRole="header" style={[s.title, s.grow, { color: palette.ink }]}>
        {settings ? "Community preferences" : focus ? labels[focus.kind] : scoped ? "Recent alerts" : grouped && current.length ? "New" : "Community"}
      </Text>
      {!grouped && <Pressable accessibilityRole="button" accessibilityLabel={settingsOnly ? "Close Community preferences" : "Close notifications"} style={s.icon} onPress={close}>
        <Ionicons name="close" size={22} color={accent} />
      </Pressable>}
    </View>
    {!grouped && !scoped && !focus && !settings && <Pressable accessibilityRole="button" accessibilityLabel="Community preferences"
      style={[s.row, s.action]} onPress={() => { setSettings(true); setClear(undefined); }}>
      <Ionicons name="options-outline" size={20} color={accent} />
      <Text style={[link, { flexShrink: 1 }]}>Community preferences</Text>
    </Pressable>}
    {error && <Text accessibilityRole="alert" style={muted}>Couldn’t save that change. Check your connection and try again.</Text>}
    {!settingsOnly && (settings || focus) && action("Back to notifications", () => { setFocus(undefined); setSettings(false); })}
    {!data ? <Text style={muted}>Loading notifications…</Text> : settings && device ? <>
      <PreferenceSwitch label="Start encouragements privately" dark={dark} on={!!data.privateFirst}
        disabled={busy} toggle={() => change({ kind: "privateFirst", enabled: !data.privateFirst })} />
      <Text style={muted}>When on, new encouragements start with Save privately on all devices. You can still choose to share each one.</Text>
      <PreferenceSwitch label="Daily prayer reminder" dark={dark} on={!!device.reminder} disabled={!device.ready}
        toggle={() => void device.markPrayer(!device.reminder)} />
      <Text style={muted}>A prompt in Community on this device. No push notifications.</Text>
      <PreferenceSwitch label="Remember my layout" dark={dark} on={device.remember} disabled={!device.ready}
        toggle={() => void device.toggleLayout()} />
      <Text style={muted}>Reopen your last tab, filters and expanded prayer and sharing panels on this device. No drafts or recipients are stored here.</Text>
      <Text accessibilityRole="header" style={[s.title, { color: palette.ink }]}>Notification settings</Text>
      <Text style={muted}>These alerts appear only in the app. Turning a category off clears its alerts on all your devices. Posts, prayers and connections stay in place.</Text>
      {groups.map(([group, title]) => {
        const on = !data.muted.includes(group);
        return <PreferenceSwitch key={group} label={title} dark={dark} on={on} disabled={busy}
          toggle={() => change({ kind: "mute", group, muted: on })} />;
      })}
      <Text style={muted}>To mute one friend, select their name in Connections. For a circle, open its Settings. Changing categories keeps individual mutes in place.</Text>
      {action(allOff ? "Turn all categories on" : "Turn all categories off", () => change({ kind: "mute", muted: !allOff }))}
    </> : focus ? <>
      {focus.postId && <CommunityReplies focused profileId={profileId} postId={focus.postId}
        dark={dark} hasReplies openScripture={openScripture} />}
      {focus.requestId && <CommunityPrayers focusId={focus.requestId} profileId={profileId} dark={dark}
        openScripture={openScripture} connections={connections} friends={[]} circles={[]} />}
    </> : <>
      {!recent.length && <Text style={muted}>{allOff ? "Community alerts are off. Open Notification settings and choose Community preferences to turn them on." : "No notifications yet. New Community activity will appear here."}</Text>}
      {!scoped && recent.some(n => !n.read) && action("Mark all as read", () => change({ kind: "readAll", through }))}
      {current.slice(0, limit).map(renderNotice)}
      {limit < current.length && action("Show more", () => setLimit(limit + 5))}
      {!!past.length && <>
        <Pressable accessibilityRole="button" accessibilityLabel={"Earlier, " + past.length + " read"}
          accessibilityState={{ expanded: earlier }} aria-expanded={earlier}
          style={[s.row, { minHeight: 44 }]} onPress={() => setEarlier(!earlier)}>
          <Text style={[link, s.grow]}>Earlier ({past.length})</Text>
          <Ionicons name={earlier ? "chevron-up" : "chevron-down"} size={18} color={accent} />
        </Pressable>
        {earlier && past.slice(0, earlierLimit).map(renderNotice)}
        {earlier && earlierLimit < past.length && action("Show more earlier alerts", () => setEarlierLimit(earlierLimit + 5))}
      </>}
      {!scoped && !!recent.length && (clear === undefined ? action("Clear Community notifications", () => setClear(through)) : <>
        <Text style={muted}>Clear these alerts from all your devices? Your Community posts and prayers will stay in place.</Text>
        <View style={[s.row, { flexWrap: "wrap" }]}>{action("Confirm clear", () => change({ kind: "clear", through: clear }))}{action("Cancel", () => setClear(undefined))}</View>
      </>)}
    </>}
  </View>;
}

const s = StyleSheet.create({
  activity: { minHeight: 44, padding: 10, borderRadius: 12, borderWidth: 1 },
  panel: { padding: 12, borderRadius: 16, borderWidth: 1, gap: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  grow: { flex: 1, minWidth: 0, gap: 3 },
  icon: { minHeight: 44, width: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontWeight: "700" },
  link: { fontSize: 14, fontWeight: "700", lineHeight: 20 },
  muted: { fontSize: 13, lineHeight: 19 },
  item: { borderTopWidth: 1, paddingVertical: 10, minHeight: 48 },
  action: { alignSelf: "flex-start", maxWidth: "100%", minHeight: 44, justifyContent: "center" }
});
