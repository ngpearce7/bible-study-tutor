import { countryName } from "@/data/country";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { styles } from "@/components/appStyles";
import { AdminChoices, AdminMessage, AdminMeta, AdminPagination, AdminPanel, AdminSelect, adminDate as formatAdminDate, adminLabel as prettyAdminEvent } from "@/components/AdminControls";
import { useRefreshingValue } from "@/components/useRefreshingValue";
import { AppButton, colors } from "@/components/ui";
import type { MetricComponent } from "@/components/AdminDashboard";

const SUSPENSION_REASONS = [
  "Suspicious write burst",
  "Spam-like feedback",
  "Community misuse",
  "Admin review pending",
  "Other admin concern"
];

const filters = [
  ["all", "All"], ["signedIn", "Accounts"], ["local", "Guest profiles"],
  ["active", "Active in 7 days"], ["suspended", "Suspended"], ["deletion", "Pending deletion"]
] as const;

const sorts = [
  ["recent", "Recently active"], ["oldest", "Least recently active"],
  ["name", "Name A–Z"], ["newest", "Newest profiles"], ["activity", "Most saved activity"]
] as const;

export function AdminUsers({ visible, selected, onSelect, onBack, backLabel, now, compactLayout, phoneLayout, darkMode, MetricComponent }: {
  visible: boolean;
  selected: Id<"profiles"> | null;
  onSelect: (id: Id<"profiles">) => void;
  onBack: () => void;
  backLabel: string;
  now: number;
  compactLayout: boolean;
  phoneLayout: boolean;
  darkMode: boolean;
  MetricComponent: MetricComponent;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState<typeof filters[number][0]>("all");
  const [filterTime, setFilterTime] = useState(now);
  const [sort, setSort] = useState<typeof sorts[number][0]>("recent");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const accountFilter = filter === "signedIn" || filter === "local" ? filter : undefined;
  const directoryFilter = filter === "active" || filter === "suspended" || filter === "deletion" ? filter : undefined;
  const matchingTime = directoryFilter === "active" ? filterTime : undefined;
  const isSearch = term.length >= 2;
  const results = usePaginatedQuery(api.insights.adminUsersPage,
    visible && !isSearch ? { accountFilter, directoryFilter, now: matchingTime } : "skip", { initialNumItems: 15 }
  );
  const matches = useQuery(api.insights.adminSearchUsers,
    visible && isSearch ? { term, accountFilter, directoryFilter, now: matchingTime } : "skip"
  );
  const queriedDetail = useQuery(api.insights.adminUserDetail, visible && selected ? { profileId: selected, now } : "skip");
  const detail = useRefreshingValue(visible ? selected : null, queriedDetail);
  const source = isSearch ? matches ?? [] : results.results;
  const activity = (user: typeof source[number]) => user.studies + user.drafts + user.memoryVerses + user.memoryReviews
    + user.planReadings + user.chaptersRead + user.plansFollowing + user.bookmarks + user.bibleNotes
    + user.highlights + user.customPlans + user.checkins + user.feedback;
  const rows = [...source].sort((left, right) => {
    if (sort === "activity") return activity(right) - activity(left);
    if (sort === "name") return left.displayName.localeCompare(right.displayName, undefined, { sensitivity: "base", numeric: true });
    if (sort === "newest") return right.createdAt - left.createdAt;
    if (sort === "oldest") return left.lastActiveAt - right.lastActiveAt;
    return right.lastActiveAt - left.lastActiveAt;
  });
  const waiting = search.trim() !== term || (isSearch ? matches === undefined : results.status === "LoadingFirstPage");
  if (!visible) return null;

  return (
    <View style={[userStyles.layout, compactLayout && userStyles.stacked]}>
      <View style={[userStyles.list, compactLayout && selected && userStyles.hidden]}>
        <AdminPanel title="User directory" darkMode={darkMode}>
          <View style={[styles.adminDirectorySearchBox, darkMode && styles.accountDarkInput]}>
            <Ionicons name="search-outline" size={18} color={colors.coral} />
            <TextInput
              accessibilityLabel="Search by name, full email, or username"
              value={search}
              onChangeText={setSearch}
              placeholder="Name, full email, or username"
              placeholderTextColor={darkMode ? "#b8aea0" : colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.adminDirectorySearchInput, darkMode && styles.accountDarkText]}
            />
            {!!search && (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear user search" hitSlop={10} onPress={() => { setSearch(""); setTerm(""); }}>
                <Ionicons name="close-outline" size={20} color={darkMode ? "#b8aea0" : colors.muted} />
              </Pressable>
            )}
          </View>
          <AdminChoices choices={filters} value={filter} onChange={(next) => {
            setFilter(next);
            setFilterTime(now);
          }} darkMode={darkMode} />
          <AdminSelect label="Sort users" choices={sorts} value={sort} onChange={setSort} darkMode={darkMode} />
          {waiting ? <AdminMessage darkMode={darkMode}>{search.trim().length >= 2 ? "Searching…" : "Loading users…"}</AdminMessage> : (
            <>
              {term.length === 1 && <AdminMeta darkMode={darkMode}>Enter at least two characters to search.</AdminMeta>}
              {isSearch && <AdminMeta darkMode={darkMode}>Search shows up to 15 results. Use a full email address or username for an exact match.</AdminMeta>}
              {!isSearch && results.status === "CanLoadMore" && <AdminMeta darkMode={darkMode}>Sorting {rows.length} loaded profiles.</AdminMeta>}
              {rows.map((user) => (
                <Pressable
                  key={user.profileId}
                  accessibilityRole="button"
                  accessibilityLabel={`Open profile for ${user.displayName || "Bible student"}`}
                  accessibilityState={{ selected: selected === user.profileId }}
                  style={[
                    styles.adminUserRow, darkMode && styles.accountDarkInsetBox,
                    selected === user.profileId && styles.activeAdminUserRow,
                    darkMode && selected === user.profileId && styles.adminDarkActiveUserRow, userStyles.row
                  ]}
                  onPress={() => onSelect(user.profileId)}
                >
                  <View style={userStyles.identity}>
                    <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{user.displayName || "Bible student"}</Text>
                    <AdminMeta darkMode={darkMode}>
                      {user.email || (user.username ? `@${user.username}` : user.signedIn ? "Account" : "Guest profile")}
                    </AdminMeta>
                    <AdminMeta darkMode={darkMode}>
                      Approx. country · {countryName(user.lastWebCountry)} · Last active {formatAdminDate(user.lastActiveAt)}
                    </AdminMeta>
                    <View style={styles.adminUserStatusRow}>
                      {!!user.emailVerified && <Text style={[styles.draftPill, styles.adminVerifiedPill, darkMode && styles.adminDarkVerifiedPill]}>Email verified</Text>}
                      {!!user.suspendedAt && <Text style={[styles.draftPill, styles.warningPill]}>Suspended</Text>}
                      {!!user.deletionStatus && <Text style={[styles.draftPill, styles.warningPill]}>Pending deletion</Text>}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward-outline" size={18} color={darkMode ? "#b8aea0" : colors.muted} />
                </Pressable>
              ))}
              {rows.length === 0 && <AdminMessage darkMode={darkMode}>{!isSearch && results.status === "CanLoadMore" ? "Keep loading to find more matching profiles." : "No matching profiles."}</AdminMessage>}
              {!isSearch && <AdminPagination status={results.status} onLoad={() => results.loadMore(15)} darkMode={darkMode} />}
            </>
          )}
        </AdminPanel>
      </View>
      {(!compactLayout || selected) && (
        <View style={userStyles.detail}>
          <AdminPanel title="User summary" darkMode={darkMode} action={selected && <AppButton label={backLabel} variant="secondary" onPress={onBack} />}>
            {!selected ? <AdminMessage darkMode={darkMode}>Choose a profile to see account and activity details.</AdminMessage>
              : detail === undefined ? <AdminMessage darkMode={darkMode}>Loading profile…</AdminMessage>
              : !detail ? <AdminMessage darkMode={darkMode}>This profile is unavailable.</AdminMessage>
              : <AdminUserDetail key={selected} MetricComponent={MetricComponent} detail={detail} phoneLayout={phoneLayout} darkMode={darkMode} />}
          </AdminPanel>
        </View>
      )}
    </View>
  );
}

const userStyles = StyleSheet.create({
  layout: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  list: { flex: 3, minWidth: 0 },
  detail: { flex: 2, minWidth: 0 },
  hidden: { display: "none" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 54 },
  identity: { flex: 1, gap: 4 },
  factValue: { flexShrink: 1, textAlign: "right" }
});

type UserDetail = NonNullable<FunctionReturnType<typeof api.insights.adminUserDetail>>;

function AdminUserDetail({ MetricComponent, detail, phoneLayout, darkMode }: {
  MetricComponent: MetricComponent;
  detail: UserDetail;
  phoneLayout: boolean;
  darkMode: boolean;
}) {
  const markReviewed = useMutation(api.insights.markProfileSecurityReviewedAsAdmin);
  const setSuspension = useMutation(api.insights.setProfileSuspensionAsAdmin);
  const [pendingAction, setPendingAction] = useState<"review" | "suspend" | "restore" | null>(null);
  const [notice, setNotice] = useState("");
  const [noticeContext, setNoticeContext] = useState<"review" | "profile">("profile");
  const [suspensionOpen, setSuspensionOpen] = useState(false);
  const [reviewToolsOpen, setReviewToolsOpen] = useState(false);
  const [savedActivityOpen, setSavedActivityOpen] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const latestSecurity = detail.recentSecurityEvents[0];
  const hasNewActivity = latestSecurity && latestSecurity.createdAt > (detail.securityReviewedAt ?? 0);

  async function updateProfile(action: "review" | "suspend" | "restore", reason?: string) {
    if (pendingAction) return;
    setPendingAction(action);
    setNotice("");
    setNoticeContext(action === "review" ? "review" : "profile");
    try {
      if (action === "review") {
        await markReviewed({ profileId: detail.profileId, note: reviewNote });
        setReviewToolsOpen(false);
        setNotice("Security activity marked reviewed.");
      } else {
        await setSuspension({ profileId: detail.profileId, suspended: action === "suspend", reason });
        setSuspensionOpen(false);
        setNotice(action === "suspend" ? "Profile suspended. Saving is paused." : "Profile restored. Saving is enabled.");
      }
    } catch {
      setNotice(action === "review" ? "Could not save the review. Try again." : "Could not update this profile. Check that it is eligible and try again.");
    } finally {
      setPendingAction(null);
    }
  }

  const fields: [string, string | number][] = [
    ["Created", formatAdminDate(detail.createdAt)],
    ["Last active", formatAdminDate(detail.lastActiveAt)],
    ["Approx. country (web)", detail.webCountryRecordedAt
      ? `${countryName(detail.lastWebCountry)} · Recorded ${formatAdminDate(detail.webCountryRecordedAt)}`
      : "Unknown"],
    ["Active sessions", detail.activeSessions],
    ["Deletion", detail.deletionStatus ? prettyAdminEvent(detail.deletionStatus) : "None"],
    ["Status", detail.suspendedAt ? `Suspended · ${detail.suspensionReason || "Manual admin pause"}` : "Active"],
    ["Tracked writes", `${detail.writeVolume.lastHour} last hour · ${detail.writeVolume.lastDay} last day`],
    ["Blocked bursts", detail.writeVolume.blockedEvents === 50 ? "50+" : detail.writeVolume.blockedEvents]
  ];
  const savedActivity: [string, number | string][] = [
    ["Plans followed", detail.counts.plansFollowing],
    ["Plan days completed", detail.counts.planReadings],
    ["Chapters marked read", detail.counts.chaptersRead],
    ["Memory reviews", detail.counts.memoryReviews],
    ["Bible bookmarks", detail.counts.bookmarks],
    ["Bible notes", detail.counts.bibleNotes],
    ["Verse highlights", detail.counts.highlights >= 100 ? "100+" : detail.counts.highlights],
    ["Custom plans", detail.counts.customPlans],
    ["Study drafts", detail.counts.drafts >= 500 ? "500+" : detail.counts.drafts]
  ];

  return (
    <View style={styles.adminUserDetailBox}>
      <Text accessibilityRole="header" style={[styles.communityTitle, darkMode && styles.accountDarkTitle]}>{detail.displayName || "Bible student"}</Text>
      <AdminMeta darkMode={darkMode}>{detail.email || (detail.username ? `@${detail.username}` : detail.signedIn ? "Account" : "Guest profile")}</AdminMeta>
      {latestSecurity && (
        <View style={[styles.adminReviewBox, darkMode && styles.accountDarkInsetBox]}>
          <Text accessibilityRole="header" style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>Security review</Text>
          <AdminMeta darkMode={darkMode}>{hasNewActivity ? "New activity needs review." : "Latest activity reviewed."}{detail.securityReviewedAt ? ` Last review ${formatAdminDate(detail.securityReviewedAt)}.` : ""}</AdminMeta>
          <AdminSecurityEventMiniList events={detail.recentSecurityEvents} darkMode={darkMode} />
          {noticeContext === "review" && !!notice && <AdminMessage darkMode={darkMode}>{notice}</AdminMessage>}
          {!!detail.securityReviewNote && !reviewToolsOpen && <AdminMeta darkMode={darkMode}>Review note · {detail.securityReviewNote}</AdminMeta>}
          {!reviewToolsOpen && (
            <AppButton label={hasNewActivity ? "Mark reviewed" : "Update review"} variant="secondary" disabled={!!pendingAction} onPress={() => {
              setReviewNote(detail.securityReviewNote ?? "");
              setReviewToolsOpen(true);
            }} />
          )}
          {reviewToolsOpen && (
            <View style={styles.adminReviewForm}>
              <TextInput
                accessibilityLabel="Admin review note"
                value={reviewNote}
                onChangeText={setReviewNote}
                placeholder="Optional admin note"
                placeholderTextColor={darkMode ? "#b8aea0" : colors.muted}
                multiline
                maxLength={500}
                editable={!pendingAction}
                style={[styles.input, styles.adminReviewInput, darkMode && styles.accountDarkInput]}
              />
              <View style={styles.feedbackCategoryRow}>
                <AppButton label={pendingAction === "review" ? "Saving…" : "Save review"} disabled={!!pendingAction} onPress={() => void updateProfile("review")} />
                <AppButton label="Cancel edit" variant="secondary" disabled={!!pendingAction} onPress={() => setReviewToolsOpen(false)} />
              </View>
            </View>
          )}
        </View>
      )}

      <View style={[styles.adminMetricGrid, phoneLayout && styles.phoneAdminDetailMetricGrid]}>
        {([
          [detail.counts.studies, "Studies"], [detail.counts.memoryVerses, "Memory verses"],
          [detail.counts.checkins, "Encouragements"], [detail.counts.feedback, "Feedback"]
        ] as const).map(([value, label]) => (
          <MetricComponent key={label} value={value} label={label} labelLines={2} compact={!phoneLayout} style={darkMode && styles.accountDarkInsetBox} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={darkMode && styles.accountDarkMutedText} />
        ))}
      </View>
      <UserFacts fields={fields} darkMode={darkMode} />
      <AppButton label={savedActivityOpen ? "Hide saved activity" : "Show saved activity"} variant="secondary" onPress={() => setSavedActivityOpen((open) => !open)} />
      {savedActivityOpen && <UserFacts fields={savedActivity} darkMode={darkMode} />}

      <AppButton
        label={detail.suspendedAt ? "Restore profile" : "Suspend profile"}
        variant="secondary"
        disabled={!!pendingAction}
        onPress={() => detail.suspendedAt ? void updateProfile("restore") : setSuspensionOpen((open) => !open)}
      />
      {suspensionOpen && !detail.suspendedAt && (
        <View style={[styles.suspensionReasonBox, darkMode && styles.accountDarkInsetBox]}>
          <AdminMeta darkMode={darkMode}>Suspending this profile pauses its ability to save. Choose a reason to confirm.</AdminMeta>
          <View style={styles.suspensionReasonChipRow}>
            {SUSPENSION_REASONS.map((reason) => (
              <AppButton key={reason} label={reason} variant="secondary" disabled={!!pendingAction} onPress={() => void updateProfile("suspend", reason)} />
            ))}
            <AppButton label="Keep profile active" variant="secondary" disabled={!!pendingAction} onPress={() => setSuspensionOpen(false)} />
          </View>
        </View>
      )}
      {noticeContext === "profile" && !!notice && <AdminMessage darkMode={darkMode}>{notice}</AdminMessage>}
      <AdminMiniActivity title="Recent activity" items={detail.recentActivity} darkMode={darkMode} />
      <AdminMiniActivity title="Feedback history" items={detail.latestFeedback} darkMode={darkMode} />
    </View>
  );
}

function UserFacts({ fields, darkMode }: { fields: readonly (readonly [string, string | number])[]; darkMode: boolean }) {
  return (
    <View style={styles.adminMapDetailList}>
      {fields.map(([label, value]) => (
        <View key={label} style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>{label}</Text>
          <Text style={[styles.adminMapDetailValue, userStyles.factValue, darkMode && styles.accountDarkText]}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

function AdminSecurityEventMiniList({ events, darkMode }: { events: UserDetail["recentSecurityEvents"]; darkMode: boolean }) {
  return (
    <View style={styles.adminMiniActivityBox}>
      {events.slice(0, 5).map((event) => (
        <View key={event._id} style={[styles.adminEventItem, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{securityEventTitle(event)}</Text>
          <AdminMeta darkMode={darkMode}>{formatAdminDate(event.createdAt)}</AdminMeta>
          {!!event.details && <AdminMeta darkMode={darkMode}>{event.details}</AdminMeta>}
        </View>
      ))}
    </View>
  );
}

function AdminMiniActivity({ title, items, darkMode }: {
  title: string;
  items: { _id: string; category?: string; eventType?: string; tab?: string; status?: string; createdAt: number }[];
  darkMode: boolean;
}) {
  return (
    <View style={styles.adminMiniActivityBox}>
      <Text accessibilityRole="header" style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>{title}</Text>
      {items.length === 0 ? <AdminMeta darkMode={darkMode}>No recent items.</AdminMeta> : items.map((item) => (
        <View key={item._id} style={[styles.adminEventItem, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{prettyAdminEvent(item.eventType || item.category || "Activity")}</Text>
          <AdminMeta darkMode={darkMode}>{[formatAdminDate(item.createdAt), item.status && prettyAdminEvent(item.status), item.tab && prettyAdminEvent(item.tab)].filter(Boolean).join(" · ")}</AdminMeta>
        </View>
      ))}
    </View>
  );
}

function securityEventTitle(event: UserDetail["recentSecurityEvents"][number]) {
  const details = String(event.details || "").toLowerCase();
  if (event.eventType === "usage_rate_limited") return "Usage burst blocked";
  if (details.includes("feedback")) return "Feedback burst blocked";
  if (details.includes("memory")) return "Memory activity burst blocked";
  if (details.includes("shared encouragement")) return "Community sharing burst blocked";
  if (details.includes("friend invite")) return "Friend invite burst blocked";
  if (details.includes("reaction")) return "Reaction burst blocked";
  if (details.includes("draft")) return "Draft save burst blocked";
  if (details.includes("study")) return "Study save burst blocked";
  return prettyAdminEvent(event.eventType || "security_event");
}
