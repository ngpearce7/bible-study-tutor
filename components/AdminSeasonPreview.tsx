import { useState } from "react";
import { SeasonalNoticeCard } from "./SeasonalNotice";
import { homeSeason, SeasonalFeature } from "./SeasonalHome";
import hero from "../assets/home-hero.jpg";
import { webMedia } from "@/data/webMedia";
import { Image, Text, View } from "react-native";
import { seasonCalendar, seasonForDay, type Season, type SeasonalPreferences } from "@/data/seasons";
import { AdminChoices, AdminMessage, AdminPanel } from "./AdminControls";
import { styles } from "./appStyles";

type Preview = Season | "today" | "standard";

export function AdminSeasonPreview({ today, preferences, darkMode }: {
  today: string;
  preferences: SeasonalPreferences;
  darkMode: boolean;
}) {
  const [preview, setPreview] = useState<Preview>("today");
  const year = Number(today.slice(0, 4));
  const calendar = seasonCalendar(year);
  const day = preview === "today" ? today : preview === "standard" ? `${year}-07-01` : calendar[preview].start;
  const current = homeSeason(day, preferences, darkMode);
  const { season, theme, reading, memory, notifications } = seasonForDay(day, preferences);
  return (
    <AdminPanel title="Seasonal preview" darkMode={darkMode}>
      <AdminMessage darkMode={darkMode}>Preview {year} with your seasonal preferences. This affects only this panel and resets when you leave.</AdminMessage>
      <AdminChoices<Preview> darkMode={darkMode} value={preview} onChange={setPreview}
        choices={[["today", "Today"], ["standard", "Outside a season"],
          ...(Object.keys(calendar) as Season[]).map(key => [key, calendar[key].label] as const)]} />
      <Text accessibilityLiveRegion="polite" style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>
        {season ? `${season.label} · ${season.start} – ${season.end}` : `Outside a season · ${day}`}
      </Text>
      <AdminMessage darkMode={darkMode}>Theme · {theme} ({darkMode ? "dark" : "light"})</AdminMessage>
      {current?.palette && (
        <View style={[styles.homeHero, { minHeight: 100, padding: 18 }]}>
          <Image accessible={false} source={webMedia.hero ? { uri: webMedia.hero } : hero} resizeMode="cover" style={styles.homeHeroImage} />
          <View style={[styles.homeHeroOverlay, current.palette.overlay]} />
          <Text style={[styles.homeScriptureRef, current.palette.highlight]}>Bible Study Tutor</Text>
          <Text style={[styles.homeHeroText, { textAlign: "center" }]}>Deepen your understanding of God’s Word</Text>
        </View>
      )}
      <SeasonalFeature current={current} preview />
      <AdminMessage darkMode={darkMode}>Reading suggestions · {reading ? "On" : "Off"}{"\n"}Memory suggestions · {memory ? "On" : "Off"}{"\n"}Seasonal notifications · {notifications ? "Opted in" : "Off"}</AdminMessage>
      {season && <SeasonalNoticeCard season={season} dark={darkMode} />}
      <AdminMessage darkMode={darkMode}>Preview only. This sample does not mark a notice as seen.</AdminMessage>
    </AdminPanel>
  );
}
