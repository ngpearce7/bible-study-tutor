import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { BibleVerse } from "@/data/biblePassage";
import { normalizeBibleBookName } from "@/data/bibleLibrary";
import { parseReaderJump, readerChapterVerses } from "@/data/readerNavigation";
import {
  getStudyCrossReferences,
  fetchStudyCrossReferences,
  type StudyCrossReference,
} from "@/data/studyContext";
import { originalLanguage } from "@/data/originalLanguage";
import { resourceLinkProps } from "./resourceLink";
import type { Reading } from "./ReaderPanels";

type Props = {
  book: string;
  chapter: number;
  translation: "bsb" | "web" | "kjv";
  verses: BibleVerse[];
  reading: Reading;
  selection: number[];
  limited: boolean;
};

export function ReaderContext({ book, chapter, translation, verses, reading, selection, limited }: Props) {
  const { palette: c, blue, accent, text } = reading;
  const numbers = selection.length ? selection : verses.map((v) => v.verse);
  const [verse, pick] = useState(numbers[0]);
  const [picker, toggle] = useState(false);
  const [target, open] = useState<StudyCrossReference>();
  function reason(item: StudyCrossReference) {
    return item.anchor && translation !== "bsb" ? "BSB wording · “" + item.anchor + "”" : item.reason;
  }
  const source = normalizeBibleBookName(book) + " " + chapter + ":" + verse;
  const reference = target?.reference || source;
  const [attempt, retry] = useState(0);
  const [links, setLinks] = useState<StudyCrossReference[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLinks(undefined);
    setFailed(false);
    fetchStudyCrossReferences(source, 12, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setLinks(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLinks(getStudyCrossReferences(source));
          setFailed(true);
        }
      });
    return () => controller.abort();
  }, [source, attempt]);
  const [rows, setRows] = useState<BibleVerse[] | null>();
  const [expanded, expand] = useState(false);
  const [reload, refresh] = useState(0);
  const ref = parseReaderJump(reference);
  const needsChapter = !!target || limited;
  useEffect(() => {
    const controller = new AbortController();
    if (!needsChapter) return;
    const parsed = parseReaderJump(reference);
    setRows(undefined);
    if (!parsed?.valid) {
      setRows(null);
      return;
    }
    readerChapterVerses(parsed.book, parsed.chapter, translation, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setRows(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRows(null);
      });
    return () => controller.abort();
  }, [reference, translation, reload, needsChapter]);
  const start = ref?.start || verse,
    end = ref?.end || start;
  const current = needsChapter ? rows : verses;
  function button(label: string, fn: () => void, selected = false) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        onPress={fn}
        style={{
          minHeight: 44,
          paddingHorizontal: 10,
          borderRadius: 10,
          backgroundColor: selected ? reading.activeFill : c.page,
          justifyContent: "center",
          alignItems: "center",
          minWidth: 44,
        }}
      >
        <Text style={{ color: selected ? reading.activeText : blue, fontWeight: "700" }}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 }}>
        <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontWeight: "700", color: accent }}>
          {reference} · {translation.toUpperCase()}
        </Text>
        {target
          ? button("‹ " + source, () => {
              setRows(undefined);
              open(undefined);
              expand(false);
            })
          : numbers.length > 1 && button(picker ? "Cancel" : "Choose verse", () => toggle(!picker))}
      </View>
      <ScrollView showsVerticalScrollIndicator={false} key={reference + picker} contentContainerStyle={{ gap: 10, paddingVertical: 10 }}>
        {picker ? (
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {numbers.map((n) =>
              button(
                String(n),
                () => {
                  if (n !== verse) {
                    setLinks(undefined);
                    setRows(undefined);
                  }
                  pick(n);
                  toggle(false);
                  expand(false);
                },
                verse === n,
              ),
            )}
          </View>
        ) : (
          <>
            {target && <Text style={{ color: c.muted }}>{reason(target)}</Text>}
            {current === undefined ? (
              <Text style={{ color: c.muted }}>Loading passage…</Text>
            ) : current === null ? (
              button("Couldn’t load passage. Retry", () => refresh((n) => n + 1))
            ) : (
              <>
                {!current.some((v) => v.verse === start) || !current.some((v) => v.verse === end) ? (
                  <Text style={{ color: c.muted }}>
                    Some verse numbers are unavailable in this translation.
                  </Text>
                ) : null}
                {current
                  .filter((v) =>
                    expanded
                      ? v.verse >= start - 2 && v.verse <= end + 3
                      : v.verse >= start && v.verse <= end,
                  )
                  .map((v) => {
                    const focus = v.verse >= start && v.verse <= end;
                    return (
                      <View
                        key={v.verse}
                        style={{
                          borderLeftWidth: 3,
                          borderColor: focus ? accent : "transparent",
                          paddingLeft: 10,
                        }}
                      >
                        <Text selectable style={text}>
                          <Text style={{ fontSize: 14, fontWeight: "700", color: accent }}>{v.verse} </Text>
                          {v.text}
                        </Text>
                      </View>
                    );
                  })}
                {current.some((v) => v.verse < start || v.verse > end) &&
                  button(expanded ? "Show fewer verses" : "Read surrounding verses", () => expand(!expanded))}
                {ref?.valid && (
                  <OriginalLanguage
                    key={reference}
                    book={ref.book}
                    chapter={ref.chapter}
                    reading={reading}
                    numbers={current.filter((v) => v.verse >= start && v.verse <= end).map((v) => v.verse)}
                  />
                )}
              </>
            )}
            {!target && (
              <>
                <Text
                  accessibilityRole="header"
                  style={{ fontSize: 18, fontWeight: "700", color: c.ink, marginTop: 4 }}
                >
                  Cross-references
                </Text>
                {failed && button("Some links couldn’t load. Retry", () => retry((n) => n + 1))}
                {!links?.length && !failed && (
                  <Text style={{ color: c.muted }}>
                    {links ? "No links for this verse." : "Loading links…"}
                  </Text>
                )}
                {links?.map((item) => (
                  <Pressable
                    key={item.reference}
                    accessibilityRole="button"
                    accessibilityLabel={item.reference}
                    onPress={() => {
                      setRows(undefined);
                      open(item);
                      expand(false);
                    }}
                    style={{ borderColor: c.line, borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 }}
                  >
                    <Text style={{ color: blue, fontWeight: "700", fontSize: 16 }}>{item.reference} ›</Text>
                    <Text style={{ color: c.muted, lineHeight: 20 }}>{reason(item)}</Text>
                  </Pressable>
                ))}
                <Text style={{ color: c.muted }}>
                  Cross-references adapted from CrossReferences.org · CC BY 4.0
                </Text>
              </>
            )}
          </>
        )}
      </ScrollView>
    </>
  );
}

export function OriginalLanguage({
  book,
  chapter,
  reading,
  numbers,
  embedded = false,
}: Pick<Props, "book" | "chapter" | "reading"> & { numbers: number[]; embedded?: boolean }) {
  const [open, toggle] = useState(false);
  const [choice, choose] = useState(numbers[0]);
  const verse = numbers.includes(choice) ? choice : numbers[0];
  const resource = originalLanguage(book, chapter, verse);
  if (!resource) return null;
  const { palette: c, blue } = reading;
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: c.line, paddingHorizontal: 12 }}>
      {!embedded && <Pressable
        accessibilityRole="button"
        accessibilityLabel="Original language"
        accessibilityState={{ expanded: open }}
        onPress={() => toggle(!open)}
        style={{ minHeight: 46, flexDirection: "row", alignItems: "center", gap: 8 }}
      >
        <Text style={{ flex: 1, color: blue, fontWeight: "700", fontSize: 16 }}>Original language</Text>
        <Text style={{ color: blue, fontSize: 20 }}>{open ? "−" : "+"}</Text>
      </Pressable>}
      {(embedded || open) && (
        <View style={{ gap: 10, paddingTop: embedded ? 12 : 0, paddingBottom: 12 }}>
          {numbers.length > 1 && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {numbers.map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  accessibilityLabel={"Verse " + n}
                  accessibilityState={{ selected: n === verse }}
                  onPress={() => choose(n)}
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 10,
                    backgroundColor: n === verse ? reading.activeFill : c.page,
                  }}
                >
                  <Text style={{ color: n === verse ? reading.activeText : blue, fontWeight: "700" }}>{n}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <Text accessibilityLiveRegion="polite" style={{ color: reading.accent, fontWeight: "700" }}>
            {resource.reference} · {resource.language}
          </Text>
          <Text style={{ color: c.muted, lineHeight: 20 }}>
            Bible Hub opens externally. The link includes the verse reference only.
          </Text>
          {(
            [
              [
                "Interlinear",
                resource.interlinear,
                "See each word alongside its English gloss and grammatical form.",
              ],
              [
                "Lexicon",
                resource.lexicon,
                "Follow a Strong’s number to explore a word’s meanings and other uses.",
              ],
            ] as const
          ).map(([title, url, description]) => (
            <Pressable
              key={title}
              accessibilityRole="link"
              {...resourceLinkProps(url)}
              style={{ backgroundColor: c.page, borderRadius: 10, padding: 12, gap: 4 }}
            >
              <Text style={{ color: blue, fontSize: 16, fontWeight: "700" }}>{title} ↗</Text>
              <Text style={{ color: c.ink, lineHeight: 20 }}>{description}</Text>
            </Pressable>
          ))}
          <Text style={{ color: c.muted, lineHeight: 20 }}>
            Read the whole sentence again. Which meaning fits the grammar and the author’s point here?
          </Text>
        </View>
      )}
    </View>
  );
}
