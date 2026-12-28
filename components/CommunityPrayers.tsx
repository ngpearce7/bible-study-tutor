import Ionicons from "@expo/vector-icons/Ionicons";
import { usePaginatedQuery } from "convex/react";
import { useContext, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { CommunityReference } from "@/data/communityScripture";
import storage from "@/data/deviceStorage";
import { PilotServicesContext } from "@/data/journalContext";
import { useMutation } from "@/data/profileClient";
import { linkedScripture } from "./CommunityScripture";
import { theme } from "./theme";
import { AppButton } from "./ui";

const views = ["Requests", "My list", "Answered"] as const;
type FriendId = Id<"communityFriends">;
type RequestId = Id<"prayerRequests">;
type Props = {
  unread?: number;
  focusId?: Id<"prayerRequests">;
  profileId: Id<"profiles">;
  friends: { _id: FriendId; name: string; email?: string }[];
  circles: { _id: Id<"communityCircles">; name: string; memberCount: number }[];
  dark: boolean;
  openScripture: (reference: CommunityReference) => void;
  connections: () => void;
};

export function CommunityPrayers({ unread = 0, profileId, focusId, friends, circles, dark, openScripture, connections }: Props) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const title = [s.title, { color: palette.ink }];
  const muted = [s.muted, { color: palette.muted }];
  const border = { borderColor: palette.line, backgroundColor: palette.surface };
  const [open, setOpen] = useState(!!focusId);
  const [view, setView] = useState<typeof views[number]>("Requests");
  const [draft, setDraft] = useState<{ id: RequestId; action: "answer" | "update" | "delete" } | "new" | null>(null);
  const [note, setNote] = useState("");
  const [friendIds, setFriends] = useState<FriendId[]>([]);
  const [circleId, setCircle] = useState<Id<"communityCircles">>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reminder, setReminder] = useState<string | null>(null);
  const key = "bst-prayer-reminder-" + profileId;
  const today = new Date().toDateString();
  useEffect(() => {
    let active = true;
    storage.getItem(key).then(value => { if (active) setReminder(value); }).catch(() => {});
    return () => { active = false; };
  }, [key]);
  async function remember(value: string | null) {
    try {
      if (value) await storage.setItem(key, value);
      else await storage.removeItem(key);
      setReminder(value);
    } catch { setMessage("This device couldn’t save your reminder preference."); }
  }
  const due = !!reminder && reminder !== today;
  const { results, status, loadMore } = usePaginatedQuery(api.community.prayerPage,
    open ? { profileId, view, focusId } : "skip", { initialNumItems: 6 });
  const consent = useContext(PilotServicesContext)?.writing.request;
  const share = useMutation(api.community.sharePrayer, consent);
  const change = useMutation(api.community.changePrayer, consent);
  const remove = useMutation(api.community.changePrayer);
  const pray = useMutation(api.community.setPraying);
  const available = circles.filter(c => c.memberCount > 1);
  const circle = available.find(c => c._id === circleId);
  const friendLabel = (friend: Props["friends"][number]) =>
    friend.email && friends.some(f => f._id !== friend._id && f.name === friend.name)
      ? friend.name + " (" + friend.email + ")" : friend.name;
  const recipients = friends.filter(f => friendIds.includes(f._id));
  const ready = circleId ? !!circle : !!friendIds.length && recipients.length === friendIds.length;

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
    return <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected, disabled: busy }}
      disabled={busy} onPress={onPress} style={[s.button, selected && { backgroundColor: palette.selected }]}>
      <Text style={[s.link, { color: accent }]}>{label}</Text>
    </Pressable>;
  }
  const input = (placeholder: string) => <TextInput multiline maxLength={1200} editable={!busy}
    value={note} onChangeText={setNote} accessibilityLabel={placeholder} placeholder={placeholder}
    placeholderTextColor={palette.muted} style={[s.input, border, { color: palette.ink }]} />;
  const verseText = (value: string) => <Text style={[s.body, { color: palette.ink }]}>{linkedScripture(value, accent, openScripture)}</Text>;
  return <View style={[s.panel, { backgroundColor: dark ? theme.dark.raised : theme.light.soft }]}>
    {!focusId && <Pressable accessibilityRole="button" aria-expanded={open} style={s.header} onPress={() => {
      if (!open && due && !draft) { setView("My list"); void remember(today); }
      setOpen(!open);
    }}>
      <Ionicons name="heart-outline" color={accent} size={21} />
      <View style={{ flex: 1 }}>
        <Text style={title}>Prayer requests</Text>
        {!open && <Text style={muted}>{due ? "Take a moment to pray through your list today." : "My prayer list and answered prayers"}</Text>}
      </View>
      {!open && unread > 0 && <Text style={{ color: accent, fontWeight: "700" }}>{unread} unread</Text>}
      <Ionicons name={open ? "chevron-up" : "chevron-down"} color={accent} size={18} />
    </Pressable>}
    {open && <>
      {!focusId && !draft && <View style={s.row}>{views.map(item => button(item, () => { reset(); setView(item); }, item === view))}</View>}
      {!focusId && view === "Requests" && !draft && <AppButton label="New prayer request" variant="secondary" onPress={() => { reset(); setDraft("new"); }} />}
      {draft === "new" && <View style={[s.card, border]}>
        <Text style={title}>Who would you like to pray with you?</Text>
        {!friends.length && !available.length ? <>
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
            share({ profileId, note, audience: circleId ? { circleId } : { friendIds } }), "Request shared and added to My list.")} />
        </>}
        {button("Cancel", reset)}
      </View>}
      {view === "My list" && !draft && <>
        <Text style={muted}>Your list is private. Choosing “I’m praying” adds a request and increases the count the author sees.</Text>
        {button(reminder ? "Turn off daily reminder" : "Remind me when I open Community each day", () => void remember(reminder ? null : today), !!reminder)}
        {!!reminder && <Text style={muted}>On this device only. No push notifications.</Text>}
      </>}
      {!!message && <Text accessibilityLiveRegion="polite" style={muted}>{message}</Text>}
      {!draft && !results.length && <Text style={muted}>{status === "LoadingFirstPage" ? "Loading prayers…" :
        focusId ? "This prayer is no longer available." : view === "My list" ? "Choose I’m praying on a request to keep it here." : view === "Answered" ? "Answered prayers will appear here." :
        "No active requests here yet."}</Text>}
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
          {!mine && !saved && !answeredAt && <Text style={muted}>“I’m praying” adds this to My list. The author sees a count.</Text>}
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
            {!answeredAt && button(saved ? "Remove from my list" : mine ? "Add to my list" : "I’m praying", () =>
              save(() => pray({ ...args, saved: !saved }), saved ? "Removed from My list." : "Added to My list."))}
            {mine && !answeredAt && item.updates.length < 30 && button("Add update", () => { reset(); setDraft({ id: requestId, action: "update" }); })}
            {mine && !answeredAt && button("Mark answered", () => { reset(); setDraft({ id: requestId, action: "answer" }); })}
            {mine && !!answeredAt && button("Reopen", () => save(() => change({ ...args, action: "reopen" }), "Returned to Requests."))}
            {mine && button("Delete", () => { reset(); setDraft({ id: requestId, action: "delete" }); })}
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
  row: { flexDirection: "row", flexWrap: "wrap", gap: 3 },
  card: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  muted: { fontSize: 13, lineHeight: 19 },
  body: { fontSize: 15, lineHeight: 23 },
  input: { borderRadius: 10, borderWidth: 1, padding: 10, minHeight: 95, fontSize: 15, textAlignVertical: "top" },
  button: { paddingHorizontal: 9, minHeight: 42, borderRadius: 14, justifyContent: "center", maxWidth: "100%" },
  link: { fontSize: 13, fontWeight: "700" },
});
