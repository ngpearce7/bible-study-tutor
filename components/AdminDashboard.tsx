import Ionicons from "@expo/vector-icons/Ionicons";
import { memo, useEffect, useMemo, useState, type ReactNode } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppButton, Card, Eyebrow, colors } from "@/components/ui";

export type AdminStats = {
  totals: {
    profiles: number;
    signedInProfiles: number;
    localProfiles: number;
    activeProfiles7d: number;
    profilesWithStudies: number;
    events: number;
    publicEvents?: number;
    publicPageViews7d?: number;
    publicConversions7d?: number;
    feedback: number;
    newFeedback: number;
    appShares: number;
    pendingDeletionRequests: number;
    securityEvents24h?: number;
    securityEvents7d?: number;
    suspendedProfiles?: number;
  };
  topBookmarked: { label: string; count: number }[];
  topMemory: { label: string; count: number }[];
  topMethods: { label: string; count: number }[];
  topSearches: { label: string; count: number }[];
  shareSources: { label: string; count: number }[];
  publicFunnel?: { views: number; ctaActions: number; accountStarts: number; studies: number; viewToCtaPercent: number; ctaToStudyPercent: number };
  reliability?: {
    totalRequests7d: number;
    errors7d: number;
    clientErrors7d: number;
    providers: { provider: string; operation: string; requests: number; successRate: number; p50Ms: number; p95Ms: number }[];
  };
  eventBreakdown: { label: string; count: number }[];
  publicEventBreakdown?: { label: string; count: number }[];
  topPublicPages?: { label: string; count: number }[];
  topPublicCtas?: { label: string; count: number }[];
  feedbackByCategory: { label: string; count: number }[];
  feedbackByStatus: { label: string; count: number }[];
  securityByType?: { label: string; count: number }[];
  securityEvents: {
    _id: string;
    eventType: string;
    profileId: string;
    profileName?: string;
    profileEmail?: string;
    suspendedAt?: number;
    details?: string;
    createdAt: number;
  }[];
  recentEvents: {
    _id: string;
    eventType: string;
    book?: string;
    methodId?: string;
    tab?: string;
    createdAt: number;
  }[];
  recentPublicEvents?: {
    _id: string;
    eventType: string;
    pagePath?: string;
    source?: string;
    ctaTarget?: string;
    methodId?: string;
    createdAt: number;
  }[];
  recentFeedback: any[];
  deletionRequests: any[];
};

type MetricComponent = (props: { value: number; label: string; compact?: boolean; style?: any; valueStyle?: any; labelStyle?: any; labelLines?: number }) => ReactNode;

const SUSPENSION_REASONS = [
  "Suspicious write burst",
  "Spam-like feedback",
  "Community misuse",
  "Admin review pending",
  "Other admin concern"
];

export const AdminDashboard = memo(function AdminDashboard({
  adminStats,
  adminUsers,
  adminUsersCanLoadMore,
  adminUsersStatus,
  onAdminAccountFilterChange,
  adminUserDetail,
  adminAuditLog,
  adminMaintenanceStatus,
  cleanupArmed,
  cleanupBusy,
  onCancelCleanup,
  pendingConfirmId,
  selectedProfileId,
  compactLayout,
  phoneLayout,
  darkMode,
  styles,
  MetricComponent,
  onApproveDeletion,
  onCancelDeletion,
  onCleanupLocalProfiles,
  onMarkFeedbackStatus,
  onLoadMoreAdminUsers,
  onOpenAccount,
  onSelectProfile,
  onMarkSecurityReviewed,
  onSetProfileSuspension
}: {
  adminStats: AdminStats | null;
  adminUsers: any[];
  adminUsersCanLoadMore: boolean;
  adminUsersStatus: string;
  onAdminAccountFilterChange: (filter: "signedIn" | "local" | undefined) => void;
  adminUserDetail: any;
  adminAuditLog: any[];
  adminMaintenanceStatus: string;
  cleanupArmed: boolean;
  cleanupBusy: boolean;
  onCancelCleanup: () => void;
  pendingConfirmId: string;
  selectedProfileId: any;
  compactLayout: boolean;
  phoneLayout: boolean;
  darkMode: boolean;
  styles: any;
  MetricComponent: MetricComponent;
  onApproveDeletion: (requestId: any) => void;
  onCancelDeletion: (requestId: any) => void;
  onCleanupLocalProfiles: () => void;
  onMarkFeedbackStatus: (args: { feedbackId: any; status: "new" | "reviewed" | "actioned" | "ignored" }) => Promise<unknown>;
  onLoadMoreAdminUsers: () => void;
  onOpenAccount: () => void;
  onSelectProfile: (profileId: any) => void;
  onMarkSecurityReviewed: (args: { profileId: any; note?: string }) => void;
  onSetProfileSuspension: (args: { profileId: any; suspended: boolean; reason?: string }) => void;
}) {
  const [activeSection, setActiveSection] = useState<"overview" | "users" | "insights" | "system">("overview");
  const [feedbackFilter, setFeedbackFilter] = useState<"new" | "all" | "reviewed" | "actioned" | "ignored">("new");
  const { results: feedbackResults, status: feedbackPageStatus, loadMore: loadMoreFeedback } = usePaginatedQuery(
    api.insights.adminFeedbackPage,
    adminStats && activeSection === "overview" ? { status: feedbackFilter === "all" ? undefined : feedbackFilter } : "skip",
    { initialNumItems: 12 }
  );
  if (!adminStats) {
    return (
      <View style={darkMode && styles.accountDarkLayout}>
        <Eyebrow>Administrator</Eyebrow>
        <Text style={[styles.title, darkMode && styles.accountDarkTitle]}>Admin insights</Text>
        <Text style={[styles.titleSupport, darkMode && styles.accountDarkMutedText]}>Sign in with an administrator account to view app insights.</Text>
        <AppButton label="Open account" onPress={onOpenAccount} />
      </View>
    );
  }

  return (
    <View style={darkMode && styles.accountDarkLayout}>
      <Eyebrow>Administrator</Eyebrow>
      <Text style={[styles.title, darkMode && styles.accountDarkTitle]}>Admin insights</Text>
      <Text style={[styles.titleSupport, darkMode && styles.accountDarkMutedText]}>A privacy-safe view of app activity, feedback, conversion health, and reliability.</Text>

      <View style={styles.feedbackCategoryRow}>
        {(["overview", "users", "insights", "system"] as const).map((section) => (
          <Pressable
            key={section}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeSection === section }}
            onPress={() => setActiveSection(section)}
            style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip, activeSection === section && styles.activeFeedbackCategoryChip]}
          >
            <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText, activeSection === section && styles.activeFeedbackCategoryText]}>{section.charAt(0).toUpperCase() + section.slice(1)}</Text>
          </Pressable>
        ))}
      </View>

      {(activeSection === "overview" || activeSection === "insights") && <View style={[styles.adminDashboardGrid, phoneLayout && styles.phoneAdminDashboardGrid]}>
        {activeSection === "overview" && <>
        <MetricComponent value={adminStats.totals.activeProfiles7d} label="tracked active 7d" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.newFeedback} label={adminStats.totals.newFeedback > 100 ? "new feedback (100+)" : "new feedback"} labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.pendingDeletionRequests} label={adminStats.totals.pendingDeletionRequests >= 25 ? "deletion requests (25+)" : "deletion requests"} labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.securityEvents24h || 0} label="security 24h" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        </>}
        {activeSection === "insights" && <>
        <MetricComponent value={adminStats.totals.signedInProfiles} label="signed in (sample)" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.profilesWithStudies} label="with studies (sample)" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.appShares || 0} label="app shares" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.publicPageViews7d || 0} label="SEO views 7d" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.publicConversions7d || 0} label="SEO actions 7d" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.suspendedProfiles || 0} label="suspended (sample)" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.events} label="recent events (max 500)" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        <MetricComponent value={adminStats.totals.localProfiles} label="local/test (sample)" labelLines={2} style={[styles.adminDashboardMetric, darkMode && styles.accountDarkSection]} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={[styles.adminDashboardMetricLabel, darkMode && styles.accountDarkMutedText]} />
        </>}
      </View>}
      {activeSection === "overview" && <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>Active users are based on recent tracked events and may be undercounted when activity exceeds the event sample.</Text>}

      {activeSection === "overview" && <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>Needs attention</Text>}

      {activeSection === "overview" && adminStats.deletionRequests.length > 0 && <Card style={[styles.adminDashboardCard, styles.adminContainedAdminCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
        <View style={styles.feedbackHeader}>
          <Ionicons name="trash-outline" size={18} color={colors.coral} />
          <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>Account deletion requests</Text>
        </View>
        <Text style={[styles.helpIntro, styles.adminContainedText, darkMode && styles.accountDarkMutedText]}>{phoneLayout ? "Review genuine requests before approving." : "Approve only after you are confident the request is genuine. Approval removes the user's app data and connected sign-in records."}</Text>
        <AdminDeletionRequestList styles={styles} requests={adminStats.deletionRequests} pendingConfirmId={pendingConfirmId} onApprove={onApproveDeletion} onCancel={onCancelDeletion} phoneLayout={phoneLayout} darkMode={darkMode} />
      </Card>}

      {activeSection === "users" && <View style={[styles.adminSectionGrid, compactLayout && styles.stackedLayout, phoneLayout && styles.phoneAdminSectionGrid]}>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <View style={styles.feedbackHeader}>
            <Ionicons name="people-outline" size={18} color={colors.coral} />
            <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>User directory</Text>
          </View>
          <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>Stats totals saved activity; use Active 7d to find recently active profiles.</Text>
          <AdminUserDirectory onAccountFilterChange={onAdminAccountFilterChange} styles={styles} users={adminUsers} canLoadMore={adminUsersCanLoadMore} paginationStatus={adminUsersStatus} selectedProfileId={selectedProfileId} maintenanceStatus={adminMaintenanceStatus} cleanupArmed={cleanupArmed} cleanupBusy={cleanupBusy} onCancelCleanup={onCancelCleanup} onSelect={onSelectProfile} onLoadMore={onLoadMoreAdminUsers} onCleanupLocalProfiles={onCleanupLocalProfiles} onSetSuspension={onSetProfileSuspension} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <View style={styles.feedbackHeader}>
            <Ionicons name="person-circle-outline" size={18} color={colors.coral} />
            <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>User summary</Text>
          </View>
          <AdminUserDetail styles={styles} MetricComponent={MetricComponent} detail={adminUserDetail} onMarkSecurityReviewed={onMarkSecurityReviewed} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
      </View>}

      {activeSection === "system" && <Card style={[styles.adminDashboardCard, styles.adminContainedAdminCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
        <View style={styles.feedbackHeader}>
          <Ionicons name="receipt-outline" size={18} color={colors.coral} />
          <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>Admin audit log</Text>
        </View>
        <Text style={[styles.helpIntro, styles.adminContainedText, darkMode && styles.accountDarkMutedText]}>{phoneLayout ? "Recent sensitive admin actions." : "Tracks sensitive admin actions such as deletion approvals and feedback status changes."}</Text>
        <AdminAuditLog styles={styles} entries={adminAuditLog} phoneLayout={phoneLayout} darkMode={darkMode} />
      </Card>}

      {activeSection === "users" && <Card style={[styles.adminDashboardCard, styles.adminContainedAdminCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
        <View style={styles.feedbackHeader}>
          <Ionicons name="information-circle-outline" size={18} color={colors.coral} />
          <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>Profile context</Text>
        </View>
        <Text style={[styles.helpIntro, styles.adminContainedText, darkMode && styles.accountDarkMutedText]}>
          Profiles in this sample: {adminStats.totals.profiles} (latest 2,000). This includes local test and device-only profiles. These counts are useful for comparison within the sample, rather than as exact lifetime totals.
        </Text>
      </Card>}

      {activeSection === "insights" && <View style={[styles.adminSectionGrid, compactLayout && styles.stackedLayout, phoneLayout && styles.phoneAdminSectionGrid]}>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Books bookmarked" items={adminStats.topBookmarked} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Books saved to memory" items={adminStats.topMemory} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Top study methods" items={adminStats.topMethods} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Bible search scope" items={adminStats.topSearches} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="App shares" items={adminStats.shareSources || []} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
      </View>}

      {(activeSection === "insights" || activeSection === "system") && <View style={[styles.adminSectionGrid, compactLayout && styles.stackedLayout, phoneLayout && styles.phoneAdminSectionGrid]}>
        {activeSection === "insights" && <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>Anonymous public funnel · 7d</Text>
          <AdminCountList styles={styles} title="Distinct tracked sessions by stage" items={[
            { label: "Public page views", count: adminStats.publicFunnel?.views || 0 },
            { label: "CTA actions", count: adminStats.publicFunnel?.ctaActions || 0 },
            { label: "Account starts", count: adminStats.publicFunnel?.accountStarts || 0 },
            { label: "Studies completed", count: adminStats.publicFunnel?.studies || 0 }
          ]} phoneLayout={phoneLayout} darkMode={darkMode} />
          <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>View → CTA: {adminStats.publicFunnel?.viewToCtaPercent || 0}% · CTA → study: {adminStats.publicFunnel?.ctaToStudyPercent || 0}%</Text>
          <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>Based on available recent events; high traffic may exceed the sampled event limit.</Text>
        </Card>}
        {activeSection === "system" && <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>Provider reliability · 7d</Text>
          <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>{adminStats.reliability?.totalRequests7d || 0} requests · {adminStats.reliability?.errors7d || 0} failures · {adminStats.reliability?.clientErrors7d || 0} client errors</Text>
          <AdminReliabilityList styles={styles} rows={adminStats.reliability?.providers || []} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>}
      </View>}

      {activeSection === "insights" && <View style={[styles.adminSectionGrid, compactLayout && styles.stackedLayout, phoneLayout && styles.phoneAdminSectionGrid]}>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Public SEO pages" items={adminStats.topPublicPages || []} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Public CTA actions" items={adminStats.topPublicCtas || []} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Public event breakdown" items={adminStats.publicEventBreakdown || []} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
      </View>}

      {activeSection === "insights" && <View style={[styles.adminSectionGrid, compactLayout && styles.stackedLayout, phoneLayout && styles.phoneAdminSectionGrid]}>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Activity breakdown" items={adminStats.eventBreakdown} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
        <Card style={[styles.adminDashboardCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <AdminCountList styles={styles} title="Feedback categories" items={adminStats.feedbackByCategory} phoneLayout={phoneLayout} darkMode={darkMode} />
          <AdminCountList styles={styles} title="Feedback status" items={adminStats.feedbackByStatus} phoneLayout={phoneLayout} darkMode={darkMode} />
        </Card>
      </View>}

      {activeSection === "overview" && adminStats.totals.newFeedback === 0 && adminStats.totals.pendingDeletionRequests === 0 && (adminStats.totals.securityEvents24h || 0) === 0 && (
        <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No new feedback, deletion requests, or security events need attention.</Text>
      )}
      {activeSection === "overview" && <View style={[styles.adminSectionGrid, compactLayout && styles.stackedLayout, phoneLayout && styles.phoneAdminSectionGrid]}>
        {(adminStats.totals.securityEvents24h || 0) > 0 && <Card style={[styles.adminDashboardCard, styles.adminContainedAdminCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
          <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>Security watch</Text>
          <AdminSecurityEvents
            styles={styles}
            events={adminStats.securityEvents || []}
            summary={{
              securityEvents24h: adminStats.totals.securityEvents24h || 0,
              securityEvents7d: adminStats.totals.securityEvents7d || 0,
              suspendedProfiles: adminStats.totals.suspendedProfiles || 0,
              securityByType: adminStats.securityByType || []
            }}
            onSelectProfile={onSelectProfile}
            onSetSuspension={onSetProfileSuspension}
            phoneLayout={phoneLayout}
            darkMode={darkMode}
          />
        </Card>}
      </View>}
      {activeSection === "system" && <Card style={[styles.adminDashboardCard, styles.adminContainedAdminCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
        <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>Recent activity</Text>
        <AdminEventList styles={styles} events={adminStats.recentEvents} phoneLayout={phoneLayout} darkMode={darkMode} />
      </Card>}
      {activeSection === "overview" && <Card style={[styles.adminDashboardCard, styles.adminContainedAdminCard, phoneLayout && styles.phoneAdminDashboardCard, darkMode && styles.accountDarkMainCard]}>
        <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>Feedback queue</Text>
        <View style={styles.feedbackCategoryRow}>
          {(["new", "all", "reviewed", "actioned", "ignored"] as const).map((status) => (
            <Pressable key={status} onPress={() => setFeedbackFilter(status)} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip, feedbackFilter === status && styles.activeFeedbackCategoryChip]}>
              <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText, feedbackFilter === status && styles.activeFeedbackCategoryText]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Text>
            </Pressable>
          ))}
        </View>
        <AdminFeedbackList styles={styles} feedback={feedbackResults || []} onMarkStatus={onMarkFeedbackStatus} phoneLayout={phoneLayout} darkMode={darkMode} />
        {feedbackPageStatus === "CanLoadMore" && <AppButton label="Load more feedback" variant="secondary" onPress={() => loadMoreFeedback(12)} />}
      </Card>}
    </View>
  );
});

function AdminCountList({ styles, title, items, phoneLayout = false, darkMode = false }: { styles: any; title: string; items?: { label: string; count: number }[]; phoneLayout?: boolean; darkMode?: boolean }) {
  const safeItems = Array.isArray(items) ? items : [];
  const visibleItems = phoneLayout ? safeItems.slice(0, 4) : safeItems;

  return (
    <View style={styles.adminCountList}>
      <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>{title}</Text>
      {safeItems.length === 0 ? (
        <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No data yet.</Text>
      ) : (
        visibleItems.map((item) => (
          <View key={item.label} style={[styles.adminCountRow, darkMode && styles.accountDarkInsetBox, phoneLayout && styles.phoneAdminCountRow]}>
            <Text numberOfLines={1} style={[styles.adminCountLabel, darkMode && styles.accountDarkText]}>{item.label}</Text>
            <Text style={[styles.readerBookmarkCount, darkMode && styles.memoryDarkCountPill]}>{item.count}</Text>
          </View>
        ))
      )}
      {phoneLayout && safeItems.length > visibleItems.length && <Text style={[styles.adminDirectorySummary, darkMode && styles.accountDarkMutedText]}>Showing top {visibleItems.length} of {safeItems.length}.</Text>}
    </View>
  );
}

function AdminReliabilityList({ styles, rows, phoneLayout = false, darkMode = false }: { styles: any; rows: NonNullable<AdminStats["reliability"]>["providers"]; phoneLayout?: boolean; darkMode?: boolean }) {
  const visibleRows = phoneLayout ? rows.slice(0, 4) : rows;
  if (!visibleRows.length) return <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No reliability data yet.</Text>;
  return (
    <View style={styles.adminCountList}>
      {visibleRows.map((row) => (
        <View key={`${row.provider}-${row.operation}`} style={[styles.adminCountRow, darkMode && styles.accountDarkInsetBox, phoneLayout && styles.phoneAdminCountRow]}>
          <View>
            <Text numberOfLines={1} style={[styles.adminCountLabel, darkMode && styles.accountDarkText]}>{row.provider} · {row.operation}</Text>
            <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{row.requests} requests · {row.successRate}% success</Text>
          </View>
          <Text style={[styles.readerBookmarkCount, darkMode && styles.memoryDarkCountPill]}>p50 ≤{row.p50Ms}ms · p95 ≤{row.p95Ms}ms</Text>
        </View>
      ))}
    </View>
  );
}

function AdminFeedbackList({ styles, feedback, onMarkStatus, phoneLayout = false, darkMode = false }: { styles: any; feedback: any[]; onMarkStatus: (args: { feedbackId: any; status: "new" | "reviewed" | "actioned" | "ignored" }) => Promise<unknown>; phoneLayout?: boolean; darkMode?: boolean }) {
  const [statusError, setStatusError] = useState("");
  if (feedback.length === 0) return <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No feedback yet.</Text>;

  return (
    <View style={styles.adminFeedbackList}>
      {feedback.map((item: any) => (
        <View key={item._id} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox, phoneLayout && styles.phoneAdminFeedbackItem]}>
          <View style={styles.journalHeader}>
            <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{item.category}</Text>
            <Text style={[styles.draftPill, darkMode && styles.plansDarkDraftPill]}>{item.status}</Text>
          </View>
          <Text style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>{item.message}</Text>
          <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{formatAdminDate(item.createdAt)}{item.tab ? ` · ${item.tab}` : ""}</Text>
          <View style={styles.feedbackCategoryRow}>
            {(["new", "reviewed", "actioned", "ignored"] as const).filter((status) => status !== item.status).map((status) => (
              <Pressable key={status} onPress={() => {
                setStatusError("");
                onMarkStatus({ feedbackId: item._id, status }).catch(() => setStatusError("Could not update feedback. Please try again."));
              }} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip]}>
                <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>{status}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      {!!statusError && <Text accessibilityLiveRegion="polite" style={[styles.saveStatus, darkMode && styles.accountDarkMutedText]}>{statusError}</Text>}
    </View>
  );
}

function AdminUserDirectory({
  onAccountFilterChange,
  styles,
  users,
  canLoadMore,
  paginationStatus,
  selectedProfileId,
  maintenanceStatus,
  cleanupArmed,
  cleanupBusy,
  onCancelCleanup,
  onSelect,
  onLoadMore,
  onCleanupLocalProfiles,
  onSetSuspension,
  phoneLayout = false,
  darkMode = false
}: {
  styles: any;
  users: any[];
  canLoadMore: boolean;
  paginationStatus: string;
  onAccountFilterChange: (filter: "signedIn" | "local" | undefined) => void;
  selectedProfileId: any;
  maintenanceStatus: string;
  cleanupArmed: boolean;
  cleanupBusy: boolean;
  onCancelCleanup: () => void;
  onSelect: (profileId: any) => void;
  onLoadMore: () => void;
  onCleanupLocalProfiles: () => void;
  onSetSuspension: (args: { profileId: any; suspended: boolean; reason?: string }) => void;
  phoneLayout?: boolean;
  darkMode?: boolean;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const searchQuery = searchTerm.trim();
  const searchedUsers = useQuery(api.insights.adminSearchUsers, searchQuery.length >= 2 ? { term: searchQuery } : "skip");
  const [filter, setFilter] = useState<"all" | "signedIn" | "local" | "active" | "deletion" | "suspended">("all");
  const [sortOrder, setSortOrder] = useState<"recent" | "oldest" | "name" | "newest" | "activity">("recent");
  const [visibleCount, setVisibleCount] = useState(15);
  const [pendingLoad, setPendingLoad] = useState<{ filter: string; loadedCount: number; matchCount: number; pages: number } | null>(null);
  const [loadMoreMessage, setLoadMoreMessage] = useState("");
  const [reasonProfileId, setReasonProfileId] = useState<any>(null);
  const [statsProfileId, setStatsProfileId] = useState<string | null>(null);
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const filteredUsers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const source = searchQuery.length >= 2 ? (searchedUsers || []) : users;
    return source.filter((user) => {
      const haystack = [
        user.displayName,
        user.email,
        user.signedIn ? "signed in account" : "local profile",
        user.deletionStatus,
        user.suspendedAt ? "suspended paused" : "",
        user.profileId
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const matchesSearch = !query || haystack.includes(query);
      const matchesFilter =
        filter === "all" ||
        (filter === "signedIn" && user.signedIn) ||
        (filter === "local" && !user.signedIn) ||
        (filter === "active" && user.lastActiveAt >= sevenDaysAgo) ||
        (filter === "deletion" && !!user.deletionStatus) ||
        (filter === "suspended" && !!user.suspendedAt);
      return matchesSearch && matchesFilter;
    });
  }, [filter, searchQuery, searchedUsers, sevenDaysAgo, users]);
  const sortedUsers = useMemo(() => [...filteredUsers].sort((a, b) => {
    const byName = String(a.displayName || "Bible student").localeCompare(String(b.displayName || "Bible student"), undefined, { sensitivity: "base", numeric: true });
    const activityTotal = (user: any) => ["studies", "plansFollowing", "planReadings", "chaptersRead", "memoryVerses", "memoryReviews", "bookmarks", "bibleNotes", "highlights", "customPlans", "checkins", "drafts", "feedback"].reduce((total, key) => total + (Number(user[key]) || 0), 0);
    const primary = sortOrder === "name" ? byName
      : sortOrder === "oldest" ? (a.lastActiveAt || 0) - (b.lastActiveAt || 0)
        : sortOrder === "newest" ? (b.createdAt || 0) - (a.createdAt || 0)
          : sortOrder === "activity" ? activityTotal(b) - activityTotal(a)
            : (b.lastActiveAt || 0) - (a.lastActiveAt || 0);
    return primary || byName || String(a.profileId).localeCompare(String(b.profileId));
  }), [filteredUsers, sortOrder]);
  const visibleUsers = sortedUsers.slice(0, visibleCount);

  useEffect(() => {
    setVisibleCount(15);
    setPendingLoad(null);
    setLoadMoreMessage("");
  }, [filter, searchTerm, sortOrder]);

  useEffect(() => {
    if (!pendingLoad || pendingLoad.filter !== filter || searchQuery.length >= 2) return;
    if (paginationStatus === "LoadingMore" || paginationStatus === "LoadingFirstPage") return;
    const foundAnotherMatch = filteredUsers.length > pendingLoad.matchCount;
    const reachedEnd = paginationStatus === "Exhausted" || paginationStatus === "Error";
    const reachedSearchLimit = pendingLoad.pages >= 8;
    if (foundAnotherMatch || reachedEnd || reachedSearchLimit) {
      if (foundAnotherMatch) setVisibleCount((count) => Math.max(count, Math.min(filteredUsers.length, pendingLoad.matchCount + 15)));
      else if (paginationStatus === "Error") setLoadMoreMessage("Could not load more users. Please try again.");
      else if (reachedSearchLimit && !reachedEnd) setLoadMoreMessage("No additional matches in the next several pages. Load more to keep looking.");
      else setLoadMoreMessage("No more matching users found.");
      setPendingLoad(null);
      return;
    }
    if (users.length > pendingLoad.loadedCount && canLoadMore) {
      setPendingLoad({ ...pendingLoad, loadedCount: users.length, pages: pendingLoad.pages + 1 });
      onLoadMore();
    }
  }, [canLoadMore, filter, filteredUsers.length, onLoadMore, paginationStatus, pendingLoad, searchQuery.length, users.length]);

  if (users.length === 0 && searchQuery.length < 2 && !maintenanceStatus && !cleanupBusy) return <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No users found yet.</Text>;

  return (
    <View style={styles.adminFeedbackList}>
      <View style={[styles.adminDirectoryTools, darkMode && styles.accountDarkInsetBox]}>
        <View style={[styles.adminDirectorySearchBox, darkMode && styles.accountDarkInput]}>
          <Ionicons name="search-outline" size={17} color={colors.coral} />
          <TextInput
            accessibilityLabel="Search users by name or email"
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholder="Search name or email"
            placeholderTextColor={darkMode ? "#8f8678" : undefined}
            style={[styles.adminDirectorySearchInput, darkMode && styles.accountDarkText]}
          />
          {!!searchTerm && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear user search" onPress={() => setSearchTerm("")} style={styles.clearSearchButton}>
              <Ionicons name="close-outline" size={17} color={darkMode ? "#bbb8b4" : colors.muted} />
            </Pressable>
          )}
        </View>
        <View style={styles.adminDirectoryFilterRow}>
          {[
            ["all", "All"],
            ["signedIn", "Signed in"],
            ["local", "Local/test"],
            ["active", "Active 7d"],
            ["deletion", "Deletion"],
            ["suspended", "Suspended"]
          ].map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => {
                setFilter(key as typeof filter);
                onAccountFilterChange(key === "signedIn" || key === "local" ? key : undefined);
              }}
              style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip, filter === key && styles.activeFeedbackCategoryChip]}
            >
              <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText, filter === key && styles.activeFeedbackCategoryText]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[styles.adminDirectorySummary, darkMode && styles.accountDarkMutedText]}>Sort users</Text>
        <View style={styles.adminDirectoryFilterRow}>
          {([
            ["recent", "Last active: newest"],
            ["oldest", "Last active: oldest"],
            ["name", "Name A–Z"],
            ["newest", "Newest accounts"],
            ["activity", "Most saved activity"]
          ] as const).map(([key, label]) => (
            <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: sortOrder === key }}
              onPress={() => setSortOrder(key)}
              style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip, sortOrder === key && styles.activeFeedbackCategoryChip]}>
              <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText, sortOrder === key && styles.activeFeedbackCategoryText]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {canLoadMore && searchQuery.length < 2 && <Text style={[styles.adminDirectorySummary, darkMode && styles.accountDarkMutedText]}>Sorting loaded users. Load more to include older profiles.</Text>}
        <Text style={[styles.adminDirectorySummary, darkMode && styles.accountDarkMutedText]}>
          {searchQuery.length >= 2
            ? searchedUsers === undefined ? "Searching all accounts…" : `Showing ${visibleUsers.length} of ${filteredUsers.length} matching accounts`
            : `Showing ${visibleUsers.length} matching users${canLoadMore ? " · more available" : ""}${paginationStatus === "LoadingFirstPage" ? " · loading…" : ""}`}
        </Text>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: cleanupBusy, busy: cleanupBusy }} disabled={cleanupBusy} onPress={onCleanupLocalProfiles} style={[styles.adminDirectoryShowMore, darkMode && styles.homeDarkResumeButton, cleanupBusy && { opacity: 0.6 }]}>
          <Ionicons name="sparkles-outline" size={16} color={darkMode ? "#d4a768" : colors.oliveDark} />
          <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>{cleanupBusy ? "Cleaning profiles…" : cleanupArmed ? "Confirm cleanup of all empty profiles" : "Clean all empty local/test profiles"}</Text>
        </Pressable>
        {cleanupArmed && !cleanupBusy && <Pressable accessibilityRole="button" onPress={onCancelCleanup} style={styles.adminDirectoryShowMore}><Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>Cancel cleanup</Text></Pressable>}
        {!!maintenanceStatus && (
          <View style={[styles.adminDirectoryTools, { backgroundColor: colors.soft }, darkMode && styles.accountDarkInsetBox]}>
            <Text accessibilityLiveRegion="polite" style={[styles.adminDirectorySummary, darkMode && styles.accountDarkText]}>{maintenanceStatus}</Text>
          </View>
        )}
      </View>

      {visibleUsers.length === 0 ? (
        <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No users match this search or filter.</Text>
      ) : visibleUsers.map((user) => {
        const activityStats: [string, number][] = [
          ["Completed studies", user.studies || 0],
          ["Plans followed", user.plansFollowing || 0],
          ["Plan days completed", user.planReadings || 0],
          ["Chapters marked read", user.chaptersRead || 0],
          ["Memory verses", user.memoryVerses || 0],
          ["Memory reviews", user.memoryReviews || 0],
          ["Bible bookmarks", user.bookmarks || 0],
          ["Bible notes", user.bibleNotes || 0],
          ["Verse highlights", user.highlights || 0],
          ["Custom plans", user.customPlans || 0],
          ["Encouragements", user.checkins || 0],
          ["Study drafts", user.drafts || 0],
          ["Feedback", user.feedback || 0]
        ];
        const activityTotal = activityStats.reduce((total, [, count]) => total + count, 0);
        const cappedStats = new Set(["Memory verses", "Verse highlights", "Encouragements", "Study drafts", "Feedback"]);
        const isCapped = (label: string, count: number) => cappedStats.has(label) && count >= (label === "Verse highlights" ? 100 : 500);
        const activityTotalLabel = `${activityTotal}${activityStats.some(([label, count]) => isCapped(label, count)) ? "+" : ""}`;
        return (
          <View
            key={user.profileId}
            style={[styles.adminUserRow, darkMode && styles.accountDarkInsetBox, selectedProfileId === user.profileId && styles.activeAdminUserRow, darkMode && selectedProfileId === user.profileId && styles.adminDarkActiveUserRow]}
          >
            <View style={[styles.adminUserRowTop, phoneLayout && styles.phoneAdminUserRow]}>
              <View style={styles.adminUserIdentity}>
                <Pressable accessibilityRole="button" accessibilityLabel={`View user summary for ${user.displayName || "Bible student"}`} onPress={() => onSelect(user.profileId)} style={styles.journalTitleBlock}>
                  <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{user.displayName || "Bible student"}</Text>
                  <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>
                    {user.email || (user.signedIn ? "Signed in" : "Local profile")} · Last active {formatAdminDate(user.lastActiveAt)}
                  </Text>
                  {!!user.suspendedAt && !!user.suspensionReason && (
                    <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{user.suspensionReason}</Text>
                  )}
                </Pressable>
                <View style={styles.adminUserStatusRow}>
                  <Text style={[styles.draftPill, darkMode && styles.plansDarkDraftPill]}>{user.signedIn ? "Account" : "Local"}</Text>
                  {!!user.emailVerified && <Text style={[styles.draftPill, styles.adminVerifiedPill, darkMode && styles.adminDarkVerifiedPill]}>Email verified</Text>}
                  {!!user.suspendedAt && <Text style={[styles.draftPill, styles.warningPill]}>Suspended</Text>}
                  {!!user.securityReviewedAt && <Text style={[styles.draftPill, darkMode && styles.plansDarkDraftPill]}>Reviewed</Text>}
                  {!!user.deletionStatus && <Text style={[styles.draftPill, styles.warningPill]}>Deletion</Text>}
                </View>
              </View>
              <View style={[styles.adminUserActions, phoneLayout && styles.phoneAdminUserActions]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    if (user.suspendedAt) {
                      setReasonProfileId(null);
                      onSetSuspension({ profileId: user.profileId, suspended: false });
                      return;
                    }
                    setReasonProfileId((current: any) => (current === user.profileId ? null : user.profileId));
                  }}
                  style={[styles.adminDirectoryShowMore, styles.adminSuspendButton, darkMode && styles.homeDarkResumeButton]}
                >
                  <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>{user.suspendedAt ? "Restore" : "Suspend"}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${statsProfileId === user.profileId ? "Hide" : "Show"} activity stats for ${user.displayName || "Bible student"}, ${activityTotalLabel} recorded activities`}
                  accessibilityState={{ expanded: statsProfileId === user.profileId }}
                  onPress={() => setStatsProfileId((current) => current === user.profileId ? null : user.profileId)}
                  style={[styles.adminDirectoryShowMore, styles.adminSuspendButton, darkMode && styles.homeDarkResumeButton]}
                >
                  <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>Stats</Text>
                  <Text style={[styles.adminStatsCountPill, darkMode && styles.adminDarkStatsCountPill]}>{activityTotalLabel}</Text>
                  <Ionicons name={statsProfileId === user.profileId ? "chevron-up-outline" : "chevron-down-outline"} size={14} color={darkMode ? "#d4a768" : colors.oliveDark} />
                </Pressable>
              </View>
            </View>
            {reasonProfileId === user.profileId && (
              <SuspensionReasonPicker
                styles={styles}
                darkMode={darkMode}
                onCancel={() => setReasonProfileId(null)}
                onChoose={(reason) => {
                  setReasonProfileId(null);
                  onSetSuspension({ profileId: user.profileId, suspended: true, reason });
                }}
              />
            )}
            {statsProfileId === user.profileId && (
              <View style={[styles.adminUserStats, { borderTopColor: darkMode ? "#4a3e31" : colors.line }]}>
                {activityStats.map(([label, count]) => (
                  <View key={label} style={[styles.adminUserStat, darkMode && styles.accountDarkInsetBox]}>
                    <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{isCapped(label, count) ? `${label === "Verse highlights" ? 100 : 500}+` : count}</Text>
                    <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{label}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}

      {(visibleCount < filteredUsers.length || (searchQuery.length < 2 && (canLoadMore || !!pendingLoad))) && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: !!pendingLoad, disabled: !!pendingLoad }}
          disabled={!!pendingLoad}
          onPress={() => {
            setLoadMoreMessage("");
            if (visibleCount < filteredUsers.length) setVisibleCount((count) => count + 15);
            else if (canLoadMore) {
              setPendingLoad({ filter, loadedCount: users.length, matchCount: filteredUsers.length, pages: 1 });
              onLoadMore();
            }
          }}
          style={[styles.adminDirectoryShowMore, darkMode && styles.homeDarkResumeButton]}
        >
          <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>{pendingLoad ? "Finding more users…" : "Load 15 more"}</Text>
          <Ionicons name="chevron-down-outline" size={16} color={darkMode ? "#d4a768" : colors.oliveDark} />
        </Pressable>
      )}
      {!!loadMoreMessage && <Text accessibilityLiveRegion="polite" style={[styles.adminDirectorySummary, darkMode && styles.accountDarkMutedText]}>{loadMoreMessage}</Text>}
    </View>
  );
}

function AdminUserDetail({ styles, MetricComponent, detail, onMarkSecurityReviewed, phoneLayout = false, darkMode = false }: { styles: any; MetricComponent: MetricComponent; detail: any; onMarkSecurityReviewed: (args: { profileId: any; note?: string }) => void; phoneLayout?: boolean; darkMode?: boolean }) {
  const [reviewToolsOpen, setReviewToolsOpen] = useState(false);
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    setReviewToolsOpen(false);
    setReviewNote(detail?.securityReviewNote || "");
  }, [detail?.profileId, detail?.securityReviewNote]);

  if (detail === undefined) return <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>Choose a user to see their summary.</Text>;
  if (!detail) return <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>Choose a user to see their summary.</Text>;
  const hasSecurityEvents = (detail.recentSecurityEvents || []).length > 0;

  return (
    <View style={styles.adminUserDetailBox}>
      <Text style={[styles.communityTitle, darkMode && styles.accountDarkTitle]}>{hasSecurityEvents ? "Review profile activity" : (detail.displayName || "Bible student")}</Text>
      {hasSecurityEvents && <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{detail.displayName || "Bible student"}</Text>}
      <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>{detail.email || (detail.signedIn ? "Signed-in account" : "Local profile")}</Text>
      <View style={[styles.adminMetricGrid, phoneLayout && styles.phoneAdminDetailMetricGrid]}>
        <MetricComponent value={detail.counts.studies} label="studies" compact={!phoneLayout} style={darkMode && styles.accountDarkInsetBox} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={darkMode && styles.accountDarkMutedText} />
        <MetricComponent value={detail.counts.memoryVerses} label="memory" compact={!phoneLayout} style={darkMode && styles.accountDarkInsetBox} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={darkMode && styles.accountDarkMutedText} />
        <MetricComponent value={detail.counts.checkins} label="encouragements" compact={!phoneLayout} style={darkMode && styles.accountDarkInsetBox} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={darkMode && styles.accountDarkMutedText} />
        <MetricComponent value={detail.counts.feedback} label="feedback" compact={!phoneLayout} style={darkMode && styles.accountDarkInsetBox} valueStyle={darkMode && styles.accountDarkTitle} labelStyle={darkMode && styles.accountDarkMutedText} />
      </View>
      <View style={styles.adminMapDetailList}>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Created</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>{formatAdminDate(detail.createdAt)}</Text>
        </View>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Last active</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>{formatAdminDate(detail.lastActiveAt)}</Text>
        </View>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Active sessions</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>{detail.activeSessions}</Text>
        </View>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Deletion</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>{detail.deletionStatus || "None"}</Text>
        </View>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Status</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>{detail.suspendedAt ? `Suspended · ${detail.suspensionReason || "Manual admin pause"}` : "Active"}</Text>
        </View>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Write volume</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>
            {detail.writeVolume?.lastHour ?? 0} last hour · {detail.writeVolume?.lastDay ?? 0} last day
          </Text>
        </View>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Blocked bursts</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>
            {detail.writeVolume?.blockedEvents ?? 0}{detail.writeVolume?.latestBlockedAt ? ` · Latest ${formatAdminDate(detail.writeVolume.latestBlockedAt)}` : ""}
          </Text>
        </View>
        <View style={[styles.adminMapDetailRow, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminMapDetailLabel, darkMode && styles.accountDarkMutedText]}>Security review</Text>
          <Text style={[styles.adminMapDetailValue, darkMode && styles.accountDarkText]}>
            {detail.securityReviewedAt ? `Reviewed · ${formatAdminDate(detail.securityReviewedAt)}` : "Not reviewed"}
          </Text>
        </View>
      </View>
      {hasSecurityEvents && (
        <View style={[styles.adminReviewBox, darkMode && styles.accountDarkInsetBox]}>
          <View style={styles.journalHeader}>
            <View style={styles.journalTitleBlock}>
              <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>Admin review</Text>
              <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>
                {detail.securityReviewedAt ? `Last reviewed ${formatAdminDate(detail.securityReviewedAt)}` : "Use this once you have checked the blocked activity."}
              </Text>
            </View>
            <Pressable onPress={() => setReviewToolsOpen((open) => !open)} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip]}>
              <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>{detail.securityReviewedAt ? "Update" : "Mark reviewed"}</Text>
            </Pressable>
          </View>
          {!!detail.securityReviewNote && !reviewToolsOpen && <Text style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>{detail.securityReviewNote}</Text>}
          {reviewToolsOpen && (
            <View style={styles.adminReviewForm}>
              <TextInput
                accessibilityLabel="Admin review note"
                value={reviewNote}
                onChangeText={setReviewNote}
                placeholder="Optional admin note"
                placeholderTextColor={darkMode ? "#8f867a" : colors.muted}
                multiline
                style={[styles.input, styles.adminReviewInput, darkMode && styles.accountDarkInput]}
              />
              <View style={styles.feedbackCategoryRow}>
                <Pressable
                  onPress={() => {
                    onMarkSecurityReviewed({ profileId: detail.profileId, note: reviewNote });
                    setReviewToolsOpen(false);
                  }}
                  style={[styles.feedbackCategoryChip, styles.activeFeedbackCategoryChip]}
                >
                  <Text style={[styles.feedbackCategoryText, styles.activeFeedbackCategoryText]}>Save reviewed</Text>
                </Pressable>
                <Pressable onPress={() => setReviewToolsOpen(false)} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip]}>
                  <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}
      {hasSecurityEvents && <AdminSecurityEventMiniList styles={styles} events={detail.recentSecurityEvents || []} darkMode={darkMode} />}
      <AdminMiniActivity styles={styles} title="Recent activity" items={detail.recentActivity || []} darkMode={darkMode} />
      <AdminMiniActivity styles={styles} title="Feedback history" items={detail.latestFeedback || []} darkMode={darkMode} />
    </View>
  );
}

function AdminSecurityEventMiniList({ styles, events, darkMode = false }: { styles: any; events: any[]; darkMode?: boolean }) {
  return (
    <View style={styles.adminMiniActivityBox}>
      <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>Recent security events</Text>
      {events.slice(0, 5).map((item) => (
        <View key={item._id} style={[styles.adminEventItem, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{securityEventTitle(item)}</Text>
          <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{formatAdminDate(item.createdAt)}</Text>
          <Text style={[styles.helpFaqAnswer, styles.adminAuditDetails, darkMode && styles.accountDarkText]}>{item.details || "Suspicious activity was blocked."}</Text>
        </View>
      ))}
    </View>
  );
}

function AdminMiniActivity({ styles, title, items, darkMode = false }: { styles: any; title: string; items: any[]; darkMode?: boolean }) {
  return (
    <View style={styles.adminMiniActivityBox}>
      <Text style={[styles.lastCheckinLabel, darkMode && styles.studyDarkAccentText]}>{title}</Text>
      {items.length === 0 ? (
        <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No recent items.</Text>
      ) : (
        items.map((item) => (
          <View key={item._id} style={[styles.adminEventItem, darkMode && styles.accountDarkInsetBox]}>
            <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{prettyAdminEvent(item.eventType || item.category || "Activity")}</Text>
            <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{formatAdminDate(item.createdAt)}{item.status ? ` · ${item.status}` : ""}{item.tab ? ` · ${item.tab}` : ""}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function AdminAuditLog({ styles, entries, phoneLayout = false, darkMode = false }: { styles: any; entries: any[]; phoneLayout?: boolean; darkMode?: boolean }) {
  if (entries.length === 0) return <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No admin actions logged yet.</Text>;
  const visibleEntries = phoneLayout ? entries.slice(0, 4) : entries;

  return (
    <View style={[styles.adminFeedbackList, styles.adminContainedList]}>
      {visibleEntries.map((entry) => (
        <View key={entry._id} style={[styles.adminEventItem, darkMode && styles.accountDarkInsetBox, phoneLayout && styles.phoneAdminEventItem]}>
          <View style={[styles.journalHeader, styles.adminAuditHeader]}>
            <View style={styles.adminAuditTitleBlock}>
              <Text style={[styles.helpFaqQuestion, styles.adminAuditTitle, darkMode && styles.accountDarkTitle]}>{prettyAdminEvent(entry.action)}</Text>
            </View>
            <Text style={[styles.adminEventMeta, styles.adminAuditDate, darkMode && styles.accountDarkMutedText]}>{formatAdminDate(entry.createdAt)}</Text>
          </View>
          <Text style={[styles.helpFaqAnswer, styles.adminAuditDetails, darkMode && styles.accountDarkText]}>{entry.details || "Admin action"}</Text>
          {!!entry.targetEmail && <Text style={[styles.adminEventMeta, styles.adminAuditDetails, darkMode && styles.accountDarkMutedText]}>{entry.targetEmail}</Text>}
        </View>
      ))}
      {phoneLayout && entries.length > visibleEntries.length && <Text style={[styles.adminDirectorySummary, darkMode && styles.accountDarkMutedText]}>Showing latest {visibleEntries.length} of {entries.length}.</Text>}
    </View>
  );
}

function AdminSecurityEvents({
  styles,
  events,
  summary,
  onSelectProfile,
  onSetSuspension,
  phoneLayout = false,
  darkMode = false
}: {
  styles: any;
  events: any[];
  summary: {
    securityEvents24h: number;
    securityEvents7d: number;
    suspendedProfiles: number;
    securityByType: { label: string; count: number }[];
  };
  onSelectProfile: (profileId: any) => void;
  onSetSuspension: (args: { profileId: any; suspended: boolean; reason?: string }) => void;
  phoneLayout?: boolean;
  darkMode?: boolean;
}) {
  const visibleEvents = phoneLayout ? events.slice(0, 4) : events.slice(0, 8);
  const [reasonProfileId, setReasonProfileId] = useState<any>(null);

  return (
    <View style={[styles.adminFeedbackList, styles.adminContainedList]}>
      <View style={[styles.securitySummaryGrid, phoneLayout && styles.phoneSecuritySummaryGrid]}>
        <SecuritySummaryTile styles={styles} label="Last 24h" value={summary.securityEvents24h} darkMode={darkMode} />
        <SecuritySummaryTile styles={styles} label="Last 7d" value={summary.securityEvents7d} darkMode={darkMode} />
        <SecuritySummaryTile styles={styles} label="Suspended" value={summary.suspendedProfiles} darkMode={darkMode} />
      </View>
      {summary.securityByType.length > 0 && (
        <View style={[styles.securityTypeBox, darkMode && styles.accountDarkInsetBox]}>
          <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>Blocked by type</Text>
          <View style={styles.securityTypeChipRow}>
            {summary.securityByType.slice(0, phoneLayout ? 4 : 6).map((item) => (
              <View key={item.label} style={[styles.securityTypeChip, darkMode && styles.helpDarkCategoryChip]}>
                <Text style={[styles.securityTypeChipText, darkMode && styles.homeDarkResumeButtonText]}>{item.label}</Text>
                <Text style={[styles.securityTypeChipCount, darkMode && styles.accountDarkTitle]}>{item.count}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
      {events.length === 0 && <Text style={[styles.helpIntro, styles.adminContainedText, darkMode && styles.accountDarkMutedText]}>No suspicious write bursts detected.</Text>}
      {visibleEvents.map((event) => (
        <View key={event._id} style={[styles.adminEventItem, darkMode && styles.accountDarkInsetBox, phoneLayout && styles.phoneAdminEventItem]}>
          <View style={[styles.journalHeader, styles.adminAuditHeader]}>
            <View style={styles.adminAuditTitleBlock}>
              <Text style={[styles.helpFaqQuestion, styles.adminAuditTitle, darkMode && styles.accountDarkTitle]}>{securityEventTitle(event)}</Text>
              <Text style={[styles.adminEventMeta, styles.adminAuditDetails, darkMode && styles.accountDarkMutedText]}>
                {event.profileName || "Unknown profile"}{event.profileEmail ? ` · ${event.profileEmail}` : ""}
              </Text>
              {!!event.securityReviewedAt && <Text style={[styles.adminEventMeta, styles.adminAuditDetails, darkMode && styles.accountDarkMutedText]}>Reviewed {formatAdminDate(event.securityReviewedAt)}</Text>}
            </View>
            <Text style={[styles.adminEventMeta, styles.adminAuditDate, darkMode && styles.accountDarkMutedText]}>{formatAdminDate(event.createdAt)}</Text>
          </View>
          <Text style={[styles.helpFaqAnswer, styles.adminAuditDetails, darkMode && styles.accountDarkText]}>{event.details || "Suspicious activity was blocked."}</Text>
          <View style={styles.feedbackCategoryRow}>
            <Pressable onPress={() => onSelectProfile(event.profileId)} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip]}>
              <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>View profile</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (event.suspendedAt) {
                  setReasonProfileId(null);
                  onSetSuspension({ profileId: event.profileId, suspended: false });
                  return;
                }
                setReasonProfileId((current: any) => (current === event.profileId ? null : event.profileId));
              }}
              style={[styles.feedbackCategoryChip, event.suspendedAt ? styles.activeFeedbackCategoryChip : styles.dangerActionChip, darkMode && styles.helpDarkCategoryChip]}
            >
              <Text style={[styles.feedbackCategoryText, event.suspendedAt ? styles.activeFeedbackCategoryText : styles.dangerActionText, darkMode && styles.homeDarkResumeButtonText]}>{event.suspendedAt ? "Restore" : "Suspend"}</Text>
            </Pressable>
          </View>
          {reasonProfileId === event.profileId && (
            <SuspensionReasonPicker
              styles={styles}
              darkMode={darkMode}
              onCancel={() => setReasonProfileId(null)}
              onChoose={(reason) => {
                setReasonProfileId(null);
                onSetSuspension({ profileId: event.profileId, suspended: true, reason });
              }}
            />
          )}
        </View>
      ))}
    </View>
  );
}

function AdminDeletionRequestList({ styles, requests, pendingConfirmId, onApprove, onCancel, phoneLayout = false, darkMode = false }: { styles: any; requests: any[]; pendingConfirmId: string; onApprove: (requestId: any) => void; onCancel: (requestId: any) => void; phoneLayout?: boolean; darkMode?: boolean }) {
  if (requests.length === 0) {
    return (
      <View style={[styles.adminFeedbackList, styles.adminContainedList]}>
        <Text style={[styles.helpIntro, styles.adminEmptyStateText, darkMode && styles.accountDarkMutedText]}>No pending deletion requests.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.adminFeedbackList, styles.adminContainedList]}>
      {requests.map((item: any) => (
        <View key={item._id} style={[styles.adminFeedbackItem, darkMode && styles.accountDarkInsetBox, phoneLayout && styles.phoneAdminFeedbackItem]}>
          <View style={styles.journalHeader}>
            <View style={styles.journalTitleBlock}>
              <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{item.displayName || "Bible student"}</Text>
              <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{item.email || "No account email"} · {formatAdminDate(item.requestedAt)}</Text>
            </View>
            <Text style={[styles.draftPill, darkMode && styles.plansDarkDraftPill]}>Pending</Text>
          </View>
          {!!item.note && <Text style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>{item.note}</Text>}
          <View style={styles.feedbackCategoryRow}>
            <Pressable onPress={() => onApprove(item._id)} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip, pendingConfirmId === item._id && styles.dangerActionChip]}>
              <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText, pendingConfirmId === item._id && styles.dangerActionText]}>
                {pendingConfirmId === item._id ? "Confirm delete" : "Approve deletion"}
              </Text>
            </Pressable>
            <Pressable onPress={() => onCancel(item._id)} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip]}>
              <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>Cancel request</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

function SecuritySummaryTile({ styles, label, value, darkMode = false }: { styles: any; label: string; value: number; darkMode?: boolean }) {
  return (
    <View style={[styles.securitySummaryTile, darkMode && styles.accountDarkInsetBox]}>
      <Text style={[styles.securitySummaryValue, darkMode && styles.accountDarkTitle]}>{value}</Text>
      <Text style={[styles.securitySummaryLabel, darkMode && styles.accountDarkMutedText]}>{label}</Text>
    </View>
  );
}

function SuspensionReasonPicker({ styles, onChoose, onCancel, darkMode = false }: { styles: any; onChoose: (reason: string) => void; onCancel: () => void; darkMode?: boolean }) {
  return (
    <View style={[styles.suspensionReasonBox, darkMode && styles.accountDarkInsetBox]}>
      <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>Choose suspension reason</Text>
      <View style={styles.suspensionReasonChipRow}>
        {SUSPENSION_REASONS.map((reason) => (
          <Pressable key={reason} onPress={() => onChoose(reason)} style={[styles.feedbackCategoryChip, styles.suspensionReasonChip, darkMode && styles.helpDarkCategoryChip]}>
            <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>{reason}</Text>
          </Pressable>
        ))}
        <Pressable onPress={onCancel} style={[styles.feedbackCategoryChip, darkMode && styles.helpDarkCategoryChip]}>
          <Text style={[styles.feedbackCategoryText, darkMode && styles.homeDarkResumeButtonText]}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

function AdminEventList({ styles, events, phoneLayout = false, darkMode = false }: { styles: any; events: AdminStats["recentEvents"]; phoneLayout?: boolean; darkMode?: boolean }) {
  if (events.length === 0) return <Text style={[styles.helpIntro, darkMode && styles.accountDarkMutedText]}>No recent activity yet.</Text>;
  const visibleEvents = phoneLayout ? events.slice(0, 4) : events;

  return (
    <View style={styles.adminFeedbackList}>
      {visibleEvents.map((event) => (
        <View key={event._id} style={[styles.adminEventItem, darkMode && styles.accountDarkInsetBox, phoneLayout && styles.phoneAdminEventItem]}>
          <View style={styles.journalHeader}>
            <Text style={[styles.helpFaqQuestion, darkMode && styles.accountDarkTitle]}>{prettyAdminEvent(event.eventType)}</Text>
            <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{formatAdminDate(event.createdAt)}</Text>
          </View>
          <Text style={[styles.helpFaqAnswer, darkMode && styles.accountDarkText]}>{event.book || event.methodId || event.tab || "App activity"}</Text>
        </View>
      ))}
      {phoneLayout && events.length > visibleEvents.length && <Text style={[styles.adminDirectorySummary, darkMode && styles.accountDarkMutedText]}>Showing latest {visibleEvents.length} of {events.length}.</Text>}
    </View>
  );
}

function prettyAdminEvent(eventType: string) {
  return eventType
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function securityEventTitle(event: any) {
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

function formatAdminDate(value?: number) {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
