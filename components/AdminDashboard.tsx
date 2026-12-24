import { AdminSeasonPreview } from "./AdminSeasonPreview";
import type { SeasonalPreferences } from "@/data/seasons";
import { memo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle, type TextStyle } from "react-native";
import type { Id } from "@/convex/_generated/dataModel";
import { styles } from "@/components/appStyles";
import { AdminChoices, AdminMessage } from "@/components/AdminControls";
import { AdminInbox, type AdminQueue } from "@/components/AdminInbox";
import { AdminInsights } from "@/components/AdminInsights";
import { AdminSystem } from "@/components/AdminSystem";
import { AdminUsers } from "@/components/AdminUsers";
import { AppButton } from "@/components/ui";

export type AdminStats = {
  journalAdoptionAvailable?: boolean;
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
  recentEvents: {
    _id: string;
    eventType: string;
    book?: string;
    methodId?: string;
    tab?: string;
    createdAt: number;
  }[];
};

export type MetricComponent = (props: { value: number; label: string; compact?: boolean; style?: StyleProp<ViewStyle>; valueStyle?: StyleProp<TextStyle>; labelStyle?: StyleProp<TextStyle>; labelLines?: number }) => ReactNode;

const sections = [["inbox", "Inbox"], ["users", "Users"], ["insights", "Insights"], ["system", "System"]] as const;
type Section = typeof sections[number][0];

export const AdminDashboard = memo(function AdminDashboard({
  today, seasonPrefs, adminStats, loading, selectedProfileId, onSelectProfile, onOpenAccount,
  readScroll, restoreScroll, now, compactLayout, phoneLayout, darkMode, MetricComponent
}: {
  today: string;
  seasonPrefs: SeasonalPreferences;
  adminStats: AdminStats | null;
  loading: boolean;
  selectedProfileId: Id<"profiles"> | null;
  onSelectProfile: (profile: Id<"profiles"> | null) => void;
  onOpenAccount: () => void;
  readScroll: () => number;
  restoreScroll: (y: number) => void;
  now: number;
  compactLayout: boolean;
  phoneLayout: boolean;
  darkMode: boolean;
  MetricComponent: MetricComponent;
}) {
  const [section, setSection] = useState<Section>("inbox");
  const [queue, setQueue] = useState<AdminQueue | null>(null);
  const [profileOrigin, setProfileOrigin] = useState<"users" | "inbox">("users");
  const profileReturnScroll = useRef(0);

  function changeSection(next: Section) {
    if (next === section) return;
    setSection(next);
    onSelectProfile(null);
    setProfileOrigin("users");
    if (next === "inbox" && profileOrigin !== "inbox") setQueue(null);
    restoreScroll(0);
  }

  function changeQueue(next: AdminQueue | null) {
    setQueue(next);
    restoreScroll(0);
  }

  function openProfile(id: Id<"profiles">, origin: "users" | "inbox") {
    if (!selectedProfileId) profileReturnScroll.current = readScroll();
    if (!selectedProfileId || origin === "inbox") setProfileOrigin(origin);
    if (origin === "inbox") setSection("users");
    onSelectProfile(id);
    if (compactLayout || origin === "inbox") restoreScroll(0);
  }

  function closeProfile() {
    onSelectProfile(null);
    if (profileOrigin === "inbox") setSection("inbox");
    if (compactLayout || profileOrigin === "inbox") restoreScroll(profileReturnScroll.current);
    setProfileOrigin("users");
  }

  return (
    <View style={[dashboardStyles.root, darkMode && styles.accountDarkLayout]}>
      <Text accessibilityRole="header" style={[styles.title, darkMode && styles.accountDarkTitle]}>Admin</Text>
      {loading && !adminStats ? <AdminMessage darkMode={darkMode}>Loading admin…</AdminMessage> : !adminStats ? (
        <>
          <AdminMessage darkMode={darkMode}>Sign in with an administrator account to access Admin.</AdminMessage>
          <AppButton label="Open account" onPress={onOpenAccount} />
        </>
      ) : (
        <>
          <AdminChoices choices={sections} value={section} onChange={changeSection} darkMode={darkMode} tabs />
          <View style={section !== "inbox" && dashboardStyles.hidden}>
            <AdminInbox visible={section === "inbox" || profileOrigin === "inbox"} queue={queue} onQueueChange={changeQueue}
              onOpenProfile={(id) => openProfile(id, "inbox")} compactLayout={compactLayout} darkMode={darkMode} />
          </View>
          <AdminUsers visible={section === "users"} selected={selectedProfileId}
            onSelect={(id) => openProfile(id, "users")} onBack={closeProfile}
            backLabel={profileOrigin === "inbox" ? "Back to queue" : compactLayout ? "Back to users" : "Close profile"}
            now={now} compactLayout={compactLayout} phoneLayout={phoneLayout} darkMode={darkMode} MetricComponent={MetricComponent} />
          {section === "insights" && <AdminInsights stats={adminStats} now={now} compactLayout={compactLayout} darkMode={darkMode} />}
          {section === "system" && <AdminSeasonPreview today={today} preferences={seasonPrefs} darkMode={darkMode} />}
          {section === "system" && <AdminSystem stats={adminStats} darkMode={darkMode} phoneLayout={phoneLayout} />}
        </>
      )}
    </View>
  );
});

const dashboardStyles = StyleSheet.create({
  root: { gap: 12 },
  hidden: { display: "none" }
});
