import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Season } from "@/data/seasons";
import { memorySeasons } from "@/data/seasonalMemory";
import { loadSeasonalMemory, type MemoryTranslation } from "@/data/seasonalMemoryLoader";
import { AppButton } from "./ui";
import { theme } from "./theme";

type Saved = { reference: string; verseText: string; translationName: string; archivedAt?: number; collections?: string[] };
type Props = {
  dark: boolean;
  suggested?: Season;
  initial?: Season;
  translation: MemoryTranslation;
  verses?: Saved[];
  collections: { name: string }[];
  onOpen: (name: string) => void;
  onSave: (name: string, season: Season, passages: { reference: string; text: string }[]) => Promise<string>;
};

export function SeasonalMemory(props: Props) {
  const { dark, suggested, initial, translation } = props;
  const [open, setOpen] = useState(!!initial);
  const [choice, setChoice] = useState(initial);
  const [busy, setBusy] = useState(false);
  const selected = choice ?? suggested ?? "advent";
  const colors = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  return (
    <View style={[s.panel, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} disabled={busy}
        onPress={() => setOpen(!open)} style={s.header}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[s.bold, { color: colors.ink }]}>Seasonal memory collections</Text>
          <Text style={[s.body, { color: colors.muted }]}>{suggested ? `Featured for ${memorySeasons[suggested].label} · 4 passages` : "Four collections to explore year-round"}</Text>
        </View>
        <Text style={[s.bold, { color: accent }]}>{open ? "Hide" : "Explore"}</Text>
      </Pressable>
      {open && <>
        <View style={s.tabs}>
          {(Object.keys(memorySeasons) as Season[]).map(id =>
            <Pressable key={id} accessibilityRole="button" disabled={busy} accessibilityState={{ selected: selected === id }}
              onPress={() => setChoice(id)} style={[s.tab, { borderColor: colors.line, backgroundColor: selected === id ? accent : colors.surface }]}>
              <Text style={[s.bold, { color: selected === id ? colors.surface : colors.ink }]}>{memorySeasons[id].label}</Text>
            </Pressable>)}
        </View>
        <Preview key={selected + translation} {...props} season={selected} busy={busy} setBusy={setBusy} />
      </>}
    </View>
  );
}

function Preview({ season, translation, dark, verses, collections, onOpen, onSave, busy, setBusy }: Props & {
  season: Season; busy: boolean; setBusy: (value: boolean) => void;
}) {
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadSeasonalMemory>>>();
  const [expanded, setExpanded] = useState("");
  const [attempt, retry] = useState(0);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  useEffect(() => {
    const controller = new AbortController();
    mounted.current = true;
    setError("");
    loadSeasonalMemory(season, translation, controller.signal).then(result => {
      if (!controller.signal.aborted) setLoaded(result);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Could not load all four passages. Check your connection and try again.");
    });
    return () => { mounted.current = false; controller.abort(); };
  }, [season, translation, attempt]);
  const { name, readings } = memorySeasons[season];
  const colors = dark ? theme.dark : theme.light;
  const ink = { color: colors.ink };
  const accent = { color: dark ? theme.dark.bronze : theme.brand.navy };
  const matches = readings.map(item => verses?.find(v => v.reference === item.reference));
  const existing = collections.find(c => c.name.toLowerCase() === name.toLowerCase());
  const full = matches.some(v => !v?.archivedAt && (v?.collections?.length ?? 0) >= 8);
  const archived = matches.filter(v => v?.archivedAt).length;
  async function save() {
    if (!loaded || busy) return;
    setBusy(true);
    setError("");
    try {
      const saved = await onSave(name, season, loaded.map(({ reference, text }) => ({ reference, text })));
      if (mounted.current) onOpen(saved);
    } catch {
      if (mounted.current) setError("Could not save this collection. Check your connection and collection limits, then try again.");
    } finally {
      setBusy(false);
    }
  }
  return <>
    <Text accessibilityRole="header" style={[s.bold, ink]}>{name}</Text>
    <Text style={[s.body, { color: colors.muted }]}>New passages use {translation.toUpperCase()}. Saved passages keep their translation, notes and review schedule. Archived passages stay archived.</Text>
    {readings.map((item, i) => {
      const saved = matches[i];
      const shown = expanded === item.reference;
      return <View key={item.reference} style={[s.item, { borderColor: colors.line }]}>
        <Text style={[s.bold, accent]}>{item.reference.replace("-", "–")}{saved ? saved.archivedAt ? " · Archived" : " · Saved in " + saved.translationName : ""}</Text>
        {!!(saved?.verseText || loaded) && <Text style={[s.verse, ink]}>{saved?.verseText || loaded?.[i].text}</Text>}
        <Text style={[s.body, { color: colors.muted }]}>{item.context}</Text>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} disabled={!loaded}
          onPress={() => setExpanded(shown ? "" : item.reference)} style={s.link}>
          <Text style={[s.bold, accent]}>{shown ? "Hide" : "Read"} {item.passage.replace("-", "–")} · {translation.toUpperCase()}</Text>
        </Pressable>
        {shown && <><Text style={[s.verse, ink]}>{loaded?.[i].surrounding}</Text><Text style={[s.bold, ink]}>{item.question}</Text></>}
      </View>;
    })}
    {!!error && <Text accessibilityRole="alert" style={[s.body, ink]}>{error}</Text>}
    {!loaded && !!error && <AppButton label="Retry passages" onPress={() => retry(attempt + 1)} />}
    {existing ? <AppButton label="Open saved collection" onPress={() => onOpen(existing.name)} /> :
      archived === readings.length || full ? <Text style={[s.body, ink]}>{full ? "A passage already belongs to eight collections. Remove it from one before adding this collection." : "Restore a passage from Archive to use this collection."}</Text> :
      !loaded && error ? null : <AppButton disabled={!verses || !loaded || busy} label={busy ? "Saving…" : !loaded || !verses ? "Loading…" : "Add to My collections"} onPress={save} />}
  </>;
}

const s = StyleSheet.create({
  panel: { gap: 12, borderWidth: 1, borderRadius: 15, padding: 16 },
  header: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: 12 },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tab: { minHeight: 44, justifyContent: "center", borderRadius: 24, paddingHorizontal: 12, borderWidth: 1 },
  item: { gap: 7, borderTopWidth: 1, paddingTop: 14 },
  link: { minHeight: 44, justifyContent: "center" },
  bold: { fontSize: 15, lineHeight: 21, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 21 },
  verse: { fontSize: 16, lineHeight: 25 }
});
