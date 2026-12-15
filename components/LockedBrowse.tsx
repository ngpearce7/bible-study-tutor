import { useContext, useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { browseTabs, browseVerses, type BrowseChoices, type BrowseTab } from "@/data/journalAccess";
import { BIBLE_CHAPTER_COUNTS } from "@/data/bibleLibrary";
import { fetchBiblePlanReadingPassage, parseBsbPassageReference, type BiblePassage } from "@/data/biblePassage";
import type { StoredBibleTranslation } from "@/data/feedbackPreferences";
import { AppButton, UIThemeContext } from "./ui";
import { theme } from "./theme";

const labels = { bible: "Bible", memory: "Memory", accountability: "Community" };
const descriptions = { bible: "Read Scripture without saving history.", memory: "Show saved verse references and text.", accountability: "Show friend and circle names." };
function usePalette() {
  return useContext(UIThemeContext) ? theme.dark : theme.light;
}

export function BrowseSettings({ choices, synced, change, status, saving }: {
  choices: BrowseChoices; synced: boolean; change: (tab?: BrowseTab) => void; status: string; saving: boolean;
}) {
  const colors = usePalette();
  return <View style={{ gap: 8, paddingVertical: 14, maxWidth: 640, width: "100%", alignSelf: "center" }}>
    <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>Browse while locked</Text>
    <Text style={{ color: colors.muted, lineHeight: 21 }}>{synced ? "Changes sync automatically across signed-in browsers. Anyone using them can see the selected items." : "These choices apply only in this browser. Sync to replace the choices in your other signed-in browsers."} Journal, Study and private notes stay locked.</Text>
    {browseTabs.filter(tab => tab !== "accountability" || process.env.EXPO_PUBLIC_ENABLE_COMMUNITY_CIRCLES !== "false").map(tab => <Pressable key={tab} accessibilityRole="checkbox" accessibilityLabel={labels[tab]}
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

type Reading = { reference: string; translation: StoredBibleTranslation };
function Scripture({ reference, translation }: Reading) {
  const colors = usePalette();
  const [query, edit] = useState(reference);
  const [current, select] = useState(reference);
  const [passage, display] = useState<BiblePassage>();
  const [error, report] = useState("");
  const [attempt, retry] = useState(0);
  const parsed = parseBsbPassageReference(current);
  const count = parsed && BIBLE_CHAPTER_COUNTS[parsed.bookName === "Psalm" ? "Psalms" : parsed.bookName];
  function go(next: string) {
    if (!parseBsbPassageReference(next)) { report("Enter a book and chapter, such as John 3."); return; }
    edit(next); select(next); retry(n => n + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    display(undefined); report("");
    fetchBiblePlanReadingPassage(current, translation, controller.signal).then(value => {
      if (!controller.signal.aborted) display(value);
    }).catch(() => { if (!controller.signal.aborted) report("Couldn’t load that passage. Check the reference and try again."); });
    return () => controller.abort();
  }, [current, translation, attempt]);
  return <>
    <View style={{ flexDirection: "row", gap: 8 }}>
      <TextInput accessibilityLabel="Bible reference" value={query} onChangeText={edit} onSubmitEditing={() => go(query.trim())}
        maxLength={80} style={{ flex: 1, color: colors.ink, borderColor: colors.muted, borderWidth: 1, borderRadius: 10, padding: 10, fontSize: 16 }} />
      <AppButton label="Read" onPress={() => go(query.trim())} />
    </View>
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.ink }}>{error}</Text>}
    {parsed && !!count && <View style={{ flexDirection: "row", gap: 8 }}>
      <AppButton label="Previous" variant="secondary" disabled={parsed.chapter <= 1} onPress={() => go(parsed.bookName + " " + (parsed.chapter - 1))} />
      <AppButton label="Next" variant="secondary" disabled={parsed.chapter >= count} onPress={() => go(parsed.bookName + " " + (parsed.chapter + 1))} />
    </View>}
    {passage ? <>
      <Text style={{ fontWeight: "700", color: colors.ink }}>{passage.reference} · {passage.translation_name}</Text>
      <Text selectable style={{ fontSize: 18, lineHeight: 30, color: colors.ink }}>{passage.verses?.map(v => v.verse + " " + v.text.trim()).join(" ") || passage.text}</Text>
      <Text style={{ color: colors.muted }}>{passage.translation_note}</Text>
    </> : !error && <Text style={{ color: colors.muted }}>Loading Scripture…</Text>}
  </>;
}

function VerseList({ profile }: { profile: Id<"profiles"> }) {
  const colors = usePalette();
  const rows = useQuery(api.memory.list, { profileId: profile, limit: 500 });
  const [limit, more] = useState(20);
  if (!rows) return <Text style={{ color: colors.muted }}>Loading verses…</Text>;
  const verses = browseVerses(rows, profile);
  return <>
    {!verses.length && <Text style={{ color: colors.muted }}>No saved verses to show.</Text>}
    {verses.slice(0, limit).map((verse, i) => <View key={i} style={{ gap: 5 }}>
      <Text style={{ color: colors.ink, fontWeight: "700" }}>{verse.reference}</Text>
      <Text style={{ color: colors.ink, lineHeight: 23 }}>{verse.verseText}</Text>
    </View>)}
    {verses.length > limit && <AppButton label="Show more verses" variant="secondary" onPress={() => more(limit + 20)} />}
  </>;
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

export function LockedBrowse({ tab, profile, unlock, reference, translation }: Reading & {
  tab: BrowseTab; profile: Id<"profiles">; unlock: () => void;
}) {
  const colors = usePalette();
  return <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 18, gap: 16, width: "100%", maxWidth: 780, alignSelf: "center" }}>
    <Text accessibilityRole="header" style={{ fontSize: 23, fontWeight: "700", color: colors.ink }}>{labels[tab]}</Text>
    <Text style={{ color: colors.muted }}>Read only · Private writing is locked{tab === "bible" ? ". Reading history is paused." : "."}</Text>
    <AppButton label="Unlock for full access" variant="secondary" onPress={unlock} />
    {tab === "bible" ? <Scripture reference={reference} translation={translation} />
      : tab === "memory" ? <VerseList profile={profile} /> : <Connections profile={profile} />}
  </View>;
}
