import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { styles } from "@/components/appStyles";
import { AdminMessage, AdminMeta, AdminPagination, AdminPanel, AdminSelect, adminDate, adminLabel } from "@/components/AdminControls";
import type { AdminStats } from "@/components/AdminDashboard";
import { AppButton, colors } from "@/components/ui";

const auditActions = [
  ["all", "All actions"],
  ["account_deletion_queued", "Account deletion queued"],
  ["deletion_request_cancelled", "Deletion request cancelled"],
  ["profile_security_reviewed", "Security reviewed"],
  ["profile_suspended", "Profile suspended"],
  ["profile_restored", "Profile restored"],
  ["feedback_status_changed", "Feedback status changed"],
  ["feedback_note_updated", "Feedback note updated"],
  ["guest_cleanup_started", "Guest cleanup started"],
  ["guest_cleanup_finished", "Guest cleanup finished"],
  ["local_profiles_cleaned", "Legacy guest cleanup"]
] as const;

export function AdminSystem({ stats, darkMode, phoneLayout }: { stats: AdminStats; darkMode: boolean; phoneLayout: boolean }) {
  return (
    <View style={systemStyles.stack}>
      <AdminPanel title="Provider reliability" darkMode={darkMode}>
        <AdminReliability rows={stats.reliability} darkMode={darkMode} />
      </AdminPanel>
      <GuestMaintenance darkMode={darkMode} />
      <AuditHistory darkMode={darkMode} />
      <AdminPanel title="Recent app activity" darkMode={darkMode}>
        <AdminEventList events={stats.recentEvents} phoneLayout={phoneLayout} darkMode={darkMode} />
      </AdminPanel>
    </View>
  );
}

function GuestMaintenance({ darkMode }: { darkMode: boolean }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [notice, setNotice] = useState("");
  const preview = useQuery(api.insights.adminCleanupPreview, previewOpen ? {} : "skip");
  const history = usePaginatedQuery(api.insights.adminCleanupHistory, {}, { initialNumItems: 8 });
  const startCleanup = useMutation(api.insights.startAdminGuestCleanup);
  const running = history.results.some((run) => run.status === "running");

  async function confirmCleanup() {
    if (starting || running) return;
    setStarting(true);
    setNotice("");
    try {
      await startCleanup({});
      setPreviewOpen(false);
      setNotice("Cleanup started. You can leave this screen and return to check its progress.");
    } catch {
      setNotice("Could not start cleanup. Try again.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <AdminPanel title="Jobs & maintenance" darkMode={darkMode}>
      <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>Empty guest profiles</Text>
      <AdminMeta darkMode={darkMode}>Remove guest profiles with no saved work. The job checks profiles again before it removes them.</AdminMeta>
      {!previewOpen && (
        <AppButton
          label={running ? "Cleanup in progress" : "Preview guest cleanup"}
          variant="secondary"
          disabled={running || history.status === "LoadingFirstPage"}
          style={systemStyles.inline}
          onPress={() => { setNotice(""); setPreviewOpen(true); }}
        />
      )}
      {previewOpen && (
        <View style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>Cleanup preview</Text>
          {preview === undefined ? <AdminMessage darkMode={darkMode}>Checking guest profiles…</AdminMessage> : preview && (
            <>
              <AdminMeta darkMode={darkMode}>{preview.scanned} guest profiles checked · {preview.eligible} eligible · {preview.kept} kept</AdminMeta>
              <AdminMeta darkMode={darkMode}>{preview.limited
                ? "This preview is a sample. The cleanup will scan all guest profiles for eligible records."
                : "The cleanup will scan all guest profiles again before removing eligible records."}</AdminMeta>
            </>
          )}
          <View style={systemStyles.toolbar}>
            <AppButton label={starting ? "Starting…" : "Confirm guest cleanup"} disabled={!preview || starting || running || (!preview.limited && preview.eligible === 0)} onPress={() => void confirmCleanup()} />
            <AppButton label="Close preview" variant="secondary" disabled={starting} onPress={() => setPreviewOpen(false)} />
          </View>
        </View>
      )}
      {!!notice && <AdminMessage darkMode={darkMode}>{notice}</AdminMessage>}
      <Text accessibilityRole="header" style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>Cleanup history</Text>
      {history.results.map((run) => (
        <View key={run._id} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
          <View style={systemStyles.rowHeading}>
            <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{adminLabel(run.status)}</Text>
            <AdminMeta darkMode={darkMode}>{adminDate(run.createdAt)}</AdminMeta>
          </View>
          <AdminMeta darkMode={darkMode}>Started by {run.actorLabel}</AdminMeta>
          <AdminMeta darkMode={darkMode}>{run.scanned} checked · {run.queued} queued · {run.removed} removed · {run.kept} kept{run.pending ? ` · ${run.pending} still processing` : ""}{run.failed ? ` · ${run.failed} failed` : ""}</AdminMeta>
          {run.status === "failed" && <AdminMessage darkMode={darkMode}>The run ended with errors. Check the counts before starting another run.</AdminMessage>}
        </View>
      ))}
      {history.status === "Exhausted" && history.results.length === 0 && <AdminMessage darkMode={darkMode}>No cleanup runs recorded here yet.</AdminMessage>}
      <AdminPagination status={history.status} onLoad={() => history.loadMore(8)} darkMode={darkMode} />
    </AdminPanel>
  );
}

function AuditHistory({ darkMode }: { darkMode: boolean }) {
  const [action, setAction] = useState<typeof auditActions[number][0]>("all");
  const [from, setFrom] = useState("");
  const [through, setThrough] = useState("");
  const [applied, setApplied] = useState<{ from?: number; through?: number }>({});
  const [dateError, setDateError] = useState("");
  const history = usePaginatedQuery(api.insights.adminAuditPage,
    { ...applied, action: action === "all" ? undefined : action }, { initialNumItems: 12 }
  );

  function applyDates() {
    const start = parseDate(from);
    const end = parseDate(through, true);
    if (Number.isNaN(start) || Number.isNaN(end)) {
      setDateError("Use a valid date in YYYY-MM-DD format.");
      return;
    }
    if (start !== undefined && end !== undefined && start > end) {
      setDateError("The end date must be on or after the start date.");
      return;
    }
    setDateError("");
    setApplied({ from: start, through: end });
  }

  return (
    <AdminPanel title="Audit log" darkMode={darkMode}>
      <AdminSelect label="Action" choices={auditActions} value={action} onChange={setAction} darkMode={darkMode} />
      <AdminChooseDates
        from={from}
        through={through}
        onFrom={setFrom}
        onThrough={setThrough}
        onApply={applyDates}
        onClear={() => { setApplied({}); setDateError(""); setFrom(""); setThrough(""); }}
        darkMode={darkMode}
      />
      {!!dateError && <AdminMessage darkMode={darkMode}>{dateError}</AdminMessage>}
      {(applied.from !== undefined || applied.through !== undefined) && <AdminMeta darkMode={darkMode}>
        {applied.from !== undefined ? `From ${new Date(applied.from).toLocaleDateString()}` : "Any start date"} · {applied.through !== undefined ? `Through ${new Date(applied.through).toLocaleDateString()}` : "Any end date"}
      </AdminMeta>}
      {history.results.map((entry) => (
        <View key={entry._id} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
          <View style={systemStyles.rowHeading}>
            <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{adminLabel(entry.action)}</Text>
            <AdminMeta darkMode={darkMode}>{adminDate(entry.createdAt)}</AdminMeta>
          </View>
          <Text style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>By {entry.actorLabel}</Text>
          {!!entry.targetLabel && <AdminMeta darkMode={darkMode}>Target · {entry.targetLabel}</AdminMeta>}
          {!!entry.details && <AdminMeta darkMode={darkMode}>{entry.details}</AdminMeta>}
        </View>
      ))}
      {history.status === "Exhausted" && history.results.length === 0 && <AdminMessage darkMode={darkMode}>No audit entries match these filters.</AdminMessage>}
      <AdminPagination status={history.status} onLoad={() => history.loadMore(12)} darkMode={darkMode} />
    </AdminPanel>
  );
}

function AdminReliability({ rows, darkMode }: { rows: AdminStats["reliability"]; darkMode: boolean }) {
  if (!rows?.totalRequests7d && !rows?.clientErrors7d) return <AdminMessage darkMode={darkMode}>No reliability data recorded in this window.</AdminMessage>;
  return (
    <>
      <AdminMeta darkMode={darkMode}>7-day cutoff · {rows.totalRequests7d} provider requests · {rows.errors7d} failures · {rows.clientErrors7d} client errors</AdminMeta>
      <AdminMeta darkMode={darkMode}>Latency percentiles use histogram bucket estimates.</AdminMeta>
      {rows.providers.map((row) => (
        <View key={`${row.provider}-${row.operation}`} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{row.provider} · {adminLabel(row.operation)}</Text>
          <AdminMeta darkMode={darkMode}>{row.requests} requests · {row.successRate}% success · p50 ≤ {row.p50Ms} ms · p95 ≤ {row.p95Ms} ms</AdminMeta>
        </View>
      ))}
    </>
  );
}

function AdminEventList({ events, phoneLayout, darkMode }: { events: AdminStats["recentEvents"]; phoneLayout: boolean; darkMode: boolean }) {
  const [expanded, setExpanded] = useState(false);
  if (!events.length) return <AdminMessage darkMode={darkMode}>No recent activity yet.</AdminMessage>;
  const rows = phoneLayout && !expanded ? events.slice(0, 4) : events;
  return (
    <>
      {rows.map((item) => (
        <View key={item._id} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{adminLabel(item.eventType)}</Text>
          <AdminMeta darkMode={darkMode}>{[adminDate(item.createdAt), item.book, item.methodId, item.tab && adminLabel(item.tab)].filter(Boolean).join(" · ")}</AdminMeta>
        </View>
      ))}
      {phoneLayout && events.length > 4 && <AppButton label={expanded ? "Show fewer events" : "Show all recent events"} variant="secondary" onPress={() => setExpanded((current) => !current)} />}
    </>
  );
}

function AdminChooseDates({ from, through, onFrom, onThrough, onApply, onClear, darkMode }: {
  from: string;
  through: string;
  onFrom: (value: string) => void;
  onThrough: (value: string) => void;
  onApply: () => void;
  onClear: () => void;
  darkMode: boolean;
}) {
  return (
    <View style={systemStyles.stack}>
      <View style={systemStyles.toolbar}>
        {([["Start date", from, onFrom], ["End date", through, onThrough]] as const).map(([label, value, setter]) => (
          <View key={label} style={systemStyles.dateField}>
            <AdminMeta darkMode={darkMode}>{label}</AdminMeta>
            <TextInput
              accessibilityLabel={`${label}, YYYY-MM-DD`}
              value={value}
              onChangeText={setter}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={darkMode ? "#b8aea0" : colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={10}
              onSubmitEditing={onApply}
              style={[styles.input, darkMode && styles.accountDarkInput]}
            />
          </View>
        ))}
      </View>
      <View style={systemStyles.toolbar}>
        <AppButton label="Apply dates" variant="secondary" onPress={onApply} />
        <AppButton label="Clear dates" variant="secondary" onPress={onClear} />
      </View>
    </View>
  );
}

function parseDate(text: string, endOfDay = false) {
  const input = text.trim();
  if (!input) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) return NaN;
  const [year, month, day] = input.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return NaN;
  if (endOfDay) date.setHours(23, 59, 59, 999);
  return date.getTime();
}

const systemStyles = StyleSheet.create({
  stack: { gap: 12 },
  toolbar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  rowHeading: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 },
  inline: { alignSelf: "flex-start" },
  dateField: { flex: 1, minWidth: 130, gap: 4 }
});
