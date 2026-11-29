import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { styles } from "@/components/appStyles";
import { AdminChoices, AdminMessage, AdminMeta, AdminPanel } from "@/components/AdminControls";
import type { AdminStats } from "@/components/AdminDashboard";
import { useRefreshingValue } from "@/components/useRefreshingValue";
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

function formatDay(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
}

const insightStyles = StyleSheet.create({
  stack: { gap: 12 },
  trendGrid: { flexDirection: "row", gap: 10 },
  stackedTrends: { flexDirection: "column", alignItems: "stretch" },
  trend: { flex: 1, minWidth: 0 },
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
