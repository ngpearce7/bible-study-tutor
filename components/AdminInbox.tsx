import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { styles } from "@/components/appStyles";
import { AdminChoices, AdminMessage, AdminMeta, AdminPagination, AdminPanel, AdminSelect, adminDate, adminLabel } from "@/components/AdminControls";
import { AppButton, colors } from "@/components/ui";

const queueLabels = {
  deletion: "Account deletion",
  security: "Security review",
  feedback: "Feedback"
};
const queues = ["feedback", "security", "deletion"] as const;
export type AdminQueue = typeof queues[number];

const deletionFilters = [
  ["all", "All"], ["pending", "Pending"], ["processing", "Processing"],
  ["completed", "Completed"], ["failed", "Failed"], ["cancelled", "Cancelled"]
] as const;
const securityFilters = [["unreviewed", "Needs review"], ["all", "All activity"]] as const;
const feedbackStatuses = [["new", "New"], ["all", "All"], ["reviewed", "Reviewed"], ["actioned", "Actioned"], ["ignored", "Ignored"]] as const;
const categories = [
  ["all", "All categories"], ["bug", "Bug"], ["confusing", "Confusing"], ["suggestion", "Suggestion"],
  ["encouragement", "Encouragement"], ["other", "Other"]
] as const;
const areas = [
  ["all", "All areas"], ["home", "Home"], ["study", "Study"], ["bible", "Bible"], ["plans", "Plans"],
  ["methods", "Methods"], ["memory", "Memory"], ["accountability", "Community"], ["journal", "Journal"],
  ["account", "Account"], ["help", "Help"], ["admin", "Admin"]
] as const;
const feedbackOrders = [["desc", "Newest first"], ["asc", "Oldest first"]] as const;

type DeletionRow = FunctionReturnType<typeof api.insights.adminDeletionPage>["page"][number];
type SecurityRow = FunctionReturnType<typeof api.insights.adminSecurityPage>["page"][number];
type FeedbackRow = FunctionReturnType<typeof api.insights.adminFeedbackPage>["page"][number];

export function AdminInbox({ visible, queue, onQueueChange, onOpenProfile, compactLayout, darkMode }: {
  visible: boolean;
  queue: AdminQueue | null;
  onQueueChange: (queue: AdminQueue | null) => void;
  onOpenProfile: (profileId: Id<"profiles">) => void;
  compactLayout: boolean;
  darkMode: boolean;
}) {
  const [deletionFilter, setDeletionFilter] = useState<typeof deletionFilters[number][0]>("pending");
  const [securityFilter, setSecurityFilter] = useState<typeof securityFilters[number][0]>("unreviewed");
  const [feedbackStatus, setFeedbackStatus] = useState<typeof feedbackStatuses[number][0]>("new");
  const [category, setCategory] = useState<typeof categories[number][0]>("all");
  const [area, setArea] = useState<typeof areas[number][0]>("all");
  const [order, setOrder] = useState<typeof feedbackOrders[number][0]>("desc");
  const [feedbackNotice, setFeedbackNotice] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtered = category !== "all" || area !== "all" || order !== "desc";

  function resetFilters() {
    setCategory("all");
    setArea("all");
    setOrder("desc");
    setFeedbackNotice("");
  }

  function openQueue(next: AdminQueue | null) {
    setConfirmation(null);
    setDeletionError("");
    setDeletionNotice("");
    setDeletionFilter("pending");
    setSecurityFilter("unreviewed");
    setFeedbackStatus("new");
    setFiltersOpen(false);
    resetFilters();
    onQueueChange(next);
  }

  const [confirmation, setConfirmation] = useState<{ id: Id<"accountDeletionRequests">; action: "approve" | "cancel" } | null>(null);
  const [workingDeletion, setWorkingDeletion] = useState<Id<"accountDeletionRequests"> | null>(null);
  const [deletionNotice, setDeletionNotice] = useState("");
  const [showDeletionHistory, setShowDeletionHistory] = useState(false);
  const [deletionError, setDeletionError] = useState("");
  const approve = useMutation(api.insights.approveDeletionRequestAsAdmin);
  const cancel = useMutation(api.insights.cancelDeletionRequestAsAdmin);

  const count = useQuery(api.insights.adminInbox, visible && !queue ? {} : "skip");
  const pendingDeletions = usePaginatedQuery(api.insights.adminDeletionPage,
    visible && !queue ? { status: "pending" } : "skip", { initialNumItems: 3 });
  const deletions = usePaginatedQuery(api.insights.adminDeletionPage,
    visible && queue === "deletion" ? { status: deletionFilter === "all" ? undefined : deletionFilter } : "skip", { initialNumItems: 12 });
  const security = usePaginatedQuery(api.insights.adminSecurityPage,
    visible && queue === "security" ? { review: securityFilter } : "skip", { initialNumItems: 12 });
  const feedback = usePaginatedQuery(api.insights.adminFeedbackPage, visible && (!queue || queue === "feedback") ? {
    status: !queue ? "new" : feedbackStatus === "all" ? undefined : feedbackStatus,
    category: queue && category !== "all" ? category : undefined,
    tab: queue && area !== "all" ? area : undefined,
    order: queue ? order : "desc"
  } : "skip", { initialNumItems: 12 });

  async function confirmDeletionAction(request: DeletionRow, action: "approve" | "cancel") {
    if (workingDeletion) return;
    setWorkingDeletion(request._id);
    setDeletionNotice("");
    setShowDeletionHistory(false);
    setDeletionError("");
    try {
      const changed = await (action === "approve" ? approve : cancel)({ requestId: request._id });
      setConfirmation(null);
      setShowDeletionHistory(changed && action === "approve");
      setDeletionNotice(changed
        ? `${request.displayName} · ${action === "approve" ? "Deletion queued." : "Request cancelled."}`
        : "This request has already been updated.");
    } catch {
      setDeletionError(action === "approve" ? "Could not queue deletion. Check the request and try again." : "Could not cancel this request. Try again.");
    } finally {
      setWorkingDeletion(null);
    }
  }

  if (!visible) return null;
  if (!queue) {
    const metrics = {
      deletion: { label: "Pending deletions", value: count?.pendingDeletions, capped: count?.pendingDeletionsCapped },
      security: { label: "Unreviewed security cases", value: count?.unreviewedSecurity, capped: count?.unreviewedSecurityCapped },
      feedback: { label: "New feedback", value: count?.newFeedback, capped: count?.newFeedbackCapped }
    };
    return (
      <View style={inboxStyles.stack}>
        <View style={[inboxStyles.previews, compactLayout && inboxStyles.stackedPreviews]}>
          {queues.map((item) => {
            const metric = metrics[item];
            const value = metric.value === undefined ? "…" : `${metric.value}${metric.capped ? "+" : ""}`;
            return (
              <View key={item} style={!compactLayout && inboxStyles.preview}>
                <AdminPanel title={queueLabels[item]} darkMode={darkMode}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${metric.label}, ${value}`}
                    onPress={() => openQueue(item)}
                    style={({ pressed }) => [inboxStyles.tile, darkMode && styles.helpDarkCategoryChip, pressed && { opacity: 0.7 }]}>
                    <Text style={[inboxStyles.metricValue, darkMode && styles.accountDarkTitle]}>{value}</Text>
                    <Text style={[styles.adminCountLabel, darkMode && styles.accountDarkText]}>{metric.label}</Text>
                    <Ionicons name="chevron-forward-outline" size={18} color={darkMode ? "#b8aea0" : colors.muted} />
                  </Pressable>
                  {item === "deletion" && <QueuePreview
                    darkMode={darkMode}
                    loading={pendingDeletions.status === "LoadingFirstPage"}
                    empty="No pending deletion requests."
                    items={pendingDeletions.results.slice(0, 3).map((row) => ({ id: row._id, title: row.displayName, meta: adminDate(row.requestedAt) }))}
                  />}
                  {item === "security" && <QueuePreview
                    darkMode={darkMode}
                    loading={count === undefined}
                    empty="No security cases awaiting review."
                    items={(count?.securityPreview ?? []).map((row) => ({ id: row.profileId, title: row.profileName, meta: adminDate(row.createdAt) }))}
                  />}
                  {item === "feedback" && <QueuePreview
                    darkMode={darkMode}
                    loading={feedback.status === "LoadingFirstPage"}
                    empty="No new feedback."
                    items={feedback.results.slice(0, 3).map((row) => ({ id: row._id, title: [adminLabel(row.category), row.tab && adminLabel(row.tab), adminDate(row.createdAt)].filter(Boolean).join(" · "), meta: row.message }))}
                  />}
                  <AppButton label={item === "feedback" ? "All feedback" : item === "security" ? "All security activity" : "All deletion requests"}
                    variant="secondary" onPress={() => {
                      openQueue(item);
                      if (item === "feedback") setFeedbackStatus("all");
                      if (item === "security") setSecurityFilter("all");
                      if (item === "deletion") setDeletionFilter("all");
                    }} />
                </AdminPanel>
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={inboxStyles.stack}>
      <AppButton label="Back to Inbox" variant="secondary" style={inboxStyles.back} onPress={() => openQueue(null)} />
      <AdminPanel title={queueLabels[queue]} darkMode={darkMode}>
        {queue === "deletion" && <>
          <AdminChoices choices={deletionFilters} value={deletionFilter} onChange={(next) => {
            setDeletionFilter(next);
            setConfirmation(null);
            setDeletionError("");
          }} darkMode={darkMode} />
          {!!deletionNotice && (
            <View style={inboxStyles.actions}>
              <AdminMessage darkMode={darkMode}>{deletionNotice}</AdminMessage>
              {showDeletionHistory && deletionFilter !== "all" && (
                <AppButton label="View deletion history" variant="secondary" onPress={() => setDeletionFilter("all")} />
              )}
            </View>
          )}
          {deletions.results.map((request) => {
            const confirming = confirmation?.id === request._id ? confirmation.action : null;
            return (
              <View key={request._id} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
                <View style={inboxStyles.rowHeading}>
                  <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{request.displayName || "Bible student"}</Text>
                  <Text style={[styles.draftPill, darkMode && styles.plansDarkDraftPill, request.status === "failed" && styles.warningPill]}>{adminLabel(request.status)}</Text>
                </View>
                <AdminMeta darkMode={darkMode}>{request.email || "No account email"} · Requested {adminDate(request.requestedAt)}</AdminMeta>
                {!!request.completedAt && <AdminMeta darkMode={darkMode}>Completed {adminDate(request.completedAt)}</AdminMeta>}
                {!request.completedAt && !!request.jobUpdatedAt && <AdminMeta darkMode={darkMode}>Job updated {adminDate(request.jobUpdatedAt)}</AdminMeta>}
                {!!request.note && <Text style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>{request.note}</Text>}
                {request.status === "pending" && <>
                  {confirming && <AdminMessage darkMode={darkMode}>{confirming === "approve"
                    ? "Approval queues permanent removal of this account’s app data and sign-in records."
                    : "Cancel this account’s deletion request?"}</AdminMessage>}
                  {confirming && deletionError && <AdminMessage darkMode={darkMode}>{deletionError}</AdminMessage>}
                  <View style={inboxStyles.actions}>
                    {confirming ? <>
                      <AppButton label={workingDeletion === request._id ? "Saving…" : confirming === "approve" ? "Confirm deletion" : "Confirm cancellation"} disabled={!!workingDeletion} onPress={() => void confirmDeletionAction(request, confirming)} />
                      <AppButton label="Go back" variant="secondary" disabled={!!workingDeletion} onPress={() => { setConfirmation(null); setDeletionError(""); }} />
                    </> : <>
                      <AppButton label="View profile" variant="secondary" onPress={() => onOpenProfile(request.profileId)} />
                      <AppButton label="Approve deletion" variant="secondary" disabled={!!workingDeletion} onPress={() => { setConfirmation({ id: request._id, action: "approve" }); setDeletionError(""); }} />
                      <AppButton label="Cancel request" variant="secondary" disabled={!!workingDeletion} onPress={() => { setConfirmation({ id: request._id, action: "cancel" }); setDeletionError(""); }} />
                    </>}
                  </View>
                </>}
              </View>
            );
          })}
          <QueueState page={deletions} empty="No deletion requests in this view." darkMode={darkMode} />
        </>}
        {queue === "security" && <>
          <AdminChoices choices={securityFilters} value={securityFilter} onChange={setSecurityFilter} darkMode={darkMode} />
          {security.results.map((item) => <SecurityCase key={item.profileId} item={item} onOpenProfile={onOpenProfile} darkMode={darkMode} />)}
          <QueueState page={security} empty="No security cases in this view." darkMode={darkMode} />
        </>}
        {queue === "feedback" && <>
          <AdminChoices choices={feedbackStatuses} value={feedbackStatus} onChange={next => { setFeedbackStatus(next); setFeedbackNotice(""); }} darkMode={darkMode} />
          <View style={inboxStyles.actions}>
            <AppButton label={filtersOpen ? "Hide filters" : "Filter & sort"} variant="secondary" onPress={() => setFiltersOpen(!filtersOpen)} />
            {filtered && <AppButton label="Reset filters" variant="secondary" onPress={resetFilters} />}
          </View>
          {!filtersOpen && filtered && <AdminMeta darkMode={darkMode}>
            {categories.find(([id]) => id === category)?.[1]} · {areas.find(([id]) => id === area)?.[1]} · {feedbackOrders.find(([id]) => id === order)?.[1]}
          </AdminMeta>}
          {filtersOpen && <View style={inboxStyles.actions}>
            <AdminSelect label="Category" choices={categories} value={category} onChange={setCategory} darkMode={darkMode} inRow />
            <AdminSelect label="App area" choices={areas} value={area} onChange={setArea} darkMode={darkMode} inRow />
            <AdminSelect label="Sort feedback" choices={feedbackOrders} value={order} onChange={setOrder} darkMode={darkMode} inRow />
          </View>}
          {!!feedbackNotice && <AdminMessage darkMode={darkMode}>{feedbackNotice}</AdminMessage>}
          {feedback.results.map((item) => <FeedbackItem onOpenProfile={onOpenProfile} onStatus={setFeedbackNotice} key={item._id} item={item} darkMode={darkMode} />)}
          <QueueState page={feedback} empty="No feedback matches these filters." darkMode={darkMode} />
        </>}
      </AdminPanel>
    </View>
  );
}

function QueuePreview({ items, loading, empty, darkMode }: {
  items: { id: string; title: string; meta: string }[];
  loading: boolean;
  empty: string;
  darkMode: boolean;
}) {
  if (loading || items.length === 0) return <AdminMessage darkMode={darkMode}>{loading ? "Loading…" : empty}</AdminMessage>;
  return items.map((item) => (
    <View key={item.id} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
      <Text numberOfLines={1} style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{item.title}</Text>
      <Text numberOfLines={2} style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{item.meta}</Text>
    </View>
  ));
}

function QueueState({ page, empty, darkMode }: {
  page: { results: readonly unknown[]; status: string; loadMore: (count: number) => void };
  empty: string;
  darkMode: boolean;
}) {
  return (
    <>
      {page.status === "Exhausted" && page.results.length === 0 && <AdminMessage darkMode={darkMode}>{empty}</AdminMessage>}
      {page.status === "CanLoadMore" && page.results.length === 0 && <AdminMeta darkMode={darkMode}>Load more to continue looking for matches.</AdminMeta>}
      <AdminPagination status={page.status} onLoad={() => page.loadMore(12)} darkMode={darkMode} />
    </>
  );
}

function SecurityCase({ item, onOpenProfile, darkMode }: {
  item: SecurityRow;
  onOpenProfile: (profileId: Id<"profiles">) => void;
  darkMode: boolean;
}) {
  return (
    <View style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
      <View style={inboxStyles.rowHeading}>
        <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{item.profileName}</Text>
        <Text style={[styles.draftPill, darkMode && styles.plansDarkDraftPill, item.unreviewed && styles.warningPill]}>{item.unreviewed ? "Needs review" : "Reviewed"}</Text>
      </View>
      <AdminMeta darkMode={darkMode}>{item.profileEmail || "No account email"}{item.suspendedAt ? " · Suspended" : ""}</AdminMeta>
      <Text style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>{adminLabel(item.eventType)} · {adminDate(item.createdAt)}</Text>
      {!!item.details && <AdminMeta darkMode={darkMode}>{item.details}</AdminMeta>}
      {!!item.securityReviewedAt && <AdminMeta darkMode={darkMode}>Last review {adminDate(item.securityReviewedAt)}</AdminMeta>}
      <AppButton label="View profile" variant="secondary" style={inboxStyles.back} onPress={() => onOpenProfile(item.profileId)} />
    </View>
  );
}

function FeedbackItem({ item, darkMode, onStatus, onOpenProfile }: {
  item: FeedbackRow;
  darkMode: boolean;
  onStatus: (message: string) => void;
  onOpenProfile: (id: Id<"profiles">) => void;
}) {
  const primaryAction = item.status === "new" ? "reviewed" : item.status === "reviewed" ? "actioned" : "new";
  const updateStatus = useMutation(api.insights.markFeedbackStatus);
  const saveNote = useMutation(api.insights.saveAdminFeedbackNote);
  const [working, setWorking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(item.adminNote ?? "");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!editing) setNote(item.adminNote ?? "");
  }, [item.adminNote, editing]);

  async function save(status?: Doc<"feedback">["status"]) {
    if (working) return;
    onStatus("");
    setWorking(true);
    setNotice("");
    try {
      const changed = status
        ? await updateStatus({ feedbackId: item._id, status })
        : await saveNote({ feedbackId: item._id, note });
      if (!changed) {
        setNotice("This feedback item is no longer available.");
        return;
      }
      setEditing(false);
      if (status) onStatus(`${adminLabel(item.category)} · ${adminDate(item.createdAt)} moved to ${adminLabel(status)}.`);
      else setNotice("Internal note saved.");
    } catch {
      setNotice("Could not save feedback changes. Try again.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <View style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
      <View style={inboxStyles.rowHeading}>
        <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{adminLabel(item.category)}</Text>
        <Text style={[styles.draftPill, darkMode && styles.plansDarkDraftPill]}>{adminLabel(item.status)}</Text>
      </View>
      <AdminMeta darkMode={darkMode}>{adminDate(item.createdAt)}{item.tab ? ` · ${adminLabel(item.tab)}` : ""}</AdminMeta>
      {!!item.device && <AdminMeta darkMode={darkMode}>{item.device}</AdminMeta>}
      <Text selectable style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>{item.message}</Text>
      {!editing && !!item.adminNote && <AdminMeta darkMode={darkMode}>Internal note · {item.adminNote}</AdminMeta>}
      {editing && (
        <TextInput
          accessibilityLabel="Internal feedback note"
          placeholder="Decision, follow-up, or issue link"
          placeholderTextColor={darkMode ? "#b8aea0" : colors.muted}
          value={note}
          onChangeText={setNote}
          multiline
          editable={!working}
          maxLength={1000}
          style={[styles.input, styles.adminReviewInput, darkMode && styles.accountDarkInput]}
        />
      )}
      <View style={inboxStyles.actions}>
        {!editing && feedbackStatuses.map(([value, label]) => value !== "all" && value !== item.status && (
          <AppButton key={value} label={value === "new" ? "Reopen" : `Mark ${label.toLowerCase()}`} style={inboxStyles.feedbackAction} variant={value === primaryAction ? "primary" : "secondary"} disabled={working} onPress={() => void save(value)} />
        ))}
        {editing ? <>
          <AppButton label={working ? "Saving…" : "Save note"} disabled={working} onPress={() => void save()} />
          <AppButton label="Cancel edit" variant="secondary" disabled={working} onPress={() => setEditing(false)} />
        </> : <>
          <AppButton style={inboxStyles.feedbackAction} label={item.adminNote ? "Edit internal note" : "Add internal note"} variant="secondary" disabled={working} onPress={() => { setNotice(""); setEditing(true); }} />
          <AppButton style={inboxStyles.feedbackAction} label="View profile" variant="secondary" disabled={working} onPress={() => onOpenProfile(item.profileId)} />
        </>}
      </View>
      {!!notice && <AdminMessage darkMode={darkMode}>{notice}</AdminMessage>}
    </View>
  );
}

const inboxStyles = StyleSheet.create({
  stack: { gap: 12 },
  tile: { flexDirection: "row", alignItems: "center", minHeight: 56, gap: 10, borderRadius: 12, paddingHorizontal: 12, backgroundColor: colors.soft },
  metricValue: { fontSize: 24, fontWeight: "700", color: colors.ink },
  previews: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  stackedPreviews: { flexDirection: "column", alignItems: "stretch" },
  preview: { flex: 1, minWidth: 0 },
  rowHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 6 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: 8 },
  feedbackAction: { flexBasis: 132, flexGrow: 1, paddingHorizontal: 6 },
  back: { alignSelf: "flex-start" }
});
