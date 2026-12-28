import { ConnectionMute, useCommunityDevice } from "./CommunityPreferences";
import { CommunityCircle } from "./CommunityCircle";
import type { Id } from "@/convex/_generated/dataModel";
import { useMutation, useQuery } from "@/data/profileClient";
import { api } from "@/convex/_generated/api";
import { CommunityNotifications } from "./CommunityNotifications";
import { CommunityReplies, SharedWithMe } from "./CommunityReplies";
import { CommunityPrayers } from "./CommunityPrayers";
import { EncryptionBadge } from "@/components/EncryptionBadge";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";

import { AppButton, Card, colors } from "@/components/ui";
import { activityAudience, communityHistory, isSharedActivity } from "@/data/communityActivity";
import { CommunityScripture, linkedScripture } from "./CommunityScripture";
import { theme } from "./theme";

const starters = [
  ["Scripture", "As I read this passage, I noticed "],
  ["Prayer", "Please pray for "],
  ["Thanksgiving", "I’m thanking God for "],
  ["Study insight", "One thing I learned in my study was "],
  ["Memory verse", "I’m memorising "],
] as const;

function PostReactions({ profileId, postId, destination, styles, dark, reactions, mine }: {
  profileId: Id<"profiles">; postId: Id<"communityPosts">; destination?: string;
  styles: typeof import("./appStyles").styles; dark: boolean;
  reactions?: Record<string, number>; mine?: string[];
}) {
  const react = useMutation(api.community.reactToPost);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  async function toggle(reaction: "amen" | "praying") {
    setStatus("saving");
    try {
      await react({ profileId, postId, reaction });
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }
  return <>
    <View style={styles.circleReactionRow}>
      {([["amen", "Amen", "🙌"], ["praying", "Praying", "🙏"]] as const).map(([key, label, symbol]) => {
        const active = !!mine?.includes(key);
        const count = reactions?.[key] ?? 0;
        return <Pressable key={key} disabled={status === "saving"} onPress={() => void toggle(key)}
          style={[styles.circleReactionChip, ui.action, dark && styles.accountDarkSection, active && styles.activeCircleReactionChip]}
          accessibilityRole="button" aria-pressed={active} accessibilityState={{ selected: active }}
          accessibilityLabel={label + " reaction, " + count + (destination ? " · " + destination : "")}>
          <Text style={styles.circleReactionSymbol}>{symbol}</Text>
          <Text style={[styles.circleReactionText, dark && styles.accountDarkMutedText, active && styles.activeCircleReactionText]}>
            {label}{count ? " " + count : ""}
          </Text>
        </Pressable>;
      })}
    </View>
    {status === "failed" && <Text accessibilityRole="alert" style={[styles.muted, dark && styles.accountDarkMutedText]}>Couldn’t save your reaction. Try again.</Text>}
  </>;
}

export function CommunityTab(props: any) {
  return <CommunityContent key={props.communityProfileId || "guest"} {...props} />;
}

function CommunityContent(props: any) {
  const {
    styles,
    compactLayout,
    phoneLayout,
    communitySubView,
    setCommunitySubView,
    communityDarkMode,
    passageReference,
    contextHelpControl,
    scripture,
    setScripture,
    toggleRememberedPanel,
    COMMUNITY_CIRCLES_ENABLED,
    isAuthenticated,
    myFriendCode,
    copyFriendCode,
    setFriendToolsOpen,
    friendToolsOpen,
    friendCodeInput,
    setFriendCodeInput,
    inviteFriendWithCode,
    friendEmail,
    setFriendEmail,
    inviteFriend,
    acceptedCommunityFriends,
    selectedFriendId,
    setSelectedFriendId,
    setPendingFriendRemoveId,
    pendingCommunityFriendInvites,
    acceptFriendInvite,
    removeFriend,
    pendingFriendRemoveId,
    managedCommunityFriend,
    friendStatus,
    setTab,
    communityCircles,
    selectedCircleId,
    setSelectedCircleId,
    setPendingCircleDeleteId,
    copyCircleInviteCode,
    deleteCircle,
    pendingCircleDeleteId,
    pendingCircleLeaveId,
    setPendingCircleLeaveId,
    leaveCircle,
    circleStatus,
    setCircleManagerOpen,
    circleManagerOpen,
    circleName,
    setCircleName,
    createCircle,
    circleInviteCode,
    setCircleInviteCode,
    joinCircle,
    communityTargetPickerOpen,
    setCommunityTargetPickerOpen,
    activeCommunityTargetName,
    communityTargetType,
    targetFriendIds,
    setTargetFriendIds,
    setCommunityTargetType,
    setTargetCircleId,
    targetCircleId,
    hasAvailableCommunityTarget,
    friendlyName,
    checkinNote,
    setCheckinNote,
    isSavingCheckin,
    persistCheckin,
    communityStatus,
    communityHistoryFilter,
    setCommunityHistoryFilter,
    communityHistoryCircleId,
    setCommunityHistoryCircleId,
    checkins,
    recentCheckinsExpanded,
    setRecentCheckinsExpanded,
    pendingCheckinDeleteId,
    editingCommunityPostId,
    editingRecentCheckinId,
    editCommunityPostNote,
    editRecentCheckinNote,
    isSavingCommunityPostEdit,
    isSavingRecentCheckinEdit,
    focusedCommunityItemId,
    setFocusedCommunityItemId,
    setEditCommunityPostNote,
    setEditRecentCheckinNote,
    saveCommunityPostEdit,
    saveRecentCheckinEdit,
    cancelEditCommunityPost,
    cancelEditRecentCheckin,
    copyPastCheckinMessage,
    startEditCommunityPost,
    startEditRecentCheckin,
    deleteCommunityPost,
    deleteRecentCheckin
  } = props;
  const [connectionView, setConnectionView] = useState<"friends" | "circles">("friends");

  const [writing, setWriting] = useState(!!checkinNote.trim());
  const [filter, setFilter] = useState("All");
  const [filterOpen, setFilterOpen] = useState(false);
  const palette = communityDarkMode ? theme.dark : theme.light;
  const accent = communityDarkMode ? theme.dark.bronze : theme.brand.navy;
  const inset = { backgroundColor: communityDarkMode ? theme.dark.raised : theme.light.soft };
  const title = [ui.title, { color: palette.ink }];
  const muted = [ui.muted, { color: palette.muted }];
  const link = [ui.link, { color: accent }];
  const canShare = COMMUNITY_CIRCLES_ENABLED && isAuthenticated;
  const narrowHeader = useWindowDimensions().width < 365;
  const [noticeOwner, setNoticeOwner] = useState<string>();
  const noticeProfile = canShare && props.communityProfileId;
  const notices = useQuery(api.community.notifications, noticeProfile ? { profileId: noticeProfile } : "skip");
  const [prayers, expandPrayers] = useState(!!props.fromPrayers);
  const [shared, expandShared] = useState(false);
  const [shareOnce, setShareOnce] = useState(false);
  const privateFirst = !!notices?.privateFirst;
  const sharing = !!noticeProfile && !!notices && (!privateFirst || shareOnce);
  useEffect(() => { setShareOnce(false); }, [privateFirst, writing, communitySubView]);
  const device = useCommunityDevice(noticeProfile || null, {
    view: communitySubView, connections: connectionView, recent: filter,
    history: communityHistoryFilter, prayers, shared
  }, layout => {
    if (!checkinNote.trim() && !props.fromStudy && !props.fromPrayers) setCommunitySubView(layout.view);
    setConnectionView(layout.connections);
    setFilter(layout.recent);
    setCommunityHistoryFilter(layout.history);
    setCommunityHistoryCircleId("all");
    expandPrayers(!!props.fromPrayers || layout.prayers);
    expandShared(layout.shared);
  });
  const alerts = noticeProfile ? notices?.recent.filter(n => !n.read) ?? [] : [];
  const unread = alerts.length;
  const showNotices = !!noticeProfile && noticeOwner === noticeProfile;
  const incoming = pendingCommunityFriendInvites.filter((friend: any) => friend.direction === "received").length;
  const circles = communityCircles || [];
  const submitDisabled = isSavingCheckin || !checkinNote.trim() || starters.some(([, starter]) => checkinNote.trim() === starter.trim());
  const { groups: communityHistoryGroups, circles: communityHistoryCircleOptions } = communityHistory(
    communitySubView === "history" ? checkins || [] : [],
    COMMUNITY_CIRCLES_ENABLED ? communityHistoryFilter : "all",
    communityHistoryCircleId
  );
  const filtered = (checkins || []).filter((item: any) => {
    const shared = isSharedActivity(item);
    return filter === "All" || (filter === "Shared" ? shared : !shared);
  });
  const visibleCheckins = filtered.slice(0, recentCheckinsExpanded ? 8 : 3);

  function connections(view: "friends" | "circles") {
    setConnectionView(view);
    setCommunitySubView("connections");
  }

  function segment(key: string, label: string, selected: boolean, onPress: () => void) {
    return (
      <Pressable key={key} accessibilityRole="tab" aria-selected={selected} onPress={() => { setNoticeOwner(undefined); onPress(); }}
        style={[ui.segment, key === "history" && { flex: 0.76 }, selected && { backgroundColor: communityDarkMode ? theme.dark.selected : theme.brand.navy }]}>
        <Text style={[ui.segmentText, { color: selected ? (communityDarkMode ? accent : "#fff") : palette.muted }]}>{label}</Text>
      </Pressable>
    );
  }

  function avatar(name: string) {
    const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
    return <View style={[ui.avatar, { backgroundColor: palette.selected }]}><Text style={link}>{initials}</Text></View>;
  }

  function renderCommunityHistoryItem(item: any) {
    const sharedTo = Array.isArray(item.sharedTo) ? item.sharedTo : [];
    const itemIsPost = item.itemType === "communityPost";
    const canEditItem = !itemIsPost || item.canEdit !== false;
    const single = noticeProfile && sharedTo.length === 1 && sharedTo[0].available !== false && sharedTo[0].postId;
    const chips = (target: any, destination?: string) => (
      <PostReactions key={noticeProfile + ":" + target.postId} profileId={noticeProfile}
        postId={target.postId} destination={destination} styles={styles} dark={communityDarkMode}
        reactions={target.reactions ?? (single ? item.reactions : undefined)}
        mine={target.myReactions ?? (single ? item.myReactions : undefined)} />
    );
    const destinationText = item.received ? item.audience : activityAudience(item);
    const deletePending = !itemIsPost && pendingCheckinDeleteId === item._id;
    const itemIsEditing = itemIsPost ? editingCommunityPostId === item._id : editingRecentCheckinId === item._id;
    const editValue = itemIsPost ? editCommunityPostNote : editRecentCheckinNote;
    const saveBusy = itemIsPost ? isSavingCommunityPostEdit : isSavingRecentCheckinEdit;
    const itemLabel = itemIsPost ? item.mood || "study insight" : item.mood === "check-in" ? "encouragement" : item.mood || "encouragement";
    const focusedItem = String(focusedCommunityItemId) === String(item._id);
    const showActionRow = !item.received && (focusedItem || itemIsEditing || deletePending);
    const author = item.authorLabel || (itemIsPost && !canEditItem ? "Shared post" : "You");
    const toggleActions = () => {
      if (!item.received && !itemIsEditing) setFocusedCommunityItemId(focusedItem ? "" : String(item._id));
    };

    return (
      <View key={item._id} style={[ui.post, { borderColor: focusedItem ? accent : palette.line, backgroundColor: palette.surface }]}>
        <Pressable disabled={item.received} accessibilityRole={item.received ? undefined : "button"}
          aria-expanded={item.received ? undefined : showActionRow}
          accessibilityLabel={author + ", " + destinationText + (item.received ? "" : showActionRow ? ", hide actions" : ", show actions")}
          onPress={toggleActions} style={ui.row}>
          {author === "You" ? <View style={[ui.avatar, inset]}><Ionicons name={sharedTo.length || itemIsPost ? "paper-plane-outline" : "lock-closed-outline"} size={18} color={accent} /></View> : avatar(author)}
          <View style={ui.grow}>
            <View style={styles.checkinTitleRow}>
              <Text style={[ui.author, { color: palette.ink }]}>{author}</Text>
              <Text style={muted}>{new Date(item.createdAt).toLocaleDateString()}</Text>
              {!itemIsPost && !sharedTo.length && <EncryptionBadge mode="saved" record={item} dark={communityDarkMode} />}
            </View>
            <Text style={muted}>{destinationText}</Text>
          </View>
          {!item.received && <Ionicons name={showActionRow ? "chevron-up" : "ellipsis-horizontal"} size={20} color={accent} />}
        </Pressable>
        {!!item.passageReference && <View style={ui.row}>
          <Ionicons name="book-outline" size={16} color={accent} />
          <Text style={[link, { flexShrink: 1 }]}>{linkedScripture(item.passageReference, accent, setScripture)}</Text>
        </View>}
        {itemLabel !== "encouragement" && <Text style={[muted, { textTransform: "capitalize" }]}>{itemLabel}</Text>}
        {itemIsEditing ? (
          <TextInput
            value={editValue}
            onChangeText={itemIsPost ? setEditCommunityPostNote : setEditRecentCheckinNote}
            multiline
            placeholderTextColor={communityDarkMode ? "#8f8678" : undefined}
            style={[styles.input, styles.checkinEditInput, communityDarkMode && styles.accountDarkInput]}
          />
        ) : (
          <Text onPress={item.received ? undefined : toggleActions} style={[styles.lastCheckinText, communityDarkMode && styles.accountDarkText]}>{linkedScripture(item.note || "No note added.", accent, setScripture)}</Text>
        )}
        {(single && !itemIsEditing) || showActionRow ? (
          <View style={[styles.communityPostFooterRow, { flexWrap: "wrap" }, phoneLayout && styles.phoneCommunityPostFooterRow]}>
            {single && !itemIsEditing ? chips(sharedTo[0]) : <View />}
            {showActionRow && <View style={[styles.checkinActionRow, phoneLayout && styles.phoneCheckinActionRow]}>
              {itemIsEditing && canEditItem ? (
                <>
                  <Pressable
                    onPress={() => itemIsPost ? saveCommunityPostEdit(item) : saveRecentCheckinEdit(item)}
                    style={[styles.checkinIconButton, styles.checkinSaveIconButton]}
                    accessibilityLabel={itemIsPost ? "Save shared post changes" : "Save encouragement changes"}
                  >
                    <Ionicons name={saveBusy ? "hourglass-outline" : "checkmark-outline"} size={16} color="white" />
                  </Pressable>
                  <Pressable onPress={itemIsPost ? cancelEditCommunityPost : cancelEditRecentCheckin} style={[styles.checkinIconButton, communityDarkMode && styles.homeDarkIconBubble]} accessibilityLabel="Cancel edit">
                    <Ionicons name="close-outline" size={16} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable onPress={() => copyPastCheckinMessage(item)} style={[styles.checkinIconButton, communityDarkMode && styles.homeDarkIconBubble]} accessibilityLabel={itemIsPost ? "Copy shared post" : "Copy encouragement"}>
                    <Ionicons name="copy-outline" size={16} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
                  </Pressable>
                  {canEditItem && (
                    <>
                      <Pressable onPress={() => itemIsPost ? startEditCommunityPost(item) : startEditRecentCheckin(item)} style={[styles.checkinIconButton, communityDarkMode && styles.homeDarkIconBubble]} accessibilityLabel={itemIsPost ? "Edit shared post" : "Edit encouragement"}>
                        <Ionicons name="create-outline" size={16} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
                      </Pressable>
                      <Pressable
                        onPress={() => itemIsPost ? deleteCommunityPost(item._id) : deleteRecentCheckin(item)}
                        style={[styles.checkinIconButton, styles.checkinDeleteIconButton, deletePending && styles.pendingDeleteButton]}
                        accessibilityLabel={deletePending ? "Confirm delete encouragement" : itemIsPost ? "Remove shared post" : "Remove encouragement"}
                      >
                        <Ionicons name={deletePending ? "alert-circle-outline" : "trash-outline"} size={16} color={communityDarkMode ? "#d4a768" : colors.coral} />
                      </Pressable>
                    </>
                  )}
                </>
              )}
            </View>}
          </View>
        ) : null}
        {noticeProfile && !itemIsEditing && sharedTo.map((target: any) => {
          const destination = sharedTo.length > 1 ? target.circleName || target.friendName : undefined;
          if (!target.postId || target.available === false) {
            return <Text key={target.postId} style={muted}>{destination ? destination + " · " : ""}Conversation no longer available.</Text>;
          }
          return <View key={noticeProfile + ":" + target.postId}>
            {sharedTo.length > 1 && <>
              <Text style={link}>{destination}</Text>
              {chips(target, destination)}
            </>}
            <CommunityReplies profileId={noticeProfile} postId={target.postId} dark={communityDarkMode}
              destination={destination} hasReplies={target.hasReplies} displayedNote={item.note} openScripture={setScripture} />
          </View>;
        })}
      </View>
    );
  }

  function renderConnections() {
    return (
      <View style={ui.stack}>
        <View accessibilityRole="tablist" style={[ui.segments, inset]}>
          {segment("friends", "Friends (" + acceptedCommunityFriends.length + ")", connectionView === "friends", () => setConnectionView("friends"))}
          {segment("circles", "Private circles (" + circles.length + ")", connectionView === "circles", () => setConnectionView("circles"))}
        </View>
        {!isAuthenticated ? (
          <View style={[ui.panel, inset]}>
            <Text style={title}>Connect with people you know</Text>
            <Text style={muted}>Sign in to add friends or join an invite-only circle. You can still save encouragements privately.</Text>
            <AppButton label="Open account" onPress={() => setTab("account")} />
          </View>
        ) : connectionView === "friends" ? (
          <>
            {pendingCommunityFriendInvites.length > 0 && (
              <View style={[styles.circleSelectorPanel, communityDarkMode && styles.accountDarkInsetBox]}>
                <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Pending friend invites</Text>
                <View style={styles.circleList}>
                  {pendingCommunityFriendInvites.map((friend: any) => (
                    <View key={friend._id} style={[styles.circleChip, communityDarkMode && styles.accountDarkSection]}>
                      <Text style={[styles.circleChipTitle, communityDarkMode && styles.accountDarkTitle]}>{friend.name}</Text>
                      <Text style={[styles.circleChipMeta, communityDarkMode && styles.accountDarkMutedText]}>
                        {friend.direction === "received" ? "Waiting for you to accept" : "Invite sent"}{friend.email ? ` · ${friend.email}` : ""}
                      </Text>
                      <View style={styles.circleManagementRow}>
                        {friend.direction === "received" && (
                          <Pressable onPress={() => acceptFriendInvite(friend)} style={[styles.circleManageButton, ui.action, communityDarkMode && styles.homeDarkResumeButton]}>
                            <Text style={[styles.circleManageText, communityDarkMode && styles.homeDarkResumeButtonText]}>Accept</Text>
                          </Pressable>
                        )}
                        <Pressable
                          onPress={() => removeFriend(friend)}
                          style={[styles.circleManageButton, ui.action, styles.circleDangerManageButton, pendingFriendRemoveId === friend._id && styles.activeCircleDangerManageButton]}
                        >
                          <Text style={[styles.circleManageText, styles.circleDangerManageText, pendingFriendRemoveId === friend._id && styles.activeCircleDangerManageText]}>
                            {pendingFriendRemoveId === friend._id ? "Confirm remove" : friend.direction === "received" ? "Decline" : "Cancel"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
            {acceptedCommunityFriends.length > 0 ? (
              <View style={[styles.circleSelectorPanel, communityDarkMode && styles.accountDarkInsetBox]}>
                <View style={styles.circleSelectorHeader}>
                  <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Your friends</Text>
                  <Text style={[styles.circleCountText, communityDarkMode && styles.accountDarkMutedText]}>{acceptedCommunityFriends.length} accepted</Text>
                </View>
                <View style={styles.circleList}>
                  {acceptedCommunityFriends.map((friend: any) => {
                    const friendIsSelected = String(selectedFriendId) === String(friend._id);
                    return (
                      <View key={friend._id} style={ui.stack}>
                        <Pressable accessibilityRole="button" aria-expanded={friendIsSelected}
                          onPress={() => {
                            setSelectedFriendId(friendIsSelected ? null : friend._id);
                            setPendingFriendRemoveId(null);
                          }}
                          style={[ui.row, ui.action]}>
                          {avatar(friend.name || "Friend")}
                          <View style={ui.grow}>
                            <Text style={[ui.author, { color: palette.ink }]}>{friend.name}</Text>
                            {!!friend.email && <Text style={muted}>{friend.email}</Text>}
                          </View>
                          <Ionicons name={friendIsSelected ? "chevron-up" : "ellipsis-horizontal"} size={18} color={accent} />
                        </Pressable>
                        {friendIsSelected && !!noticeProfile && <ConnectionMute profileId={noticeProfile}
                          target={{ friendId: friend._id }} muted={!!friend.alertsMuted} dark={communityDarkMode} />}
                        {friendIsSelected && !!managedCommunityFriend && (
                          <Pressable
                            onPress={() => removeFriend(managedCommunityFriend)}
                            style={[styles.circleManageButton, ui.action, styles.circleDangerManageButton, pendingFriendRemoveId === managedCommunityFriend._id && styles.activeCircleDangerManageButton]}
                          >
                            <Text style={[styles.circleManageText, styles.circleDangerManageText, pendingFriendRemoveId === managedCommunityFriend._id && styles.activeCircleDangerManageText]}>
                              {pendingFriendRemoveId === managedCommunityFriend._id ? "Confirm remove friend" : `Remove ${managedCommunityFriend.name}`}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              <View style={[styles.emptyCommunityBox, communityDarkMode && styles.accountDarkInsetBox]}>
                <Text style={[styles.communityTitle, communityDarkMode && styles.accountDarkTitle]}>No accepted friends yet</Text>
                <Text style={[styles.helpIntro, communityDarkMode && styles.accountDarkMutedText]}>Choose Add or invite to use a friend code or email address.</Text>
              </View>
            )}
            <View style={ui.stack}>
              <Pressable onPress={() => toggleRememberedPanel(setFriendToolsOpen, "communityFriendToolsOpen")} style={[styles.circleManagerToggle, ui.action, communityDarkMode && styles.homeDarkResumeButton]}>
                <Ionicons name="person-add-outline" size={14} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
                <Text style={[styles.circleManageText, communityDarkMode && styles.homeDarkResumeButtonText]}>{friendToolsOpen ? "Hide friend tools" : "Add or invite"}</Text>
                <Ionicons name={friendToolsOpen ? "chevron-up-outline" : "chevron-down-outline"} size={15} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
              </Pressable>
              {friendToolsOpen && (
                <View style={styles.circleManagementContent}>
                  <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Your friend code</Text>
                  <View style={[styles.circleChip, communityDarkMode && styles.accountDarkSection]}>
                    <View style={[styles.circleInviteLine, phoneLayout && styles.phoneCircleInviteLine]}>
                      <Text style={[styles.circleInviteCodeText, communityDarkMode && styles.accountDarkTitle]}>{myFriendCode || "Loading..."}</Text>
                      <Pressable onPress={copyFriendCode} style={[styles.circleCopyButton, communityDarkMode && styles.homeDarkResumeButton]}>
                        <Ionicons name="copy-outline" size={13} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
                        <Text style={[styles.circleCopyText, communityDarkMode && styles.homeDarkResumeButtonText]}>Copy</Text>
                      </Pressable>
                    </View>
                    <Text style={[styles.circleChipMeta, communityDarkMode && styles.accountDarkMutedText]}>Share this code privately so another registered user can add you as a friend.</Text>
                  </View>
                  <View style={phoneLayout ? ui.stack : styles.circleActionGrid}>
                    <View style={[phoneLayout ? ui.stack : styles.circleActionBox, communityDarkMode && styles.accountDarkSection]}>
                      <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Add by friend code</Text>
                      <TextInput
                        value={friendCodeInput}
                        onChangeText={(value) => setFriendCodeInput(value.toUpperCase())}
                        placeholder="Friend code"
                        autoCapitalize="characters"
                        placeholderTextColor={communityDarkMode ? "#8f8678" : undefined}
                        style={[styles.input, communityDarkMode && styles.accountDarkInput, phoneLayout && styles.phoneCommunityInput]}
                      />
                      <AppButton label="Add by code" variant="secondary" onPress={inviteFriendWithCode} style={phoneLayout && styles.phoneFullWidthButton} labelStyle={phoneLayout && styles.phoneCommunityButtonLabel} />
                    </View>
                    <View style={[phoneLayout ? ui.stack : styles.circleActionBox, communityDarkMode && styles.accountDarkSection]}>
                      <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Add by email</Text>
                      <TextInput
                        value={friendEmail}
                        onChangeText={setFriendEmail}
                        placeholder="Friend's account email"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        placeholderTextColor={communityDarkMode ? "#8f8678" : undefined}
                        style={[styles.input, communityDarkMode && styles.accountDarkInput, phoneLayout && styles.phoneCommunityInput]}
                      />
                      <AppButton label="Send invite" variant="secondary" onPress={inviteFriend} style={phoneLayout && styles.phoneFullWidthButton} labelStyle={phoneLayout && styles.phoneCommunityButtonLabel} />
                    </View>
                  </View>
                </View>
              )}
            </View>
            {!!friendStatus && <Text style={[styles.saveStatus, communityDarkMode && styles.accountDarkMutedText]}>{friendStatus}</Text>}
          </>
        ) : (
          <>
            {(communityCircles || []).length > 0 && (
              <View style={[styles.circleSelectorPanel, communityDarkMode && styles.accountDarkInsetBox]}>
                <View style={styles.circleSelectorHeader}>
                  <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Your circles</Text>
                  <Text style={[styles.circleCountText, communityDarkMode && styles.accountDarkMutedText]}>{(communityCircles || []).length} saved</Text>
                </View>
                <View style={styles.circleList}>
                  {(communityCircles || []).map((circle: any) => {
                    const circleIsSelected = String(selectedCircleId) === String(circle._id);
                    return (
                      <View key={circle._id} style={[styles.circleChip, communityDarkMode && styles.accountDarkSection, circleIsSelected && styles.activeCircleChip, circleIsSelected && communityDarkMode && { backgroundColor: palette.selected }]}>
                        <Pressable
                          onPress={() => {
                            setSelectedCircleId(circleIsSelected ? null : circle._id);
                            setPendingCircleDeleteId(null);
                            setPendingCircleLeaveId(null);
                          }}
                          style={styles.circleChipHeader} accessibilityRole="button" aria-expanded={circleIsSelected}
                        >
                          <View style={styles.journalTitleBlock}>
                            <Text style={[styles.circleChipTitle, communityDarkMode && styles.accountDarkTitle, circleIsSelected && !communityDarkMode && styles.activeCircleChipText]}>{circle.name}</Text>
                            <Text style={[styles.circleChipMeta, communityDarkMode && styles.accountDarkMutedText, circleIsSelected && !communityDarkMode && styles.activeCircleChipText]}>
                              {circleIsSelected ? "Circle open" : "Open circle"} · {circle.memberCount} member{circle.memberCount === 1 ? "" : "s"} · {circle.canDelete ? "Owner" : "Member"}
                            </Text>
                          </View>
                          <Ionicons name={circleIsSelected ? "chevron-up-outline" : "chevron-down-outline"} size={16} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
                        </Pressable>
                        {circleIsSelected && !!noticeProfile && (
                          <View style={styles.circleInlineManagement}>
                            <CommunityCircle key={noticeProfile + ":" + circle._id} profileId={noticeProfile}
                              circle={circle} dark={communityDarkMode} renderPost={renderCommunityHistoryItem}
                              copy={() => copyCircleInviteCode(circle.inviteCode)} hasDraft={!!checkinNote.trim()}
                              write={() => {
                                if (!checkinNote.trim()) {
                                  setCommunityTargetType("circle");
                                  setTargetCircleId(circle._id);
                                  setCommunityTargetPickerOpen(false);
                                }
                                setCommunitySubView("encourage");
                                setWriting(true);
                              }}>
                              {circle.canDelete ? (
                                <Pressable
                                  onPress={() => deleteCircle(circle)}
                                  style={[styles.circleManageButton, ui.action, styles.circleDangerManageButton, pendingCircleDeleteId === circle._id && styles.activeCircleDangerManageButton]}
                                >
                                  <Text style={[styles.circleManageText, styles.circleDangerManageText, pendingCircleDeleteId === circle._id && styles.activeCircleDangerManageText]}>
                                    {pendingCircleDeleteId === circle._id ? "Confirm delete" : "Delete circle"}
                                  </Text>
                                </Pressable>
                              ) : (
                                <Pressable
                                  onPress={() => leaveCircle(circle)}
                                  style={[styles.circleManageButton, ui.action, pendingCircleLeaveId === circle._id && styles.activeCircleManageButton]}
                                >
                                  <Text style={[styles.circleManageText, pendingCircleLeaveId === circle._id && styles.activeCircleManageText]}>
                                    {pendingCircleLeaveId === circle._id ? "Confirm leave" : "Leave circle"}
                                  </Text>
                                </Pressable>
                              )}
                            </CommunityCircle>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
            {(communityCircles || []).length === 0 && (
              <View style={[styles.emptyCommunityBox, communityDarkMode && styles.accountDarkInsetBox]}>
                <Text style={[styles.communityTitle, communityDarkMode && styles.accountDarkTitle]}>No private circles yet</Text>
                <Text style={[styles.helpIntro, communityDarkMode && styles.accountDarkMutedText]}>Create one or join with an invite code when you are ready.</Text>
              </View>
            )}
            <View style={ui.stack}>
              <Pressable onPress={() => toggleRememberedPanel(setCircleManagerOpen, "communityCircleToolsOpen")} style={[styles.circleManagerToggle, ui.action, communityDarkMode && styles.homeDarkResumeButton]}>
                <Ionicons name="settings-outline" size={14} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
                <Text style={[styles.circleManageText, communityDarkMode && styles.homeDarkResumeButtonText]}>{circleManagerOpen ? "Hide circle tools" : "Create or join"}</Text>
                <Ionicons name={circleManagerOpen ? "chevron-up-outline" : "chevron-down-outline"} size={15} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
              </Pressable>
              {(circleManagerOpen) && (
                <View style={styles.circleManagementContent}>
                  <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Create or join a circle</Text>
                  <View style={phoneLayout ? ui.stack : styles.circleActionGrid}>
                    <View style={[phoneLayout ? ui.stack : styles.circleActionBox, communityDarkMode && styles.accountDarkSection]}>
                      <Text style={[styles.lastCheckinLabel, communityDarkMode && styles.studyDarkAccentText]}>Create</Text>
                      <TextInput value={circleName} onChangeText={setCircleName} placeholder="Circle name" placeholderTextColor={communityDarkMode ? "#8f8678" : undefined} style={[styles.input, communityDarkMode && styles.accountDarkInput, phoneLayout && styles.phoneCommunityInput]} />
                      <AppButton label="Create circle" variant="secondary" onPress={createCircle} style={phoneLayout && styles.phoneFullWidthButton} labelStyle={phoneLayout && styles.phoneCommunityButtonLabel} />
                    </View>
                    <View style={[phoneLayout ? ui.stack : styles.circleActionBox, communityDarkMode && styles.accountDarkSection]}>
                      <Text style={[styles.lastCheckinLabel, communityDarkMode && styles.studyDarkAccentText]}>Join</Text>
                      <TextInput value={circleInviteCode} onChangeText={(value) => setCircleInviteCode(value.toUpperCase())} placeholder="Invite code" placeholderTextColor={communityDarkMode ? "#8f8678" : undefined} autoCapitalize="characters" style={[styles.input, communityDarkMode && styles.accountDarkInput, phoneLayout && styles.phoneCommunityInput]} />
                      <AppButton label="Join circle" variant="secondary" onPress={joinCircle} style={phoneLayout && styles.phoneFullWidthButton} labelStyle={phoneLayout && styles.phoneCommunityButtonLabel} />
                    </View>
                  </View>
                </View>
              )}
              {!!circleStatus && <Text style={[styles.saveStatus, communityDarkMode && styles.accountDarkMutedText]}>{circleStatus}</Text>}
            </View>
          </>
        )}
      </View>
    );
  }

  function renderComposer() {
    return (
      <View style={[ui.panel, inset]}>
        <Pressable accessibilityRole="button" aria-expanded={writing}
          onPress={() => setWriting(!writing)} style={ui.row}>
          <Ionicons name="create-outline" size={23} color={accent} />
          <View style={ui.grow}>
            <Text style={title}>{sharing ? "Share an encouragement" : "Save an encouragement"}</Text>
            {!writing && <Text style={muted}>{checkinNote.trim() ? "Continue your draft" : "What has God been teaching you?"}</Text>}
          </View>
          <Ionicons name={writing ? "chevron-up" : "chevron-down"} size={19} color={accent} />
        </Pressable>
        {writing && <>
          {canShare && privateFirst && hasAvailableCommunityTarget && (
            <Pressable accessibilityRole="button" aria-expanded={sharing} style={ui.action}
              onPress={() => { setShareOnce(!shareOnce); setCommunityTargetPickerOpen(!shareOnce); }}>
              <Text style={link}>{sharing ? "Keep this private" : "Choose who to share with"}</Text>
            </Pressable>
          )}
          {sharing && hasAvailableCommunityTarget ? (
            <>
              <Pressable accessibilityRole="button" aria-expanded={communityTargetPickerOpen} onPress={() => setCommunityTargetPickerOpen((open: boolean) => !open)} style={[styles.communityTargetSelect, communityDarkMode && styles.accountDarkInsetBox]}>
                <View style={styles.communityTargetSelectTextBlock}>
                  <Text style={[styles.communityRecipientText, communityDarkMode && styles.accountDarkTitle]}>{activeCommunityTargetName || "Choose a connection"}</Text>
                </View>
                <Ionicons name={communityTargetPickerOpen ? "chevron-up-outline" : "chevron-down-outline"} size={18} color={communityDarkMode ? "#d4a768" : colors.oliveDark} />
              </Pressable>
              {communityTargetPickerOpen && (
                <View style={[styles.communityTargetPickerPanel, communityDarkMode && styles.accountDarkInsetBox]}>
                  {acceptedCommunityFriends.length > 0 && (
                    <View style={styles.communityTargetPickerGroup}>
                      <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Friends — select one or more</Text>
                      {acceptedCommunityFriends.map((friend: any) => {
                        const isTarget = communityTargetType === "friend" && targetFriendIds.some((id: any) => String(id) === String(friend._id));
                        return (
                          <Pressable
                            key={friend._id} accessibilityRole="checkbox" aria-checked={isTarget}
                            onPress={() => {
                              setCommunityTargetType("friend");
                              setTargetFriendIds((current: any[]) => {
                                const alreadySelected = current.some((id: any) => String(id) === String(friend._id));
                                return alreadySelected ? current.filter((id: any) => String(id) !== String(friend._id)) : [...current, friend._id];
                              });
                            }}
                            style={[styles.communityTargetOption, communityDarkMode && styles.accountDarkSection, isTarget && styles.activeCommunityTargetOption]}
                          >
                            <Ionicons name={isTarget ? "checkmark-circle-outline" : "ellipse-outline"} size={16} color={communityDarkMode && !isTarget ? "#d4a768" : colors.oliveDark} />
                            <View style={styles.journalTitleBlock}>
                              <Text style={[styles.communityTargetOptionTitle, communityDarkMode && styles.accountDarkTitle]}>{friend.name}</Text>
                              {!!friend.email && <Text style={[styles.circleChipMeta, communityDarkMode && styles.accountDarkMutedText]}>{friend.email}</Text>}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                  {(communityCircles || []).length > 0 && (
                    <View style={styles.communityTargetPickerGroup}>
                      <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>Circles</Text>
                      {(communityCircles || []).map((circle: any) => {
                        const isTarget = communityTargetType === "circle" && String(targetCircleId) === String(circle._id);
                        return (
                          <Pressable
                            key={circle._id} accessibilityRole="button" aria-pressed={isTarget} accessibilityState={{ selected: isTarget }}
                            onPress={() => {
                              setCommunityTargetType("circle");
                              setTargetCircleId(circle._id);
                              setCommunityTargetPickerOpen(false);
                            }}
                            style={[styles.communityTargetOption, communityDarkMode && styles.accountDarkSection, isTarget && styles.activeCommunityTargetOption]}
                          >
                            <Ionicons name={isTarget ? "checkmark-circle-outline" : "people-outline"} size={16} color={communityDarkMode && !isTarget ? "#d4a768" : colors.oliveDark} />
                            <View style={styles.journalTitleBlock}>
                              <Text style={[styles.communityTargetOptionTitle, communityDarkMode && styles.accountDarkTitle]}>{circle.name}</Text>
                              <Text style={[styles.circleChipMeta, communityDarkMode && styles.accountDarkMutedText]}>
                                {circle.memberCount} member{circle.memberCount === 1 ? "" : "s"}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            </>
          ) : canShare && hasAvailableCommunityTarget ? null : (
            <Text style={muted}>Save privately here. {COMMUNITY_CIRCLES_ENABLED ? "Open Connections to add friends or join a circle." : ""}</Text>
          )}
          {!checkinNote && (
            <View style={ui.chips}>
              {starters.map(([name, starter]) => (
                <Pressable key={name} accessibilityRole="button" accessibilityLabel={"Start with " + name}
                  onPress={() => setCheckinNote(starter)} style={[ui.chip, { backgroundColor: palette.surface }]}>
                  <Text style={link}>{name}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {canShare && checkinNote.startsWith("Please pray for ") && <Text style={muted}>This is an encouragement. To let others add it to their prayer list, use Prayer requests below instead.</Text>}
          <TextInput multiline accessibilityLabel="Encouragement" editable={!isSavingCheckin}
            value={checkinNote} onChangeText={setCheckinNote}
            placeholder="Write an encouragement or a thought from your study…"
            placeholderTextColor={palette.muted}
            style={[styles.input, styles.textarea, communityDarkMode && styles.accountDarkInput, phoneLayout && styles.phoneCheckinTextarea]} />
          {sharing && !!activeCommunityTargetName && (
            <View style={{ gap: 4 }}>
              <Text style={link}>Post to {activeCommunityTargetName}</Text>
              <Text style={muted}>Posting shares a readable copy{passageReference ? " with " + passageReference : ""}. Choose Save privately to keep it just for you.</Text>
            </View>
          )}
          <View style={phoneLayout ? ui.stack : ui.row}>
            {sharing && hasAvailableCommunityTarget && (
              <AppButton label={isSavingCheckin ? "Saving…" : "Post"} disabled={submitDisabled || !activeCommunityTargetName}
                onPress={async () => { if (await persistCheckin()) setWriting(false); }} />
            )}
            <AppButton label={isSavingCheckin ? "Saving…" : "Save privately"} disabled={submitDisabled}
              variant={sharing && activeCommunityTargetName ? "secondary" : "primary"}
              onPress={async () => { if (await persistCheckin(true)) setWriting(false); }} />
          </View>
        </>}
      </View>
    );
  }

  const invitation = canShare && incoming > 0 && (
    <Pressable accessibilityRole="button" onPress={() => connections("friends")} style={[ui.row, ui.notice, { backgroundColor: palette.selected }]}>
      <Ionicons name="person-add-outline" color={accent} size={18} />
      <Text style={[link, ui.grow]}>{incoming} pending friend {incoming === 1 ? "invitation" : "invitations"}</Text>
      <Ionicons name="chevron-forward" color={accent} size={16} />
    </Pressable>
  );
  const status = !!communityStatus && <Text accessibilityLiveRegion="polite" style={muted}>{communityStatus}</Text>;
  const sidebar = (
    <View style={[ui.stack, !compactLayout && ui.sidebar]}>
      {!compactLayout && invitation}
      {COMMUNITY_CIRCLES_ENABLED && !compactLayout && (
        <View style={[ui.panel, { borderWidth: 1, borderColor: palette.line }]}>
          <Text style={title}>Connections</Text>
          {(["friends", "circles"] as const).map(key => (
            <Pressable key={key} accessibilityRole="button" onPress={() => connections(key)} style={[ui.row, ui.action]}>
              <Ionicons name={key === "friends" ? "person-outline" : "people-outline"} size={19} color={accent} />
              <Text style={[link, ui.grow]}>{key === "friends" ? "Friends" : "Private circles"}</Text>
              <Text style={muted}>{key === "friends" ? acceptedCommunityFriends.length : circles.length}</Text>
              <Ionicons name="chevron-forward" size={15} color={accent} />
            </Pressable>
          ))}
        </View>
      )}
      <View style={ui.row}>
        <Ionicons name="shield-checkmark-outline" size={19} color={accent} />
        <Text style={[muted, ui.grow]}>{COMMUNITY_CIRCLES_ENABLED ? "Only accepted friends or invite-only circles can receive posts. There is no public feed or open posting." : "Your saved encouragements are private."}</Text>
      </View>
    </View>
  );
  return (
    <Card style={[ui.card, phoneLayout && { padding: 14 }, communityDarkMode && styles.accountDarkMainCard]}>
      <View style={[ui.row, narrowHeader && { gap: 3 }]}>
        <Text accessibilityRole="header" style={[ui.grow, { fontSize: narrowHeader ? 18 : 24, fontWeight: "700", color: palette.ink }]}>Community</Text>
        {contextHelpControl}
        {!!noticeProfile && <Pressable accessibilityRole="button" aria-expanded={showNotices}
          accessibilityLabel={`Community notifications, ${unread} unread`} style={[ui.add, showNotices && { backgroundColor: palette.selected, borderRadius: 22 }]}
          onPress={() => setNoticeOwner(showNotices ? undefined : noticeProfile)}>
          <Ionicons name={unread ? "notifications" : "notifications-outline"} size={21} color={accent} />
          {unread > 0 && <View style={[ui.badge, { backgroundColor: communityDarkMode ? theme.dark.bronze : theme.light.bronzeText }]}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: palette.surface }}>{unread}</Text>
          </View>}
        </Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel="Write an encouragement" style={ui.add}
          onPress={() => { setNoticeOwner(undefined); setCommunitySubView("encourage"); setWriting(true); }}>
          <Ionicons name="add-circle-outline" size={24} color={communityDarkMode ? accent : colors.coral} />
        </Pressable>
      </View>
      {!!device.error && <Text accessibilityRole="alert" style={muted}>{device.error}</Text>}
      {showNotices && <CommunityNotifications device={device} key={noticeProfile} profileId={noticeProfile} dark={communityDarkMode}
        data={notices} openScripture={setScripture} close={() => setNoticeOwner(undefined)}
        connections={() => { setNoticeOwner(undefined); connections("friends"); }} />}
      <View accessibilityRole="tablist" style={[ui.segments, inset]}>
        {segment("encourage", "Community", communitySubView === "encourage", () => setCommunitySubView("encourage"))}
        {COMMUNITY_CIRCLES_ENABLED && segment("connections", "Connections", communitySubView === "connections", () => setCommunitySubView("connections"))}
        {segment("history", "History", communitySubView === "history", () => setCommunitySubView("history"))}
      </View>
      {device.due && !showNotices && communitySubView !== "encourage" && (
        <Pressable accessibilityRole="button" style={[ui.row, ui.panel, inset]}
          onPress={() => { expandPrayers(true); setCommunitySubView("encourage"); }}>
          <Ionicons name="heart-outline" color={accent} size={19} />
          <Text style={[link, ui.grow]}>Today’s prayer reminder · View requests</Text>
          <Ionicons name="chevron-forward" color={accent} size={18} />
        </Pressable>
      )}
      {communitySubView === "connections" && COMMUNITY_CIRCLES_ENABLED ? renderConnections() : communitySubView === "history" ? (
        <View style={[styles.communityHistoryPanel, communityDarkMode && styles.accountDarkSection]}>
          <View style={styles.feedbackHeader}>
            <Ionicons name="albums-outline" size={18} color={communityDarkMode ? "#d4a768" : colors.coral} />
            <Text style={[styles.feedbackTitle, communityDarkMode && styles.accountDarkTitle]}>Encouragement history</Text>
          </View>
          <Text style={[styles.helpIntro, communityDarkMode && styles.accountDarkMutedText]}>
            {COMMUNITY_CIRCLES_ENABLED
              ? "Review, edit, copy, or remove your saved encouragements. Circle posts stay grouped by where they were shared."
              : "Review, edit, copy, or remove your saved encouragements."}
          </Text>
          {COMMUNITY_CIRCLES_ENABLED && <View style={styles.communityHistoryFilterRow}>
            {[
              ["all", "All"],
              ["private", "Private"],
              ["friends", "Friends"],
              ["circles", "Circles"]
            ].map(([key, label]) => (
              <Pressable
                key={key} accessibilityRole="button" aria-pressed={communityHistoryFilter === key}
                onPress={() => {
                  setCommunityHistoryFilter(key);
                  if (key !== "circles") setCommunityHistoryCircleId("all");
                }}
                style={[styles.filterChip, communityDarkMode && styles.printDarkOptionChip, communityHistoryFilter === key && styles.activeFilterChip]}
              >
                <Text style={[styles.filterText, communityDarkMode && styles.accountDarkMutedText, communityHistoryFilter === key && styles.activeFilterText]}>{label}</Text>
              </Pressable>
            ))}
          </View>}
          {COMMUNITY_CIRCLES_ENABLED && communityHistoryFilter === "circles" && (communityHistoryCircleOptions.length > 1 || communityHistoryCircleId !== "all") && (
            <View style={styles.communityHistoryFilterRow}>
              <Pressable
                onPress={() => setCommunityHistoryCircleId("all")}
                style={[styles.filterChip, communityDarkMode && styles.printDarkOptionChip, communityHistoryCircleId === "all" && styles.activeFilterChip]}
              >
                <Text style={[styles.filterText, communityDarkMode && styles.accountDarkMutedText, communityHistoryCircleId === "all" && styles.activeFilterText]}>All circles</Text>
              </Pressable>
              {communityHistoryCircleOptions.map((circle: any) => (
                <Pressable
                  key={circle.circleId}
                  onPress={() => setCommunityHistoryCircleId(circle.circleId)}
                  style={[styles.filterChip, communityDarkMode && styles.printDarkOptionChip, communityHistoryCircleId === circle.circleId && styles.activeFilterChip]}
                >
                  <Text style={[styles.filterText, communityDarkMode && styles.accountDarkMutedText, communityHistoryCircleId === circle.circleId && styles.activeFilterText]}>{circle.circleName}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {communityHistoryGroups.length === 0 ? (
            <View style={[styles.emptyCommunityBox, communityDarkMode && styles.accountDarkInsetBox]}>
              <Text style={[styles.communityTitle, communityDarkMode && styles.accountDarkTitle]}>{COMMUNITY_CIRCLES_ENABLED ? "No posts found" : "No encouragements yet"}</Text>
              <Text style={[styles.helpIntro, communityDarkMode && styles.accountDarkMutedText]}>
                {COMMUNITY_CIRCLES_ENABLED ? "Try another filter, or post a new encouragement or study insight." : "Save an encouragement in Community to see it here."}
              </Text>
            </View>
          ) : (
            <View style={styles.communityHistoryGroupList}>
              {communityHistoryGroups.map((group: any) => (
                <View key={group.title} style={[styles.communityHistoryGroup, communityDarkMode && styles.accountDarkInsetBox]}>
                  <View style={styles.circleSelectorHeader}>
                    <Text style={[styles.circleManagementLabel, communityDarkMode && styles.studyDarkAccentText]}>{group.title}</Text>
                    <Text style={[styles.circleCountText, communityDarkMode && styles.accountDarkMutedText]}>{group.items.length}</Text>
                  </View>
                  <View style={styles.circleList}>
                    {group.items.map((item: any) => renderCommunityHistoryItem(item))}
                  </View>
                </View>
              ))}
            </View>
          )}
          {!!communityStatus && <Text style={[styles.saveStatus, communityDarkMode && styles.accountDarkMutedText]}>{communityStatus}</Text>}
        </View>
      ) : (
        <View style={compactLayout ? ui.stack : ui.columns}>
          <View style={[!compactLayout && ui.grow, ui.stack]}>
            {renderComposer()}
            {status}
            {compactLayout && invitation}
            {canShare && props.communityProfileId && (
              <CommunityPrayers device={device} expanded={prayers} expand={expandPrayers} unread={alerts.filter(n => n.requestId).length} key={props.communityProfileId} profileId={props.communityProfileId}
                friends={acceptedCommunityFriends} circles={circles} dark={communityDarkMode}
                openScripture={setScripture} connections={() => connections("friends")} />
            )}
            {canShare && props.communityProfileId && (
              <SharedWithMe open={shared} setOpen={expandShared} unread={alerts.filter(n => n.received).length} key={"received-" + props.communityProfileId} profileId={props.communityProfileId}
                dark={communityDarkMode} circles={circles} renderPost={renderCommunityHistoryItem} />
            )}
            <View style={ui.row}>
              <Text accessibilityRole="header" style={[title, ui.grow]}>Your recent activity</Text>
              {canShare && !!checkins?.length && (
                <Pressable accessibilityRole="button" aria-expanded={filterOpen} style={[ui.row, ui.action]}
                  onPress={() => setFilterOpen(!filterOpen)}>
                  <Ionicons name="options-outline" color={accent} size={17} />
                  <Text style={link}>{filter === "All" ? "Filter" : filter}</Text>
                </Pressable>
              )}
            </View>
            {canShare && filterOpen && (
              <View style={ui.chips}>
                {["All", "Shared", "Private"].map(name => (
                  <Pressable key={name} accessibilityRole="button" aria-pressed={filter === name} accessibilityState={{ selected: filter === name }}
                    style={[ui.chip, inset, filter === name && { backgroundColor: palette.selected }]}
                    onPress={() => { setFilter(name); setFilterOpen(false); }}>
                    <Text style={link}>{name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {visibleCheckins.map(renderCommunityHistoryItem)}
            {!filtered.length && (
              <View style={[ui.post, { borderColor: palette.line }]}>
                <Text style={muted}>{filter !== "All" ? "No matching activity." : "Your saved encouragements and shared study insights will appear here."}</Text>
                {filter !== "All" && <Pressable accessibilityRole="button" style={ui.action} onPress={() => { setFilter("All"); setFilterOpen(false); }}>
                  <Text style={link}>Show all activity</Text>
                </Pressable>}
                {COMMUNITY_CIRCLES_ENABLED && !hasAvailableCommunityTarget && (
                  <Pressable accessibilityRole="button" style={ui.action} onPress={() => connections("friends")}>
                    <Text style={link}>Find friends or join a circle →</Text>
                  </Pressable>
                )}
              </View>
            )}
            <View style={ui.chips}>
              {filtered.length > 3 && (
                <Pressable accessibilityRole="button" style={ui.action} onPress={() => toggleRememberedPanel(setRecentCheckinsExpanded, "communityRecentExpanded")}>
                  <Text style={link}>{recentCheckinsExpanded ? "Show latest 3" : "Show more"}</Text>
                </Pressable>
              )}
              {filtered.length > 8 && <Pressable accessibilityRole="button" style={ui.action} onPress={() => setCommunitySubView("history")}><Text style={link}>View history →</Text></Pressable>}
            </View>
          </View>
          {sidebar}
        </View>
      )}
      {scripture && <CommunityScripture key={scripture.passage.reference + scripture.translation}
        {...scripture} dark={communityDarkMode} close={() => setScripture(null)} />}
    </Card>
  );
}

const ui = StyleSheet.create({
  card: { width: "100%", gap: 16, minWidth: 0 },
  stack: { gap: 12, minWidth: 0 },
  columns: { flexDirection: "row", alignItems: "flex-start", gap: 22 },
  sidebar: { width: "31%", maxWidth: 330 },
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  grow: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontSize: 17, fontWeight: "700" },
  author: { fontSize: 15, fontWeight: "700", flexShrink: 1 },
  muted: { fontSize: 13, lineHeight: 19 },
  link: { fontSize: 14, fontWeight: "700" },
  panel: { padding: 14, gap: 12, borderRadius: 15 },
  post: { padding: 14, gap: 10, borderWidth: 1, borderRadius: 14 },
  notice: { padding: 12, borderRadius: 12 },
  segments: { flexDirection: "row", padding: 4, borderRadius: 24, alignItems: "stretch" },
  segment: { flex: 1, justifyContent: "center", alignItems: "center", borderRadius: 22, minHeight: 40 },
  segmentText: { textAlign: "center", fontSize: 13, fontWeight: "700" },
  avatar: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 18 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, borderRadius: 20, minHeight: 38, justifyContent: "center" },
  action: { minHeight: 40, justifyContent: "center" },
  badge: { position: "absolute", right: 0, top: 0, borderRadius: 10, minWidth: 18, height: 18, paddingHorizontal: 3, alignItems: "center", justifyContent: "center" },
  add: { width: 44, height: 44, alignItems: "center", justifyContent: "center" }
});
