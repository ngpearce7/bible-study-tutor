import Ionicons from "@expo/vector-icons/Ionicons";
import { usePaginatedQuery } from "convex/react";
import { useContext, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { CommunityReference } from "@/data/communityScripture";
import { PilotServicesContext, WritingSyncOff } from "@/data/journalContext";
import { useMutation, useQuery } from "@/data/profileClient";
import { linkedScripture } from "./CommunityScripture";
import { theme } from "./theme";
import { AppButton } from "./ui";

type Base = { profileId: Id<"profiles">; dark: boolean };
type Circle = { _id: Id<"communityCircles">; name: string };
type ReplyId = Id<"communityReplies">;

function tones(dark: boolean) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  return {
    palette, accent,
    muted: [s.muted, { color: palette.muted }],
    link: [s.link, { color: accent }],
    inset: { backgroundColor: dark ? theme.dark.raised : theme.light.soft }
  };
}

export function SharedWithMe({ open, setOpen, unread = 0, profileId, dark, circles, renderPost }: Base & {
  open: boolean; setOpen: (value: boolean) => void;
  unread?: number;
  circles: Circle[];
  renderPost: (item: object) => ReactNode;
}) {
  const [circleId, select] = useState<Circle["_id"]>();
  const circle = circles.find(c => circleId === c._id);
  const { palette, accent, muted, link, inset } = tones(dark);
  const { results, status, loadMore } = usePaginatedQuery(api.community.receivedPosts,
    open ? { profileId, circleId: circle?._id } : "skip", { initialNumItems: 5 });
  return <View style={s.stack}>
    <Pressable style={[s.row, s.panel, inset]} accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)}>
      <Ionicons name="chatbubbles-outline" size={21} color={accent} />
      <Text style={[s.grow, s.heading, { color: palette.ink }]}>Shared with me</Text>
      {!open && unread > 0 && <Text style={{ color: accent, fontWeight: "700" }}>{unread} unread</Text>}
      <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={accent} />
    </Pressable>
    {open && <>
      <Text style={muted}>{circles.length ? "Choose Direct for posts sent to you by friends, or select a circle for group posts." : "Friends can share encouragements and study insights with you here."}</Text>
      {!!circles.length && <View style={s.wrap}>
        {[{ _id: undefined, name: "Direct" }, ...circles].map(c => {
          const active = circle?._id === c._id;
          return <Pressable key={c._id ?? "friends"} accessibilityRole="button" aria-pressed={active} accessibilityState={{ selected: active }}
            onPress={() => select(c._id)} style={[s.chip, active ? { backgroundColor: palette.selected } : inset]}>
            <Text style={link}>{c.name}</Text>
          </Pressable>;
        })}
      </View>}
      {results.map(post => renderPost({
        ...post, itemType: "communityPost", received: true, canEdit: false, sharedPostId: post._id,
        authorLabel: post.authorName, mood: post.insight ? "study insight" : "encouragement",
        audience: circle ? circle.name : "Shared directly with you",
        sharedTo: [{ postId: post._id, hasReplies: post.hasReplies }]
      }))}
      {!results.length && <Text style={muted}>{status === "LoadingFirstPage" ? "Loading shared posts…" :
        status === "CanLoadMore" ? "No recent posts here. Check older posts below." :
        circle ? "Posts from other members will appear here." : "No direct posts yet."}</Text>}
      {status === "CanLoadMore" && <AppButton variant="secondary" label="Show older posts" onPress={() => loadMore(5)} />}
    </>}
  </View>;
}

export function CommunityReplies({ profileId, dark, postId, focused, destination, hasReplies, displayedNote, openScripture }: Base & {
  focused?: boolean; postId: Id<"communityPosts">; destination?: string; hasReplies: boolean; displayedNote?: string;
  openScripture: (reference: CommunityReference) => void;
}) {
  const { palette, accent, muted, link, inset } = tones(dark);
  const [open, setOpen] = useState(!!focused);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<ReplyId>();
  const [deleting, setDeleting] = useState<ReplyId>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const args = { profileId, postId };
  const context = useQuery(api.community.replyContext, open ? args : "skip");
  const { results, status, loadMore } = usePaginatedQuery(api.community.replies, open && context ? args : "skip", { initialNumItems: 5 });
  const consent = useContext(PilotServicesContext)?.writing.request;
  const save = useMutation(api.community.saveReply, consent);
  const remove = useMutation(api.community.deleteReply);
  const label = (open ? "Hide replies" : hasReplies ? "View replies" : "Reply") + (destination ? " · " + destination : "");
  function reset() {
    setEditing(undefined);
    setDeleting(undefined);
    setNote("");
    setMessage("");
  }
  async function submit(replyId?: ReplyId) {
    if (busy) return;
    setBusy(true);
    try {
      if (replyId) await remove({ ...args, replyId });
      else await save({ ...args, note: note.trim(), replyId: editing });
      reset();
    } catch (error) {
      setMessage(error instanceof WritingSyncOff ? "Reply not sent. Review Writing sync in Account → Privacy & data." :
        "Couldn’t save this change. Check your access and connection, then try again.");
    } finally { setBusy(false); }
  }
  function action(text: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" disabled={busy} onPress={onPress} style={s.action}>
      <Text style={link}>{text}</Text>
    </Pressable>;
  }
  const body = (text: string) => <Text style={[s.body, { color: palette.ink }]}>{linkedScripture(text, accent, openScripture)}</Text>;
  return <View>
    {!focused && <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={[s.row, s.action]}>
      <Ionicons name="chatbubble-ellipses-outline" size={17} color={accent} />
      <Text style={[link, s.grow]}>{label}</Text>
      <Ionicons name={open ? "chevron-up" : "chevron-down"} color={accent} size={15} />
    </Pressable>}
    {open && (context === undefined ? <Text style={muted}>Loading conversation…</Text> :
      !context ? <Text style={muted}>This conversation is no longer available.</Text> :
      <View style={[s.stack, s.panel, inset]}>
        {displayedNote !== context.note && <>
          <Text style={muted}>{focused ? context.author : "Original shared text"}</Text>
          {body(context.note)}
        </>}
        {focused && context.reactions && <Text style={muted}>
          Amen {context.reactions.amen} · Praying {context.reactions.praying}{context.reactions.encouraged ? " · Encouraged " + context.reactions.encouraged : ""}
        </Text>}
        {status === "CanLoadMore" && action("Show earlier replies", () => loadMore(5))}
        {status === "LoadingFirstPage" && <Text style={muted}>Loading replies…</Text>}
        {results.slice().reverse().map(reply => <View key={reply._id} style={[s.reply, { borderColor: palette.line }]}>
          <View style={s.wrap}>
            <Text style={[s.link, { color: palette.ink }]}>{reply.mine ? "You" : reply.authorName}</Text>
            <Text style={muted}>{new Date(reply.createdAt).toLocaleString()}{reply.editedAt ? " · Edited" : ""}</Text>
          </View>
          {body(reply.note)}
          {reply.mine && !editing && !note && <View style={s.wrap}>
            {deleting === reply._id ? <>
              {action("Confirm delete", () => submit(reply._id))}
              {action("Cancel", reset)}
            </> : <>
              {action("Edit reply", () => { reset(); setEditing(reply._id); setNote(reply.note); })}
              {action("Delete reply", () => setDeleting(reply._id))}
            </>}
          </View>}
        </View>)}
        <Text style={muted}>{context.audience} can read this conversation. Replies are also readable by the service.</Text>
        <TextInput multiline maxLength={1200} editable={!busy} accessibilityLabel={editing ? "Edit your reply" : "Write a reply"}
          placeholder="Write a reply…" placeholderTextColor={palette.muted} value={note}
          onChangeText={value => { setNote(value); setDeleting(undefined); setMessage(""); }}
          style={[s.input, { color: palette.ink, borderColor: palette.line, backgroundColor: palette.surface }]} />
        {!!message && <Text accessibilityLiveRegion="polite" style={muted}>{message}</Text>}
        <View style={s.wrap}>
          <AppButton label={editing ? "Save changes" : "Send reply"} disabled={busy || !note.trim()} onPress={() => submit()} />
          {(editing || !!note) && action("Cancel", reset)}
        </View>
      </View>)}
  </View>;
}

const s = StyleSheet.create({
  stack: { gap: 10, minWidth: 0 },
  panel: { borderRadius: 16, padding: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  heading: { fontSize: 16, fontWeight: "700" },
  link: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  muted: { fontSize: 13, lineHeight: 19, flexShrink: 1 },
  body: { fontSize: 15, lineHeight: 22 },
  reply: { paddingBottom: 8, borderBottomWidth: 1, gap: 5 },
  action: { minHeight: 40, justifyContent: "center" },
  chip: { borderRadius: 22, paddingHorizontal: 12, minHeight: 40, maxWidth: "100%", justifyContent: "center" },
  input: { borderWidth: 1, borderRadius: 10, padding: 10, minHeight: 80, textAlignVertical: "top", fontSize: 15 }
});
