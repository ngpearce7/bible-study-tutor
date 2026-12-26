import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { styles } from "@/components/appStyles";
import { AdminChoices, AdminMessage, AdminMeta, AdminPanel, adminDate } from "@/components/AdminControls";
import type { AdminStats } from "@/components/AdminDashboard";
import { useRefreshingValue } from "@/components/useRefreshingValue";
import { journalPercent, journalTrends, type JournalPeriod } from "@/data/journalTrends";
import { colors } from "@/components/ui";

type TrendRow = { day: string; activeProfiles: number; completedStudies: number; planDays: number };
const periods = [["7", "7 days"], ["30", "30 days"]] as const;
const trends = [
  { key: "activeProfiles", label: "Active profiles", unit: "Distinct profiles each day" },
  { key: "completedStudies", label: "Completed studies", unit: "Tracked completions each day" },
  { key: "planDays", label: "Reading-plan progress", unit: "Tracked plan days completed each day" }
] as const;

export function AdminInsights({ stats, now, compactLayout, darkMode }: {
  stats: AdminStats;
  now: number;
  compactLayout: boolean;
  darkMode: boolean;
}) {
  const [period, setPeriod] = useState<typeof periods[number][0]>("7");
  const guests = useQuery(api.insights.adminGuestActivity, {});
  const queriedTrends = useQuery(api.insights.adminTrends, { days: period === "7" ? 7 : 30, now });
  const data = useRefreshingValue(period, queriedTrends);
  const funnel = stats.publicFunnel;
  const breakdowns = [
    ["Books bookmarked", stats.topBookmarked, "7-day cutoff"],
    ["Books saved to memory", stats.topMemory, "7-day cutoff"],
    ["Top study methods", stats.topMethods, "7-day cutoff"],
    ["Bible search scope", stats.topSearches, "7-day cutoff"],
    ["App shares by source", stats.shareSources, "7-day cutoff"],
    ["Public SEO pages", stats.topPublicPages, "7-day cutoff"],
    ["Public CTA actions", stats.topPublicCtas, "7-day cutoff"],
    ["Public event breakdown", stats.publicEventBreakdown, "7-day cutoff"],
    ["Activity breakdown", stats.eventBreakdown, "7-day cutoff"],
    ["Feedback categories", stats.feedbackByCategory, "Latest 50 feedback items"],
    ["Feedback status", stats.feedbackByStatus, "Latest 50 feedback items"]
  ] as const;

  return (
    <View style={insightStyles.stack}>
      <AdminPanel title="Activity trends" darkMode={darkMode} action={<AdminChoices choices={periods} value={period} onChange={setPeriod} darkMode={darkMode} />}>
        <AdminMeta darkMode={darkMode}>Calendar days in UTC, including today.</AdminMeta>
        {!data ? <AdminMessage darkMode={darkMode}>{data === undefined ? "Loading trends…" : "Trends are unavailable."}</AdminMessage> : (
          <View style={[insightStyles.trendGrid, compactLayout && insightStyles.stackedTrends]}>
            {trends.map(({ key, label, unit }) => (
              <TrendChart
                key={key}
                rows={data.rows}
                field={key}
                label={label}
                unit={unit}
                sampled={key === "activeProfiles" ? data.activeProfilesSampled : data.usageSampled}
                darkMode={darkMode}
              />
            ))}
          </View>
        )}
      </AdminPanel>

      {stats.journalAdoptionAvailable && <JournalAdoption now={now} darkMode={darkMode} compact={compactLayout} />}

      <AdminPanel title="Public conversion funnel" darkMode={darkMode}>
        <AdminMeta darkMode={darkMode}>Last 7 days · Distinct tracked sessions per stage · Up to 5,000 recent events</AdminMeta>
        <CountList items={[
          { label: "Public page views", count: funnel?.views ?? 0 },
          { label: "CTA actions", count: funnel?.ctaActions ?? 0 },
          { label: "Account starts", count: funnel?.accountStarts ?? 0 },
          { label: "Studies completed", count: funnel?.studies ?? 0 }
        ]} darkMode={darkMode} />
        <AdminMeta darkMode={darkMode}>View to CTA {funnel?.views ? `${funnel.viewToCtaPercent}%` : "—"} · CTA to completed study {funnel?.ctaActions ? `${funnel.ctaToStudyPercent}%` : "—"}</AdminMeta>
      </AdminPanel>

      <AdminPanel title="Guest activity" darkMode={darkMode}>
        {guests ? <>
          <AdminMeta darkMode={darkMode}>{guests.sampled ? "Newest " : "All "}{guests.total} guest profiles · By creation date</AdminMeta>
          <CountList items={[
            { label: "Saved content or plans", count: guests.saved },
            { label: "Recorded activity only", count: guests.activityOnly },
            { label: "No saved content or recorded activity", count: guests.empty }
          ]} darkMode={darkMode} />
          <AdminMeta darkMode={darkMode}>Visits alone don’t count. Device-only progress and expired activity may be missing. These counts don’t determine cleanup.</AdminMeta>
        </> : <AdminMeta darkMode={darkMode}>{guests === undefined ? "Loading guest activity…" : "Guest activity unavailable."}</AdminMeta>}
      </AdminPanel>

      <AdminPanel title="Account & activity counts" darkMode={darkMode}>
        <CountList items={[
          { label: "Signed-in profiles · latest 2,000 profiles", count: stats.totals.signedInProfiles },
          { label: "Guest profiles · latest 2,000 profiles", count: stats.totals.localProfiles },
          { label: "Suspended profiles · latest 2,000 profiles", count: stats.totals.suspendedProfiles ?? 0 },
          { label: "Profiles with studies · up to 2,000 study summaries", count: stats.totals.profilesWithStudies },
          { label: "App shares · 7-day cutoff", count: stats.totals.appShares },
          { label: "Public page views · 7-day cutoff", count: stats.totals.publicPageViews7d ?? 0 },
          { label: "Public actions · 7-day cutoff", count: stats.totals.publicConversions7d ?? 0 },
          { label: "Recent activity events · latest 500", count: stats.totals.events }
        ]} darkMode={darkMode} />
      </AdminPanel>

      <View style={[insightStyles.breakdowns, compactLayout && insightStyles.stackedTrends]}>
        {breakdowns.map(([title, items, window]) => (
          <View key={title} style={compactLayout ? undefined : insightStyles.breakdown}>
            <AdminPanel title={title} darkMode={darkMode}>
              <AdminMeta darkMode={darkMode}>{window}{window === "7-day cutoff" ? " · up to 5,000 daily aggregate records" : ""}</AdminMeta>
              <CountList items={items || []} darkMode={darkMode} />
            </AdminPanel>
          </View>
        ))}
      </View>
    </View>
  );
}

const journalPeriods = [...periods, ["12m", "12 months"]] as const;

function JournalAdoption({ now, darkMode, compact }: { now: number; darkMode: boolean; compact: boolean }) {
  const data = useQuery(api.insights.journalAdoption, {});
  const refresh = useMutation(api.insights.refreshJournalAdoption);
  const [period, setPeriod] = useState<JournalPeriod>("30");
  const [selected, select] = useState("");
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    setError(false);
    void refresh({}).catch(() => setError(true));
  }, [refresh, attempt]);
  const rows = data?.rows ?? [];
  const latest = [...rows].reverse().find(row => row.snapshot);
  const counts = latest?.snapshot;
  const { points, totals } = journalTrends(rows, now, period);
  const focused = points.find(row => row.day === selected) ?? points[points.length - 1];
  const scanning = data?.scanningSince !== undefined && now - data.scanningSince < 600000;
  const monthly = period === "12m";
  const label = (day: string) => monthly ? day.slice(0, 7) : formatDay(day);
  const rate = (enabled: number, accounts: number) => accounts ? journalPercent(enabled, accounts) : "No accounts";
  const column = [styles.adminFeedbackItem, insightStyles.journalColumn, darkMode && styles.accountDarkInsetBox, !compact && insightStyles.trend];
  const heading = [insightStyles.journalHeading, darkMode && styles.accountDarkTitle];
  const separator = [insightStyles.separator, darkMode && insightStyles.darkSeparator];
  const metrics = counts ? [
    ["Registered accounts", counts.accounts],
    ["Encryption enabled", counts.enabled],
    ["Setup incomplete", counts.pending],
    ["Encryption off", counts.accounts - counts.enabled - counts.pending],
    ["Password-linked unlock", counts.passwordLinked],
    ["Writing sync on", counts.writingSync]
  ] as const : [];
  return (
    <AdminPanel title="Journal encryption" darkMode={darkMode} action={
      <Pressable accessibilityRole="button" disabled={scanning} onPress={() => retry(n => n + 1)} hitSlop={8}>
        <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{scanning ? "Updating…" : "Refresh"}</Text>
      </Pressable>
    }>
      {error && <AdminMessage darkMode={darkMode}>Couldn’t update counts. Try refreshing again.</AdminMessage>}
      {!counts ? <AdminMessage darkMode={darkMode}>{data === null ? "Statistics unavailable." : scanning || !data ? "Counting registered accounts…" : "Waiting for the first snapshot."}</AdminMessage> : <>
        <AdminMeta darkMode={darkMode}>Registered accounts only · Updated {adminDate(latest.capturedAt)}</AdminMeta>
        <View style={[insightStyles.journalGrid, compact && insightStyles.stackedTrends]}>
          <View style={column}>
            <Text accessibilityRole="header" style={heading}>{counts.accounts ? rate(counts.enabled, counts.accounts) + " encrypted" : "No registered accounts"}</Text>
            <View style={[insightStyles.meter, darkMode && insightStyles.darkMeter]}>
              <View style={[insightStyles.fill, darkMode && insightStyles.darkBar, { width: `${100 * counts.enabled / Math.max(1, counts.accounts)}%` }]} />
            </View>
            <View>
              {metrics.map(([name, value], index) => (
                <View key={name} style={[insightStyles.statRow, index > 0 && separator]}>
                  <Text style={[insightStyles.statName, darkMode && styles.accountDarkText]}>{name}</Text>
                  <Text style={[insightStyles.statNumber, darkMode && styles.accountDarkTitle]}>{value.toLocaleString()}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={column}>
            <Text accessibilityRole="header" style={heading}>Adoption over time</Text>
            <AdminChoices tabs choices={journalPeriods} value={period} onChange={next => { setPeriod(next); select(""); }} darkMode={darkMode} />
            <View style={insightStyles.snapshot}>
              <AdminMeta darkMode={darkMode}>{monthly ? "Last snapshot each month" : "Daily snapshots"} · UTC</AdminMeta>
              {focused?.snapshot && <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>
                {formatSnapshotDate(focused.day)} · {rate(focused.snapshot.enabled, focused.snapshot.accounts)} ({focused.snapshot.enabled} of {focused.snapshot.accounts})
              </Text>}
              {points.length > 1 ? <>
                <View style={[insightStyles.chart, darkMode && insightStyles.darkChart]}>
                  {points.map(({ day, snapshot }) => {
                    const { enabled, accounts } = snapshot!;
                    const active = day === focused.day;
                    return <Pressable key={day} accessibilityRole="button" accessibilityState={{ selected: active }}
                      accessibilityLabel={day + ", " + enabled + " of " + accounts + " encrypted"} onPress={() => select(day)}
                      style={[insightStyles.barSlot, { height: 60 }]}>
                      <View style={[insightStyles.bar, darkMode && insightStyles.darkBar, {
                        height: Math.max(2, 56 * enabled / Math.max(1, accounts)), opacity: active ? 1 : 0.55
                      }]} />
                    </Pressable>;
                  })}
                </View>
                <View style={insightStyles.axis}>
                  <AdminMeta darkMode={darkMode}>{label(points[0].day)}</AdminMeta>
                  <AdminMeta darkMode={darkMode}>{label(points[points.length - 1].day)}</AdminMeta>
                </View>
              </> : <AdminMeta darkMode={darkMode}>The chart appears after two {monthly ? "months" : "days"} of snapshots.</AdminMeta>}
            </View>
            <View style={[separator, insightStyles.changes]}>
              <AdminMeta darkMode={darkMode}>Changes during the selected period</AdminMeta>
              <Text style={[insightStyles.changeText, darkMode && styles.accountDarkText]}>
                {totals.activations} turned on · {totals.deactivations} turned off
              </Text>
              <AdminMeta darkMode={darkMode}>{totals.signups
                ? totals.signupActivations + " of " + totals.signups + " new accounts enabled encryption on signup day (" + journalPercent(totals.signupActivations, totals.signups) + ")."
                : "No new accounts recorded in this period."}</AdminMeta>
            </View>
          </View>
        </View>
        <AdminMeta darkMode={darkMode}>Tracking since {formatSnapshotDate(rows[0].day)} UTC. Each switch counts as a change. Signup adoption counts each account once.</AdminMeta>
      </>}
    </AdminPanel>
  );
}

function TrendChart({ rows, field, label, unit, sampled, darkMode }: {
  rows: TrendRow[];
  field: "activeProfiles" | "completedStudies" | "planDays";
  label: string;
  unit: string;
  sampled: boolean;
  darkMode: boolean;
}) {
  const maximum = Math.max(1, ...rows.map((row) => row[field]));
  const first = rows[0];
  const last = rows[rows.length - 1];
  return (
    <View style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox, insightStyles.trend]}>
      <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{label}</Text>
      <AdminMeta darkMode={darkMode}>{unit} · {sampled ? "Sampled at 5,000 records" : "Within tracking limit"}</AdminMeta>
      {!!last && <Text style={[insightStyles.latest, darkMode && styles.accountDarkTitle]}>{last[field]} <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>today</Text></Text>}
      <View accessible accessibilityLabel={`${label}. ${rows.map((row) => `${formatDay(row.day)}: ${row[field]}`).join(", ")}`} style={[insightStyles.chart, darkMode && insightStyles.darkChart]}>
        {rows.map((row) => (
          <View key={row.day} style={insightStyles.barSlot}>
            <View style={[insightStyles.bar, darkMode && insightStyles.darkBar, { height: row[field] ? Math.max(2, 56 * row[field] / maximum) : 1, opacity: row[field] ? 1 : 0.35 }]} />
          </View>
        ))}
      </View>
      {first && last && (
        <View style={insightStyles.axis}>
          <AdminMeta darkMode={darkMode}>{formatDay(first.day)}</AdminMeta>
          <AdminMeta darkMode={darkMode}>{formatDay(last.day)}</AdminMeta>
        </View>
      )}
    </View>
  );
}

function CountList({ items, darkMode }: { items: { label: string; count: number }[]; darkMode: boolean }) {
  if (items.length === 0) return <AdminMessage darkMode={darkMode}>No data recorded in this window.</AdminMessage>;
  return items.map((item) => (
    <View key={item.label} style={[styles.adminCountRow, darkMode && styles.accountDarkInsetBox]}>
      <Text style={[styles.adminCountLabel, insightStyles.countLabel, darkMode && styles.accountDarkText]}>{item.label}</Text>
      <Text style={[styles.readerBookmarkCount, darkMode && styles.memoryDarkCountPill]}>{item.count}</Text>
    </View>
  ));
}

function formatSnapshotDate(day: string) {
  return new Date(day + "T00:00:00Z").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function formatDay(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
}

const insightStyles = StyleSheet.create({
  stack: { gap: 12 },
  trendGrid: { flexDirection: "row", gap: 10 },
  stackedTrends: { flexDirection: "column", alignItems: "stretch" },
  trend: { flex: 1, minWidth: 0 },
  journalGrid: { flexDirection: "row", gap: 16 },
  journalColumn: { padding: 16, gap: 12 },
  journalHeading: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: colors.ink },
  meter: { height: 6, backgroundColor: colors.sage, borderRadius: 3, overflow: "hidden" },
  darkMeter: { backgroundColor: "#514638" },
  fill: { height: 6, backgroundColor: colors.blue, borderRadius: 3 },
  separator: { borderTopWidth: 1, borderTopColor: colors.line },
  darkSeparator: { borderTopColor: "#514638" },
  statRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  statName: { flex: 1, minWidth: 0, fontSize: 13, lineHeight: 18, color: colors.muted, fontWeight: "600" },
  statNumber: { color: colors.ink, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] },
  snapshot: { gap: 6 },
  changes: { marginTop: "auto", paddingTop: 12, gap: 6 },
  changeText: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  latest: { color: colors.ink, fontSize: 21, fontWeight: "700" },
  chart: { flexDirection: "row", alignItems: "flex-end", height: 60, gap: 2, marginTop: "auto", borderBottomWidth: 1, borderBottomColor: colors.line },
  darkChart: { borderBottomColor: "#514638" },
  barSlot: { flex: 1, justifyContent: "flex-end" },
  bar: { backgroundColor: colors.coral, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  darkBar: { backgroundColor: "#d4a768" },
  axis: { flexDirection: "row", justifyContent: "space-between" },
  breakdowns: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: 12 },
  breakdown: { flexGrow: 1, flexBasis: "30%" },
  countLabel: { flex: 1, minWidth: 0 }
});
