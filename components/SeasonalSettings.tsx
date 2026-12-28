import { useState, type KeyboardEvent } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { AccountSection } from "./AccountSection";
import { styles } from "./appStyles";
import { seasonalKeys, seasonForDay, type SeasonalKey, type SeasonalPreferences } from "@/data/seasons";

const labels: Record<SeasonalKey, string> = {
  seasonalThemes: "Seasonal themes",
  seasonalReadingSuggestions: "Seasonal reading suggestions",
  seasonalMemorySuggestions: "Memory verse suggestions",
  seasonalMemoryPanel: "Seasonal memory collections",
  seasonalNotifications: "Seasonal notifications"
};

export function SeasonalSettings({ today, preferences, dark, save }: {
  today: string;
  preferences: SeasonalPreferences;
  dark: boolean;
  save: (key: SeasonalKey, value: boolean) => Promise<unknown>;
}) {
  const [pending, setPending] = useState<SeasonalKey>();
  const [failed, setFailed] = useState(false);
  const { season } = seasonForDay(today, preferences);
  const mode = preferences.seasonalThemes ? "Automatic" : "Standard";
  async function toggle(key: SeasonalKey) {
    setPending(key);
    setFailed(false);
    try {
      await save(key, !preferences[key]);
    } catch {
      setFailed(true);
    } finally {
      setPending(undefined);
    }
  }
  const muted = [styles.helpIntro, dark && styles.accountDarkMutedText];
  return (
    <AccountSection title="Seasonal preferences" icon="calendar-outline" dark={dark}
      summary={`${season?.label ?? "Outside a season"} · ${mode} theme`}>
      <Text style={muted}>Choose what you’d like during Advent, Christmas, Holy Week and Easter. Dates follow the Western calendar and your local time.</Text>
      <Text style={muted}>Automatic themes add colour and artwork to Home. Choose reading and memory suggestions independently.</Text>
      {seasonalKeys.map(key => (
        <Pressable key={key} accessibilityRole="switch" accessibilityLabel={labels[key]} aria-checked={preferences[key]} aria-disabled={!!pending}
          accessibilityState={{ checked: preferences[key], disabled: !!pending }}
          disabled={!!pending} onPress={() => toggle(key)}
          {...(Platform.OS === "web" && {
            // React Native Web handles Enter for switches, but reserves Space for buttons.
            onKeyDown: (event: KeyboardEvent) => {
              if (event.key !== " " && event.key !== "Spacebar") return;
              event.preventDefault();
              if (!event.repeat && !pending) void toggle(key);
            }
          })}
          style={[styles.aiOptionCard, styles.accountOptionCard, dark && styles.accountDarkOptionCard]}>
          <View style={styles.aiOptionCopy}>
            <Text style={[styles.aiOptionTitle, dark && styles.accountDarkTitle]}>{labels[key]}</Text>
            {key === "seasonalMemoryPanel" && <Text style={muted}>Show the year-round panel in Memory and allow seasonal Memory links on Home. Hiding it keeps your saved verses and collections.</Text>}
            {key === "seasonalNotifications" && <Text style={muted}>Show one in-app notice per season when you open or return to the app. No emails or device alerts.</Text>}
          </View>
          <Text style={[styles.aiOptionTitle, dark && styles.accountDarkTitle]}>
            {pending === key ? "Saving…" : key === "seasonalThemes" ? mode : preferences[key] ? "On" : "Off"}
          </Text>
        </Pressable>
      ))}
      {failed && <Text accessibilityRole="alert" style={muted}>Couldn’t save your preference. Please try again.</Text>}
    </AccountSection>
  );
}
