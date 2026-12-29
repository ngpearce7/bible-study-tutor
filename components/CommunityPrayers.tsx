import Ionicons from "@expo/vector-icons/Ionicons";
import { usePaginatedQuery } from "convex/react";
import { useContext, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { CommunityReference } from "@/data/communityScripture";
import type { CommunityDevice } from "./CommunityPreferences";
import { PilotServicesContext } from "@/data/journalContext";
import { useMutation } from "@/data/profileClient";
import { linkedScripture } from "./CommunityScripture";
import { theme } from "./theme";
import { PreferenceSwitch } from "./CommunityPreferences";
import { AppButton } from "./ui";

const views = ["Requests", "My list", "Answered"] as const;
const labels = { Requests: "Active", "My list": "My list", Answered: "Answered" };
const explanations = {
  Requests: "Requests you’ve shared and those others have shared with you.",
  "My list": "Your own active requests and those you’ve saved to pray for. Only you can see this list.",
  Answered: "Requests marked answered by the person who shared them. You can reopen your own requests."
};
type FriendId = Id<"communityFriends">;
type RequestId = Id<"prayerRequests">;
type Props = {
  device?: CommunityDevice; expanded?: boolean; expand?: (value: boolean) => void;
  unread?: number;
  startRequest?: boolean;
  onRequestOpened?: () => void;
  focusId?: Id<"prayerRequests">;
  profileId: Id<"profiles">;
  friends: { _id: FriendId; name: string; email?: string }[];
  circles: { _id: Id<"communityCircles">; name: string; memberCount: number }[];
  dark: boolean;
  openScripture: (reference: CommunityReference) => void;
  connections: () => void;
};

export function CommunityPrayers({ device, startRequest, onRequestOpened, expanded, expand, unread = 0, profileId, focusId, friends, circles, dark, openScripture, connections }: Props) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const title = [s.title, { color: palette.ink }];
  const muted = [s.muted, { color: palette.muted }];
  const border = { borderColor: palette.line, backgroundColor: palette.surface };
  const open = !!focusId || !!expanded;
  const [view, setView] = useState<typeof views[number]>("Requests");
  const [draft, setDraft] = useState<{ id: RequestId; action: "answer" | "update" | "delete" } | "new" | null>(null);
  const [note, setNote] = useState("");
  const [friendIds, setFriends] = useState<FriendId[]>([]);
  const [circleId, setCircle] = useState<Id<"communityCircles">>();
  const [busy, setBusy] = useState(false);
  const [help, showHelp] = useState(false);
  const [message, setMessage] = useState("");
  const due = device?.due;
  const { results, status, loadMore } = usePaginatedQuery(api.community.prayerPage,
    open ? { profileId, view, focusId } : "skip", { initialNumItems: 6 });
  const consent = useContext(PilotServicesContext)?.writing.request;
  const share = useMutation(api.community.sharePrayer, consent);
  const change = useMutation(api.community.changePrayer, consent);
  const remove = useMutation(api.community.changePrayer);
  const pray = useMutation(api.community.setPraying);
  const available = circles.filter(c => c.memberCount > 1);
  const canSend = friends.length > 0 || available.length > 0;
  const circle = available.find(c => c._id === circleId);
  const friendLabel = (friend: Props["friends"][number]) =>
    friend.email && friends.some(f => f._id !== friend._id && f.name === friend.name)
      ? friend.name + " (" + friend.email + ")" : friend.name;
  const recipients = friends.filter(f => friendIds.includes(f._id));
  const ready = circleId ? !!circle : !!friendIds.length && recipients.length === friendIds.length;

  const panel = useRef<View>(null);
  useEffect(() => {
    if (!startRequest || !open) return;
    // Resume any unfinished request or update without changing its audience.
    if (!draft && !busy) {
      setView("Requests");
      showHelp(false);
      setMessage("");
      if (canSend) setDraft("new");
    }
    onRequestOpened?.();
    if (Platform.OS === "web") requestAnimationFrame(() => {
      const element = panel.current as unknown as HTMLElement | null;
      element?.scrollIntoView?.({ block: "center" });
    });
  }, [startRequest, open, draft, busy, canSend, onRequestOpened]);

  function reset() {
    setDraft(null);
    setNote("");
    setFriends([]);
    setCircle(undefined);
    setMessage("");
  }
  async function save(task: () => Promise<unknown>, success: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await task();
      reset();
      setMessage(success);
    } catch {
      setMessage("Couldn’t save. Check your connection, sharing audience and Writing sync in Account, then try again.");
    } finally { setBusy(false); }
  }
  function button(label: string, onPress: () => void, selected?: boolean, id = label) {
    return <Pressable key={id} accessibilityRole="button" aria-pressed={selected} accessibilityState={{ selected, disabled: busy }}
      disabled={busy} onPress={onPress} style={[s.button, selected && { backgroundColor: palette.selected }]}>
      <Text style={[s.link, { color: accent }]}>{label}</Text>
    </Pressable>;
  }
  const input = (placeholder: string) => <TextInput multiline maxLength={1200} editable={!busy}
    value={note} onChangeText={setNote} accessibilityLabel={placeholder} placeholder={placeholder}
    placeholderTextColor={palette.muted} style={[s.input, border, { color: palette.ink }]} />;
  const verseText = (value: string) => <Text style={[s.body, { color: palette.ink }]}>{linkedScripture(value, accent, openScripture)}</Text>;
  function chooseView(next: typeof views[number]) {
    reset();
    setView(next);
    if (next === "My list" && due) void device?.markPrayer(true);
  }
  return <View ref={panel} style={[s.panel, { backgroundColor: dark ? theme.dark.raised : theme.light.soft }]}>
    {!focusId && <Pressable accessibilityRole="button" accessibilityLabel={"Prayer requests" + (unread ? ", " + unread + " unread" : "")} aria-expanded={open} style={s.header} onPress={() => {
      if (!open && due && !draft) { setView("My list"); void device?.markPrayer(true); }
      expand?.(!open);
    }}>
      <Ionicons name="heart-outline" color={accent} size={21} />
      <View style={{ flex: 1 }}>
        <Text style={title}>Prayer requests</Text>
        {!open && <Text style={muted}>{due ? "Take a moment to pray through your list today." : "Share a request or open your prayer list"}</Text>}
      </View>
      {!open && unread > 0 && <Text style={{ color: accent, fontWeight: "700" }}>{unread} unread</Text>}
      <Ionicons name={open ? "chevron-up" : "chevron-down"} color={accent} size={18} />
    </Pressable>}
    {open && <>
      {!focusId && !draft && <>
        <View accessibilityRole="tablist" accessibilityLabel="Prayer views" style={[s.tabs, { backgroundColor: palette.surface }]}>
          {views.map(item => {
            const selected = item === view;
            return <Pressable key={item} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }}
              disabled={busy} onPress={() => chooseView(item)}
              style={[s.tab, selected && { backgroundColor: accent }]}>
              <Text style={[s.link, { textAlign: "center", color: selected ? palette.surface : palette.ink }]}>{labels[item]}</Text>
            </Pressable>;
          })}
        </View>
        <Text style={muted}>{explanations[view]}</Text>
        <Pressable accessibilityRole="button" aria-expanded={help} style={s.help} onPress={() => showHelp(!help)}>
          <Ionicons name="help-circle-outline" size={18} color={accent} />
          <Text style={[s.link, { flex: 1, color: accent }]}>How prayer lists work</Text>
          <Ionicons name={help ? "chevron-up" : "chevron-down"} size={16} color={accent} />
        </Pressable>
        {help && <View style={[s.card, border]}>
          <Text style={title}>What stays private?</Text>
          <Text style={muted}>My list is a collection of shared requests. For a prayer only you should read, write it in your Journal.</Text>
          <Text style={title}>Who knows I’m praying?</Text>
          <Text style={muted}>When you add someone’s request, they see the number of people praying. Your name isn’t shown in that count. Removing it lowers the count and leaves the request in Active.</Text>
          <Text style={title}>What happens when a prayer is answered?</Text>
          <Text style={muted}>Only the author can mark it answered. It moves out of Active and My list into Answered. Reopening it restores the previous list choices.</Text>
        </View>}
        {due && button("Open today’s prayer list", () => chooseView("My list"))}
        {view === "Requests" && (canSend
          ? <AppButton label="New prayer request" variant="secondary" onPress={() => { reset(); showHelp(false); setDraft("new"); }} />
          : <View style={[s.card, border]}>
            <Text style={title}>Who can I pray with?</Text>
            <Text style={muted}>To share a request, add a friend or invite someone to a private circle. You need at least one other member.</Text>
            <AppButton label="Open connections" variant="secondary" onPress={connections} />
          </View>)}
      </>}
      {draft === "new" && <View style={[s.card, border]}>
        <Text style={title}>Who would you like to pray with you?</Text>
        {!canSend ? <>
          <Text style={muted}>Connect with a friend or join a circle with other members first.</Text>
          {button("Open connections", connections)}
        </> : <>
          {!!friends.length && <Text style={muted}>Choose up to ten friends</Text>}
          <View style={s.row}>
            {friends.map(f => button((friendIds.includes(f._id) ? "✓ " : "") + friendLabel(f), () => {
              setCircle(undefined);
              if (friendIds.length >= 10 && !friendIds.includes(f._id)) {
                setMessage("You can choose up to ten friends.");
                return;
              }
              setMessage("");
              setFriends(friendIds.includes(f._id) ? friendIds.filter(id => id !== f._id) : [...friendIds, f._id]);
            }, friendIds.includes(f._id), f._id))}
          </View>
          {!!available.length && <Text style={muted}>{friends.length ? "Or choose" : "Choose"} one private circle</Text>}
          <View style={s.row}>{available.map(c => button(c.name + " (" + c.memberCount + ")", () => {
            setMessage(""); setFriends([]); setCircle(c._id === circleId ? undefined : c._id);
          }, c._id === circleId, c._id))}</View>
          {input("What would you like prayer for?")}
          <Text style={muted}>{ready ? "Sharing with " + (circle ? "current members of " + circle.name : recipients.map(friendLabel).join(", ")) + ". " : ""}
            Requests and updates are readable by the service and your chosen audience. Leave out private details about others.</Text>
          <AppButton label="Share request" disabled={busy || !ready || !note.trim()} onPress={() => save(() =>
            share({ profileId, note, audience: circleId ? { circleId } : { friendIds } }), "Shared. Your request is now in Active and My list.")} />
        </>}
        {button("Cancel", reset)}
      </View>}
      {!!message && <Text accessibilityLiveRegion="polite" style={muted}>{message}</Text>}
      {!draft && !results.length && (status.startsWith("Loading") || status === "CanLoadMore" || focusId
        ? <Text style={muted}>{status.startsWith("Loading") ? "Loading prayers…" : focusId ? "This prayer is no longer available." : "Check older requests below."}</Text>
        : view === "My list" ? <View style={[s.card, border]}>
          <Text style={title}>Start your prayer list</Text>
          <Text style={muted}>Open Active and choose Add to my prayer list on a request. Requests you share are added automatically.</Text>
          <AppButton variant="secondary" label="View active requests" onPress={() => chooseView("Requests")} />
        </View> : view === "Answered" ? <Text style={muted}>No answered prayers yet. On your own active request, choose Mark answered to share an answer.</Text>
          : canSend ? <Text style={muted}>No active requests yet. Choose New prayer request to share one.</Text> : null)}
      {view === "My list" && !draft && device?.ready && <View style={[s.card, border]}>
        <PreferenceSwitch label="Daily prayer reminder" on={!!device.reminder} dark={dark}
          toggle={() => void device.markPrayer(!device.reminder)} />
        <Text style={muted}>Show a reminder when you open Community each day on this device. No push notifications.</Text>
      </View>}
      {draft && draft !== "new" && !results.some(item => item.requestId === draft.id) && button("Return to prayers", reset)}
      {results.map(item => {
        const { requestId, mine, saved, answeredAt } = item;
        if (draft && (draft === "new" || draft.id !== requestId)) return null;
        const args = { profileId, requestId };
        return <View key={requestId} style={[s.card, border]}>
          <Text style={title}>{mine ? "Your request" : item.author}</Text>
          <Text style={muted}>{item.audience}</Text>
          <Text style={muted}>{new Date(item.createdAt).toLocaleDateString()}{mine ? " · " + item.praying + " praying" : ""}</Text>
          {verseText(item.note)}
          {item.updates.map((update, i) => <View key={i}>
            <Text style={muted}>Update · {new Date(update.createdAt).toLocaleDateString()}</Text>
            {verseText(update.note)}
          </View>)}
          {!!answeredAt && <Text style={title}>Answered · {new Date(answeredAt).toLocaleDateString()}</Text>}
          {!mine && !answeredAt && <Text style={muted}>{saved ? "On your prayer list. Removing it keeps the original request." : "Adding this request increases the author’s prayer count. Your name isn’t shown."}</Text>}
          {draft ? <>
            {draft.action === "delete" ? <Text style={muted}>Remove this request and all its updates for everyone?</Text> : <>
              <Text style={muted}>Everyone who still has access will see this {draft.action === "answer" ? "answer" : "update"}.</Text>
              {item.updates.length < 30 && input(draft.action === "answer" ? "How was this prayer answered? (optional)" : "Share an update")}
            </>}
            <AppButton label={draft.action === "delete" ? "Delete for everyone" : draft.action === "answer" ? "Confirm answered" : "Share update"}
              disabled={busy || (draft.action === "update" && !note.trim())} onPress={() => save(() => draft.action === "delete"
                ? remove({ ...args, action: "delete" }) : change({ ...args, action: draft.action, note }),
                draft.action === "answer" ? "Moved to Answered." : draft.action === "delete" ? "Request deleted." : "Update shared.")} />
            {button("Cancel", reset)}
          </> : <View style={s.row}>
            {!answeredAt && button(saved ? "Remove from my list" : "Add to my prayer list", () =>
              save(() => pray({ ...args, saved: !saved }), saved ? "Removed from My list. The request is still in Active." : "Added to My list."))}
            {mine && !answeredAt && item.updates.length < 30 && button("Add update", () => { reset(); setDraft({ id: requestId, action: "update" }); })}
            {mine && !answeredAt && button("Mark answered", () => { reset(); setDraft({ id: requestId, action: "answer" }); })}
            {mine && !!answeredAt && button("Reopen", () => save(() => change({ ...args, action: "reopen" }), "Returned to Active."))}
            {mine && button("Delete request", () => { reset(); setDraft({ id: requestId, action: "delete" }); })}
          </View>}
        </View>;
      })}
      {!draft && status === "CanLoadMore" && button("Show more prayers", () => loadMore(6))}
    </>}
  </View>;
}

const s = StyleSheet.create({
  panel: { padding: 12, borderRadius: 16, gap: 10 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  tabs: { flexDirection: "row", borderRadius: 22, padding: 3 },
  tab: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  help: { flexDirection: "row", gap: 6, alignItems: "center", minHeight: 44 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 3 },
  card: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  muted: { fontSize: 13, lineHeight: 19 },
  body: { fontSize: 15, lineHeight: 23 },
  input: { borderRadius: 10, borderWidth: 1, padding: 10, minHeight: 95, fontSize: 15, textAlignVertical: "top" },
  button: { paddingHorizontal: 9, minHeight: 44, borderRadius: 14, justifyContent: "center", maxWidth: "100%" },
  link: { fontSize: 13, fontWeight: "700" },
});
