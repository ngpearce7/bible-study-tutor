import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { Season } from "@/data/seasons";
import { memorySeasons } from "@/data/seasonalMemory";
import { loadSeasonalMemory, type MemoryTranslation } from "@/data/seasonalMemoryLoader";
import { AppButton } from "./ui";
import { theme } from "./theme";

type Saved = { reference: string; verseText: string; translationName: string; archivedAt?: number; collections?: string[] };
type Destination = "all" | "existing" | "new";
type Props = {
  dark: boolean;
  suggested?: Season;
  initial?: Season;
  translation: MemoryTranslation;
  verses?: Saved[];
  collections: { name: string }[];
  onDismiss: () => Promise<unknown>;
  onOpen: (name: string) => void;
  onSave: (name: string, season: Season, passages: { reference: string; text: string }[], single?: Destination, append?: boolean) => Promise<string>;
};

export function SeasonalMemory(props: Props) {
  const { dark, suggested, initial, translation } = props;
  const [open, setOpen] = useState(!!initial);
  const [choice, setChoice] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [dismissFailed, setDismissFailed] = useState(false);
  async function dismiss() {
    setBusy(true);
    setDismissFailed(false);
    try {
      await props.onDismiss();
    } catch {
      setDismissFailed(true);
    } finally {
      setBusy(false);
    }
  }
  const selected = choice ?? suggested ?? "advent";
  const colors = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const dismissButton = (
    <Pressable accessibilityRole="button" accessibilityHint="Hide this panel. Restore it in Account under Seasonal preferences."
      disabled={busy} style={open ? s.dismiss : s.collapsedAction} onPress={dismiss}>
      <Text style={[s.body, { color: colors.muted, fontWeight: "600" }]}>Dismiss</Text>
    </Pressable>
  );
  return (
    <View style={[s.panel, !open && s.collapsed, { backgroundColor: dark ? theme.dark.raised : theme.light.soft, borderColor: colors.line, borderLeftColor: dark ? theme.dark.bronze : theme.brand.bronze }]}>
      <View style={s.heading}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} disabled={busy}
          onPress={() => setOpen(!open)} style={{ flex: 1, gap: 3, minHeight: 44, justifyContent: "center" }}>
          <Text style={[s.bold, { color: colors.ink }]}>Seasonal memory collections</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{suggested ? `${memorySeasons[suggested].label} · 4 passages` : "Four collections year-round"}</Text>
        </Pressable>
        <View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} disabled={busy}
            onPress={() => setOpen(!open)} style={s.collapsedAction}>
            <Text style={[s.bold, { color: accent }]}>{open ? "Hide" : "Explore"}</Text>
          </Pressable>
          {!open && dismissButton}
        </View>
      </View>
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
      {dismissFailed && <Text accessibilityRole="alert" style={[s.body, { color: colors.ink }]}>Couldn’t hide the panel. Please try again.</Text>}
      {open && dismissButton}
    </View>
  );
}

function Preview({ season, translation, dark, verses, collections, onOpen, onSave, busy, setBusy }: Props & {
  season: Season; busy: boolean; setBusy: (value: boolean) => void;
}) {
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadSeasonalMemory>>>();
  const [editing, setEditing] = useState("");
  const [notice, setNotice] = useState({ reference: "", message: "" });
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
  const { name, label, readings } = memorySeasons[season];
  const colors = dark ? theme.dark : theme.light;
  const ink = { color: colors.ink };
  const accent = { color: dark ? theme.dark.bronze : theme.brand.navy };
  const matches = readings.map(item => verses?.find(v => v.reference === item.reference));
  // Prefer the short season name, falling back to collections from the original importer.
  const existing = collections.find(c => c.name.toLowerCase() === label.toLowerCase())
    ?? collections.find(c => c.name.toLowerCase() === name.toLowerCase());
  const complete = existing && matches.every(v => v?.archivedAt || v?.collections?.includes(existing.name));
  const archived = matches.filter(v => v?.archivedAt).length;
  async function saveOne(index: number, destination: Destination, collection: string) {
    if (!loaded || busy) return;
    const { reference, text } = loaded[index];
    setBusy(true);
    setError("");
    try {
      const saved = await onSave(collection, season, [{ reference, text }], destination);
      if (mounted.current) {
        setEditing("");
        setNotice({ reference, message: `Saved to ${saved || "All Verses"}.` });
      }
    } catch {
      if (mounted.current) setNotice({ reference, message: "Could not save this passage. Check your connection and collection limits, then try again." });
    } finally {
      setBusy(false);
    }
  }
  async function saveSet(destination: Destination, collection: string) {
    if (!loaded || busy) return;
    setBusy(true);
    setError("");
    try {
      const saved = await onSave(collection, season, loaded.map(({ reference, text }) => ({ reference, text })),
        undefined, destination === "existing");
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
        {notice.reference === item.reference && <Text accessibilityLiveRegion="polite" style={[s.body, ink]}>{notice.message}</Text>}
        {saved?.archivedAt ? <Text style={[s.body, ink]}>Restore this passage from Archive to add it to a collection.</Text>
          : (saved?.collections?.length ?? 0) >= 8 ? <Text style={[s.body, ink]}>Already in eight collections. Remove one before adding another.</Text>
          : editing === item.reference ? <DestinationPicker dark={dark} saved={saved} collections={collections} busy={busy}
            onCancel={() => { setEditing(""); setNotice({ reference: "", message: "" }); }}
            onSubmit={(destination, collection) => saveOne(i, destination, collection)} />
          : <AppButton label={saved ? "Add to collection" : "Add verse"} variant="secondary" disabled={!loaded || !verses || busy}
              onPress={() => { setEditing(item.reference); setNotice({ reference: "", message: "" }); }} />}
      </View>;
    })}
    {!!error && <Text accessibilityRole="alert" style={[s.body, ink]}>{error}</Text>}
    {!loaded && !!error && <AppButton label="Retry passages" onPress={() => retry(attempt + 1)} />}
    {existing && <AppButton label="Open saved collection" variant="secondary" disabled={busy} onPress={() => onOpen(existing.name)} />}
    {archived === readings.length ? <Text style={[s.body, ink]}>Restore a passage from Archive to use this collection.</Text> :
      complete ? <Text style={[s.body, ink]}>All active passages are already in {existing.name}.</Text> :
      editing === "set" ? <DestinationPicker dark={dark} collections={collections} busy={busy}
        bulk={{ label, existing: existing?.name, matches }}
        onCancel={() => { setEditing(""); setError(""); }} onSubmit={saveSet} /> :
      !loaded && error ? null : <AppButton disabled={!verses || !loaded || busy}
        label={!loaded || !verses ? "Loading…" : "Add all verses"}
        onPress={() => { setError(""); setEditing("set"); }} />}
  </>;
}

function DestinationPicker({ dark, saved, collections, busy, onCancel, onSubmit, bulk }: {
  bulk?: { label: string; existing?: string; matches: (Saved | undefined)[] };
  dark: boolean; saved?: Saved; collections: Props["collections"]; busy: boolean;
  onCancel: () => void; onSubmit: (destination: Destination, name: string) => void;
}) {
  const colors = dark ? theme.dark : theme.light;
  const ink = { color: colors.ink };
  const [selection, select] = useState<{ type: Destination; name: string }>(
    bulk?.existing ? { type: "existing", name: bulk.existing } : { type: saved || bulk ? "new" : "all", name: "" }
  );
  const [draft, setDraft] = useState(bulk?.existing ? "" : bulk?.label ?? "");
  const creating = selection.type === "new";
  const name = creating ? draft.trim().replace(/\s+/g, " ") : selection.name;
  const full = bulk?.matches.some(v => !v?.archivedAt && (v?.collections?.length ?? 0) >= 8 && !v?.collections?.includes(name));
  const conflict = creating && (["all verses", "due for review"].includes(name.toLowerCase())
    || collections.some(c => c.name.toLowerCase() === name.toLowerCase()));
  const unavailable = selection.type === "existing" && (!collections.some(c => c.name === name) || saved?.collections?.includes(name));
  function option(type: Destination, label: string, value = "") {
    const active = selection.type === type && selection.name === value;
    const included = type === "existing" && saved?.collections?.includes(value);
    return <Pressable key={type + value} accessibilityRole="button" accessibilityState={{ selected: active, disabled: busy || !!included }}
      disabled={busy || included} onPress={() => select({ type, name: value })}
      style={[s.option, { borderColor: active ? (dark ? theme.dark.bronze : theme.brand.navy) : colors.line,
        backgroundColor: active ? colors.selected : colors.surface }]}>
      <Text style={[s.body, ink, active && s.bold]}>{active ? "✓ " : ""}{label}{included ? " · Already added" : ""}</Text>
    </Pressable>;
  }
  return <View style={s.picker}>
    <Text style={[s.bold, ink]}>{bulk ? "Save all verses to" : "Save to"}</Text>
    {!bulk && !saved && option("all", "All Verses only")}
    {bulk?.existing && option("existing", bulk.existing, bulk.existing)}
    {collections.some(c => c.name !== bulk?.existing) && <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={s.options}
      contentContainerStyle={s.picker}>
      {collections.map(c => c.name !== bulk?.existing && option("existing", c.name, c.name))}
    </ScrollView>}
    {option("new", "New collection")}
    {creating && <TextInput accessibilityLabel="Collection name" placeholder="Collection name" placeholderTextColor={colors.muted}
      style={[s.option, ink, { borderColor: colors.line, fontSize: 16 }]} value={draft} onChangeText={setDraft} editable={!busy} maxLength={40} />}
    {conflict && <Text accessibilityRole="alert" style={[s.body, ink]}>Choose a different name or select an existing collection.</Text>}
    {full && <Text accessibilityRole="alert" style={[s.body, ink]}>A passage already belongs to eight collections. Remove it from one before adding it to another.</Text>}
    <AppButton label={busy ? "Saving…" : creating ? "Create and add" : bulk ? "Add to collection" : "Save verse"}
      disabled={busy || full || conflict || !!unavailable || (creating && !name) || (!!saved && selection.type === "all")}
      onPress={() => onSubmit(selection.type, name)} />
    <AppButton label="Cancel" variant="secondary" disabled={busy} onPress={onCancel} />
  </View>;
}

const s = StyleSheet.create({
  panel: { gap: 12, borderWidth: 1, borderLeftWidth: 4, borderRadius: 15, padding: 14, paddingBottom: 2, marginTop: 14 },
  collapsed: { paddingTop: 0, paddingBottom: 0, paddingHorizontal: 10 },
  collapsedAction: { alignItems: "center", justifyContent: "center", minHeight: 38, minWidth: 60 },
  dismiss: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", paddingHorizontal: 4, marginTop: -8 },
  picker: { gap: 8 },
  options: { maxHeight: 196 },
  option: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, justifyContent: "center", borderWidth: 1, borderRadius: 12 },
  heading: { flexDirection: "row", alignItems: "center", gap: 10 },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tab: { minHeight: 44, justifyContent: "center", borderRadius: 24, paddingHorizontal: 12, borderWidth: 1 },
  item: { gap: 7, borderTopWidth: 1, paddingTop: 14 },
  link: { minHeight: 44, justifyContent: "center" },
  bold: { fontSize: 15, lineHeight: 21, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 21 },
  verse: { fontSize: 16, lineHeight: 25 }
});
