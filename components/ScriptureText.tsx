import { groupReaderParagraphs, readerLayout } from "@/data/readerLayout";
import { loadRedLetterIndex } from "@/data/redLetterIndex";
import { redLetterRanges, type RedLetterIndex } from "@/data/redLetterRanges";
import { useState, useEffect, useMemo, type ReactNode } from "react";
import { Platform, Text, View } from "react-native";
import type { BiblePassage, BibleVerse } from "@/data/biblePassage";
import type { Reading } from "./ReadingPreferences";

// Keep layout and speech markings out of the source verses used for notes and sharing.
export function useScriptureText(reading: Reading, passage: BiblePassage | null | undefined, paragraph: boolean) {
  const { prefs, text, accent } = reading;
  const [speech, setSpeech] = useState<RedLetterIndex | null>();
  useEffect(() => {
    if (!prefs.redLetters || speech) return;
    const controller = new AbortController();
    loadRedLetterIndex(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSpeech(data);
      },
      () => {
        if (!controller.signal.aborted) setSpeech(null);
      },
    );
    return () => controller.abort();
  }, [prefs.redLetters, !!speech]);

  type Layout = ReturnType<typeof readerLayout>;
  const headingStyle = { color: accent, fontSize: Math.round(reading.size * 0.88), fontWeight: "700" } as const;
  function titles(layout: Layout) {
    if (!layout.superscription && !layout.headings.length) return null;
    return (
      <View style={{ gap: 10, paddingTop: layout.superscription ? 0 : 10, paddingBottom: 10 }}>
        {!!layout.superscription && (
          <Text style={[text, { color: reading.palette.muted, fontStyle: "italic", textAlign: "center" }]}>
            {layout.superscription}
          </Text>
        )}
        {layout.headings.map((title, i) => (
          <Text key={i} accessibilityRole="header" style={headingStyle}>
            {title}
          </Text>
        ))}
      </View>
    );
  }
  function verseText(verse: BibleVerse, layout: Layout) {
    if (layout.body.some((line) => line.kind !== "body")) {
      return layout.body.map((line, i) => (
        <Text
          key={i}
          style={
            line.kind === "heading"
              ? headingStyle
              : line.kind === "description"
                ? { fontStyle: "italic" }
                : undefined
          }
        >
          {i ? "\n" : ""}
          {line.text}
        </Text>
      ));
    }
    const v = { ...verse, text: layout.text };
    if (!prefs.redLetters || !speech || !passage?.translation_id) return v.text;
    const ranges = redLetterRanges(speech, passage.translation_id, v);
    if (!ranges.length) return v.text;
    const parts = [];
    let cursor = 0;
    for (const [start, end] of ranges) {
      if (start > cursor) parts.push(v.text.slice(cursor, start));
      parts.push(
        <Text key={start} style={{ color: reading.dark ? "#ffbaba" : "#941c28" }}>
          {v.text.slice(start, end)}
        </Text>,
      );
      cursor = end;
    }
    if (cursor < v.text.length) parts.push(v.text.slice(cursor));
    return parts;
  }
  const rows = useMemo(
    () =>
      passage?.verses?.map((verse) => ({
        verse,
        layout: readerLayout(verse, passage.translation_id, prefs.headings),
      })) ?? [],
    [passage, prefs.headings],
  );
  const groups = useMemo(() => paragraph ? groupReaderParagraphs(rows) : [], [paragraph, rows]);

  return { rows, titles, verseText, speech, groups };
}

export function ScriptureParagraphs({
  reading,
  content,
  select,
  highlight,
  indicators,
}: {
  reading: Reading;
  content: ReturnType<typeof useScriptureText>;
  select: (verse: BibleVerse, keyboard?: boolean) => void;
  highlight: (verse: BibleVerse) => string | undefined;
  indicators: (verse: BibleVerse) => ReactNode;
}) {
  const { text, prefs, accent } = reading;
  const { groups, titles, verseText } = content;
  return (
    <>
      {groups.map((group) => (
        <View key={group[0].verse.book_name + group[0].verse.chapter + "-" + group[0].verse.verse}>
          {titles(group[0].layout)}
          <Text style={text}>
            {group.map(({ verse: v, layout }) => {
              const content = (
                <>
                  {prefs.numbers && (
                    <Text style={{ color: accent, fontWeight: "700", fontSize: reading.size * 0.65 }}>
                      {v.verse}{" "}
                    </Text>
                  )}
                  {verseText(v, layout)}
                  {indicators(v)}{" "}
                </>
              );
              const style = { backgroundColor: highlight(v) };
              const label = v.verse + " " + layout.text;
              // A native web button would wrap each verse as an indivisible block.
              return Platform.OS === "web" ? (
                <span
                  key={v.verse}
                  role="button"
                  aria-label={label}
                  tabIndex={0}
                  style={{ ...style, cursor: "pointer" }}
                  onClick={() => select(v)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      select(v, true);
                    }
                  }}
                >
                  {content}
                </span>
              ) : (
                <Text
                  key={v.verse}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  onPress={() => select(v)}
                  style={style}
                >
                  {content}
                </Text>
              );
            })}
          </Text>
        </View>
      ))}
    </>
  );
}
