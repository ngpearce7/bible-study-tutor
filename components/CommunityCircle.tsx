import { ShareInvitation } from "./ShareInvitation";
import { ConnectionMute } from "./CommunityPreferences";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePaginatedQuery } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useMutation } from "@/data/profileClient";
import { theme } from "./theme";
import { AppButton } from "./ui";

type Action = FunctionArgs<typeof api.community.manageCircle>["action"];
type Props = {
  profileId: Id<"profiles">;
  circle: { _id: Id<"communityCircles">; name: string; canDelete: boolean; alertsMuted?: boolean; inviteCode: string };
  dark: boolean;
  initialSettings?: boolean;
  hasDraft: boolean;
  write: () => void;
  copy: () => void;
  renderPost: (post: object) => ReactNode;
  children: ReactNode;
};

export function CommunityCircle({ profileId, circle, dark, initialSettings, hasDraft, write, copy, renderPost, children }: Props) {
  const [panel, show] = useState<"discussion" | "members" | "settings">(initialSettings ? "settings" : "discussion");
  const [pending, confirm] = useState<Action>();
  const [name, rename] = useState(circle.name);
  const [revealed, reveal] = useState(false);
  const [busy, saving] = useState(false);
  const [message, report] = useState("");
  const manage = useMutation(api.community.manageCircle);
  const scope = { profileId, circleId: circle._id };
  const members = usePaginatedQuery(api.community.circleMembers,
    circle.canDelete && panel === "members" ? scope : "skip", { initialNumItems: 10 });
  const posts = usePaginatedQuery(api.community.receivedPosts,
    panel === "discussion" ? { ...scope, includeOwn: true } : "skip", { initialNumItems: 5 });
  const compact = useWindowDimensions().width < 550;
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const link = [s.link, { color: accent }];
  const muted = { color: palette.muted, lineHeight: 20 };
  const ink = { color: palette.ink };
  const feature = (id: typeof panel, label: string, icon: keyof typeof Ionicons.glyphMap) => (
    <Pressable accessibilityRole="button" aria-pressed={panel === id} disabled={busy}
      style={[s.control, compact && s.compact, panel === id && { backgroundColor: palette.surface }]}
      onPress={() => { show(id); confirm(undefined); reveal(false); report(""); rename(circle.name); }}>
      <Ionicons name={icon} size={17} color={accent} />
      <Text style={[link, compact && { fontSize: 12, textAlign: "center" }]}>{label}</Text>
    </Pressable>
  );
  async function apply(action: Action) {
    if (busy) return;
    saving(true);
    report("");
    try {
      await manage({ ...scope, action });
      confirm(undefined);
      reveal(false);
      report(action.kind === "rename" ? "Circle renamed." : action.kind === "remove"
        ? "Member removed. The new invite code is in Settings." : "Invite replaced. The old code no longer works.");
    } catch {
      report("Couldn’t update this circle. Check your connection and membership, then try again.");
    } finally { saving(false); }
  }
  const confirmation = (action: Action, description: string, label: string) => <View style={s.stack}>
    <Text style={ink}>{description}</Text>
    <View style={s.row}>
      <AppButton label={busy ? "Saving…" : label} disabled={busy} onPress={() => void apply(action)} />
      <Pressable accessibilityRole="button" disabled={busy} style={s.control} onPress={() => confirm(undefined)}>
        <Text style={link}>Cancel</Text>
      </Pressable>
    </View>
  </View>;
  return <View style={s.stack}>
    <View style={s.row}>
      {feature("discussion", "Discussion", "chatbubbles-outline")}
      {circle.canDelete && feature("members", "Members", "people-outline")}
      {feature("settings", "Settings", "settings-outline")}
    </View>
    {!!message && <Text accessibilityLiveRegion="polite" style={ink}>{message}</Text>}
    {panel === "discussion" && <>
      <AppButton variant="secondary" label={hasDraft ? "Continue your draft" : "Write to circle"} onPress={write} />
      <Text style={muted}>{hasDraft ? "Your draft keeps its current audience. Select this circle in the editor to share here."
        : "Only posts shared during your current membership appear here."}</Text>
      {posts.results.map(post => renderPost({
        ...post, itemType: "communityPost", received: true, canEdit: false,
        authorLabel: post.mine ? "You" : post.authorName, audience: circle.name,
        mood: post.insight ? "study insight" : "encouragement",
        sharedTo: [{ postId: post._id, hasReplies: post.hasReplies }]
      }))}
      {posts.status === "LoadingFirstPage" && <Text style={muted}>Loading discussion…</Text>}
      {!posts.results.length && posts.status === "Exhausted" && <Text style={muted}>No posts yet. Share an encouragement to start the discussion.</Text>}
      {posts.status === "CanLoadMore" && <AppButton variant="secondary" label="Older posts" onPress={() => posts.loadMore(5)} />}
    </>}
    {panel === "members" && circle.canDelete && <>
      <Text style={muted}>Only the owner can see this list.</Text>
      {members.status === "LoadingFirstPage" && <Text style={muted}>Loading members…</Text>}
      {members.results.map(member => <View key={member.membershipId} style={[s.stack, s.member, { borderColor: palette.line }]}>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={[s.link, ink]}>{member.name}{member.owner ? " · You (owner)" : ""}</Text>
            <Text style={muted}>Joined {new Date(member.joinedAt).toLocaleDateString()}</Text>
          </View>
          {!member.owner && <Pressable accessibilityRole="button" accessibilityLabel={"Remove " + member.name}
            disabled={busy} style={s.control} onPress={() => { report(""); confirm({ kind: "remove", membershipId: member.membershipId }); }}>
            <Text style={link}>Remove</Text>
          </Pressable>}
        </View>
        {pending?.kind === "remove" && pending.membershipId === member.membershipId &&
          confirmation(pending, "Remove " + member.name + " from " + circle.name + "? They’ll lose circle access and the invite code will change for everyone. Existing replies may remain visible.", "Confirm removal")}
      </View>)}
      {members.status === "CanLoadMore" && <AppButton label="More members" variant="secondary" onPress={() => members.loadMore(10)} />}
    </>}
    {panel === "settings" && <>
      {circle.canDelete && <>
        <Text style={[s.link, ink]}>Circle name</Text>
        <TextInput accessibilityLabel="Circle name" value={name} editable={!busy} onChangeText={rename} maxLength={80}
          style={[s.input, ink, { borderColor: palette.line, backgroundColor: palette.surface }]} />
        <AppButton variant="secondary" label="Rename circle" disabled={busy || !name.trim() || name.trim() === circle.name}
          onPress={() => void apply({ kind: "rename", name: name.trim() })} />
      </>}
      <ConnectionMute profileId={profileId} target={{ circleId: circle._id }} muted={!!circle.alertsMuted} dark={dark} />
      <Text style={[s.link, ink]}>Private invite</Text>
      <Text style={muted}>Anyone with a code, link or QR code can join after signing in. Share privately.</Text>
      {revealed && <Text selectable style={ink}>{circle.inviteCode}</Text>}
      <View style={s.row}>
        <Pressable accessibilityRole="button" aria-expanded={revealed} style={s.control} onPress={() => reveal(!revealed)}>
          <Text style={link}>{revealed ? "Hide code" : "Show code"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={s.control} onPress={copy}><Text style={link}>{Platform.OS === "web" ? "Copy code" : "Share code"}</Text></Pressable>
        {circle.canDelete && <Pressable accessibilityRole="button" disabled={busy} style={s.control}
          onPress={() => { report(""); confirm({ kind: "replaceInvite" }); }}>
          <Text style={link}>Replace code</Text>
        </Pressable>}
      </View>
      {!pending && <ShareInvitation key={circle.inviteCode} kind="circle" code={circle.inviteCode} dark={dark} settings />}
      {pending?.kind === "replaceInvite" && confirmation(pending,
        "The old code, link and QR code will stop working immediately. Current members will keep access.", "Confirm replacement")}
      {!pending && children}
    </>}
  </View>;
}

const s = StyleSheet.create({
  stack: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 },
  compact: { flex: 1, paddingHorizontal: 0, paddingVertical: 6, flexDirection: "column", justifyContent: "center" },
  control: { minHeight: 44, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 12 },
  input: { padding: 12, borderWidth: 1, borderRadius: 12, fontSize: 16 },
  member: { borderTopWidth: 1, paddingTop: 8 },
  link: { fontWeight: "700", fontSize: 14 }
});
