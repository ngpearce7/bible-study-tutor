import { useContext } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { browseTabs, type BrowseChoices, type BrowseTab } from "@/data/journalAccess";
import { AppButton, UIThemeContext } from "./ui";
import { theme } from "./theme";

const labels = { bible: "Bible", memory: "Memory", accountability: "Community" };
const descriptions = { bible: "Read and save history, highlights, bookmarks and plan progress.", memory: "View and manage verses and collections. Practice progress is saved.", accountability: "Show friend and circle names." };
function usePalette() {
  return useContext(UIThemeContext) ? theme.dark : theme.light;
}

export function BrowseSettings({ choices, synced, change, status, saving }: {
  choices: BrowseChoices; synced: boolean; change: (tab?: BrowseTab) => void; status: string; saving: boolean;
}) {
  const colors = usePalette();
  return <View style={{ gap: 8, paddingVertical: 14, maxWidth: 640, width: "100%", alignSelf: "center" }}>
    <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>Browse while locked</Text>
    <Text style={{ color: colors.muted, lineHeight: 21 }}>{synced ? "These choices sync across signed-in devices." : "These choices apply to this device until you sync them."} Anyone using a signed-in device can use the features you allow there. Journal, Study and private notes stay locked.</Text>
    {browseTabs.filter(tab => tab !== "accountability" || (Platform.OS === "web" && process.env.EXPO_PUBLIC_ENABLE_COMMUNITY_CIRCLES !== "false")).map(tab => <Pressable key={tab} accessibilityRole="checkbox" accessibilityLabel={labels[tab]}
      accessibilityHint={descriptions[tab]} aria-checked={choices[tab]} accessibilityState={{ checked: choices[tab], disabled: saving }}
      disabled={saving} onPress={() => change(tab)}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54 }}>
      <Text style={{ width: 23, height: 23, textAlign: "center", lineHeight: 20, borderWidth: 1, borderRadius: 5,
        backgroundColor: choices[tab] ? theme.brand.navy : colors.surface, color: "white", borderColor: colors.muted }}>{choices[tab] ? "✓" : ""}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "600", color: colors.ink }}>{labels[tab]}</Text>
        <Text style={{ color: colors.muted }}>{descriptions[tab]}</Text>
      </View>
    </Pressable>)}
    {!synced && <AppButton label="Sync these choices across devices" disabled={saving} onPress={() => change()} />}
    {saving && <Text accessibilityLiveRegion="polite" style={{ color: colors.muted }}>Saving…</Text>}
    {!!status && <Text accessibilityLiveRegion="polite" style={{ color: colors.muted }}>{status}</Text>}
  </View>;
}

function Connections({ profile }: { profile: Id<"profiles"> }) {
  const colors = usePalette();
  const friends = useQuery(api.community.myFriends, { profileId: profile });
  const circles = useQuery(api.community.myCircles, { profileId: profile });
  return <>
    <Text style={{ color: colors.ink, fontWeight: "700" }}>Friends</Text>
    <Text style={{ color: colors.ink }}>{friends ? friends.filter(f => f.status === "accepted").map(f => f.name).join(", ") || "No friends yet." : "Loading…"}</Text>
    <Text style={{ color: colors.ink, fontWeight: "700" }}>Circles</Text>
    <Text style={{ color: colors.ink }}>{circles ? circles.map(c => c.name).join(", ") || "No circles yet." : "Loading…"}</Text>
  </>;
}

export function LockedBrowse({ profile, unlock }: {
  profile: Id<"profiles">; unlock: () => void;
}) {
  const colors = usePalette();
  return <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 18, gap: 16, width: "100%", maxWidth: 780, alignSelf: "center" }}>
    <Text accessibilityRole="header" style={{ fontSize: 23, fontWeight: "700", color: colors.ink }}>{labels.accountability}</Text>
    <Text style={{ color: colors.muted }}>Read only · Private writing is locked.</Text>
    <AppButton label="Unlock for full access" variant="secondary" onPress={unlock} />
    <Connections profile={profile} />
  </View>;
}
