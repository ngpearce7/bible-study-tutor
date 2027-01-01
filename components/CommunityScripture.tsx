import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { fetchBibleApiPassage, fetchBsbPassage, type BiblePassage, type BibleVerse } from "@/data/biblePassage";
import { communityReferences, selectCommunityVerses, type CommunityReference } from "@/data/communityScripture";
import { buildMemoryVerseKeySet } from "@/data/memory";
import { AppButton } from "./ui";
import { theme } from "./theme";

export function linkedScripture(text: string, color: string, open: (ref: CommunityReference) => void) {
  const matches = communityReferences(text);
  if (!matches.length) return text;
  const parts = [];
  let cursor = 0;
  for (const { offset, label, passage } of matches) {
    parts.push(text.slice(cursor, offset));
    parts.push(
      <Text key={offset} accessibilityRole="button" accessibilityLabel={"Read " + passage.reference}
        style={{ color, textDecorationLine: "underline", fontWeight: "700" }}
        onPress={event => { event.stopPropagation(); open(passage); }}>
        {label}
      </Text>
    );
    cursor = offset + label.length;
  }
  parts.push(text.slice(cursor));
  return parts;
}

type Props = {
  passage: CommunityReference;
  translation: "bsb" | "web" | "kjv";
  dark: boolean;
  related?: () => void;
  bookmarksReady?: boolean;
  bookmarked?: boolean;
  memory?: { reference: string; verseText: string }[];
  close: () => void;
  openBible: (passage: CommunityReference, verses: BibleVerse[]) => void;
  study: (reference: string) => void;
  bookmark?: (passage: CommunityReference) => void;
  addMemory: (reference: string, translation: string, verses: BibleVerse[]) => void;
};

export function CommunityScripture({ passage, translation, dark, close, related, bookmarksReady, bookmarked, memory, openBible, study, bookmark, addMemory }: Props) {
  const { width, height } = useWindowDimensions();
  const landscape = height < 480 && width >= 520;
  const [chapter, setChapter] = useState<BiblePassage>();
  const [context, setContext] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;

  useEffect(() => {
    const controller = new AbortController();
    const ref = passage.book + " " + passage.chapter;
    const request = translation === "bsb"
      ? fetchBsbPassage(ref, controller.signal)
      : fetchBibleApiPassage(ref, translation, controller.signal);
    request.then(data => {
      if (!controller.signal.aborted) setChapter(data);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [passage, translation, retry]);

  const verses = useMemo(() => selectCommunityVerses(passage, chapter?.verses ?? []), [passage, chapter]);
  const saved = useMemo(() => memory && verses.length > 0 && (
    memory.some(item => item.reference === passage.reference) ||
    buildMemoryVerseKeySet(verses, memory).size === verses.length
  ), [memory, verses, passage.reference]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={s.overlay}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        <View accessibilityViewIsModal style={[s.sheet, landscape && s.wide, { backgroundColor: palette.surface }]}>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={[s.title, { color: palette.ink }]}>{passage.reference}</Text>
              <Text style={{ color: palette.muted }}>{chapter?.translation_name || translation.toUpperCase()}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close Scripture" onPress={close} style={s.close}>
              <Ionicons name="close-outline" size={26} color={palette.muted} />
            </Pressable>
          </View>
          {chapter && verses.length ? <View style={[s.content, landscape && s.sideBySide]}>
            <ScrollView ref={scroll} style={landscape ? s.readerColumn : { flexShrink: 1 }} key={String(context)} contentContainerStyle={{ gap: 6 }}>
              {(context ? chapter?.verses : verses)?.map(verse => {
                const highlighted = context && verses.includes(verse);
                return (
                  <View key={verse.verse} style={[s.verse, highlighted && { backgroundColor: palette.selected }]}
                    onLayout={context && verse.verse === passage.start ? event => {
                      const y = event.nativeEvent.layout.y;
                      scroll.current?.scrollTo({ y: Math.max(0, y - 65), animated: false });
                    } : undefined}>
                    <Text selectable style={[s.body, { color: palette.ink }]}>
                      <Text style={[s.number, { color: accent }]}>{verse.verse}  </Text>{verse.text.trim()}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
            <View style={landscape ? s.toolsColumn : undefined}>
              {!!passage.start && <Pressable accessibilityRole="button" style={s.context} onPress={() => setContext(!context)}>
                <Text style={[s.link, { color: accent }]}>{context ? "Show selected verses only" : "Read in context"}</Text>
              </Pressable>}
              <View style={s.actions}>
                <AppButton label="Open in Bible" style={s.button} onPress={() => { close(); openBible(passage, verses); }} />
                <AppButton label="Start a study" variant="secondary" style={s.button} onPress={() => { close(); study(passage.reference); }} />
                <AppButton label={!memory ? "Loading Memory…" : saved ? "In Memory" : "Add to Memory"} style={s.button}
                  disabled={!memory || saved} variant="secondary" onPress={() => { close(); addMemory(passage.reference, chapter.translation_name, verses); }} />
                {related ? <AppButton label="Related entries" style={s.button} variant="secondary" onPress={related}/> : bookmark && <AppButton label={bookmarked ? "Bookmarked" : "Bookmark"} style={s.button} variant="secondary"
                  disabled={!bookmarksReady || bookmarked} onPress={() => bookmark(passage)} />}
              </View>
            </View>
          </View> : (
            <Text accessibilityLiveRegion="polite" style={{ color: palette.muted }}>
              {failed ? "Couldn’t load this chapter. Check your connection and try again." : chapter ? "This verse or range isn’t available in this translation." : "Loading Scripture…"}
            </Text>
          )}
          {related && (!chapter || !verses.length) && <AppButton label="Related entries" variant="secondary" onPress={related}/>}
          {failed && <AppButton label="Try again" onPress={() => { setFailed(false); setRetry(value => value + 1); }} />}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", alignItems: "center", padding: 12, backgroundColor: "rgba(0,0,0,0.42)" },
  sheet: { width: "100%", maxWidth: 580, maxHeight: "92%", borderRadius: 18, padding: 16, gap: 12 },
  wide: { maxWidth: 800, padding: 12 },
  content: { flexShrink: 1, gap: 10 },
  sideBySide: { flexDirection: "row", minHeight: 144 },
  toolsColumn: { width: 238, justifyContent: "center", gap: 4 },
  readerColumn: { flex: 1, minWidth: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 21, fontWeight: "700" },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  verse: { padding: 6, borderRadius: 8 },
  body: { fontSize: 17, lineHeight: 27 },
  number: { fontSize: 13, fontWeight: "700" },
  context: { alignItems: "center", justifyContent: "center", minHeight: 40 },
  link: { fontSize: 14, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: { flexGrow: 1, flexBasis: "46%", paddingHorizontal: 5 }
});
