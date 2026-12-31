import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState, type ReactNode } from "react";
import { Image, Linking, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import lyre from "../assets/psalms-lyre.png";
import { loadBookIntroduction, type BookIntroduction as Guide } from "@/data/bookIntroductions";
import { fetchBibleApiPassage, fetchBsbPassage, type BibleVerse } from "@/data/biblePassage";
import { BIBLE_CHAPTER_COUNTS, NEW_TESTAMENT_BOOKS, normalizeBibleBookName } from "@/data/bibleLibrary";
import { jumpVerses, parseReaderJump } from "@/data/readerNavigation";
import { readerLayout } from "@/data/readerLayout";
import type { Reading } from "./ReaderPanels";
import { serif } from "./scriptureType";

type Props = {
  book: string;
  translation: "bsb" | "web" | "kjv";
  reading: Reading;
  label: (title: string) => ReactNode;
  button: (title: string, press: () => void, chosen?: boolean) => ReactNode;
};

export function BookIntroduction({ book, translation, reading, label, button }: Props) {
  const [guide, setGuide] = useState<Guide | null>();
  const [retry, refresh] = useState(0);
  const [reference, preview] = useState("");
  const [expanded, expand] = useState<string[]>([]);
  const { width } = useWindowDimensions();
  const { palette: c, accent, blue } = reading;
  const wide = width >= 860 && reading.size <= 26;
  const body = {
    color: c.ink,
    fontSize: Math.max(16, reading.size - 4),
    lineHeight: Math.max(24, reading.text.lineHeight - 6),
  };
  const muted = { color: c.muted, fontSize: body.fontSize - 1, lineHeight: body.lineHeight - 2 };
  const rule = { borderTopWidth: 1, borderColor: c.line };
  const link = { color: blue, fontWeight: "600" } as const;
  const soft = "soft" in c ? c.soft : c.raised;

  useEffect(() => {
    const controller = new AbortController();
    setGuide(undefined);
    loadBookIntroduction(book, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setGuide(data || null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setGuide(null);
      });
    return () => controller.abort();
  }, [book, retry]);

  if (!guide)
    return guide === null ? (
      button("Introduction unavailable. Retry", () => refresh((n) => n + 1))
    ) : (
      <Text style={body}>Loading introduction…</Text>
    );

  const count = BIBLE_CHAPTER_COUNTS[book];
  const psalms = book === "Psalms";
  const longTitle = width < 500 && book.length > 9;
  const sample = normalizeBibleBookName(book) + " " + guide.reference;
  const keys = [
    ...(guide.sections || []).map((s) => s.title),
    ...guide.outline.flatMap((o) => (typeof o === "string" ? [] : [o.label])),
    ...(guide.sources ? ["Sources and further reading"] : []),
  ];
  const all = keys.length === expanded.length;

  function paragraphs(value: string) {
    return value.split("\n\n").map((paragraph, i) => (
      <Text key={i} style={body}>
        {paragraph.split(/(\[[^\]]+\]|\*\*.+?\*\*)/g).map((part, j) => {
          if (part.startsWith("**"))
            return (
              <Text key={j} style={{ fontWeight: "700" }}>
                {part.slice(2, -2)}
              </Text>
            );
          if (!part.startsWith("[")) return part;
          const ref = part.slice(1, -1);
          return (
            <Text
              key={j}
              style={[link, { textDecorationLine: "underline" }]}
              accessibilityRole="button"
              accessibilityLabel={"Preview " + ref}
              onPress={() => preview(ref)}
            >
              {ref}
            </Text>
          );
        })}
      </Text>
    ));
  }

  function disclosure(key: string, content: () => ReactNode, summary?: ReactNode) {
    const open = expanded.includes(key);
    return (
      <View key={key} style={rule}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() =>
            expand((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
          }
          style={{ flexDirection: "row", alignItems: "center", minHeight: 52, paddingVertical: 13, gap: 10 }}
        >
          {summary || <Text style={[body, link, { flex: 1, color: open ? accent : blue }]}>{key}</Text>}
          <Ionicons name={open ? "chevron-up" : "chevron-down"} accessible={false} size={16} color={blue} />
        </Pressable>
        {open && <View style={{ gap: 13, paddingBottom: 16 }}>{content()}</View>}
      </View>
    );
  }

  return (
    <>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingBottom: 18,
          borderBottomWidth: 1,
          borderColor: c.line,
        }}
      >
        <View style={{ flex: 1, gap: 4 }}>
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: serif,
              fontSize: wide ? 44 : longTitle ? 26 : 34,
              color: c.ink,
              fontWeight: "700",
            }}
          >
            {book}
          </Text>
          <Text style={muted}>
            {NEW_TESTAMENT_BOOKS.includes(book) ? "New" : "Old"} Testament · {guide.genre}
            {width < 500 ? "\n" : " · "}
            {count} {psalms ? "psalms" : count === 1 ? "chapter" : "chapters"}
          </Text>
        </View>
        {!longTitle && (
          <View
            style={{
              backgroundColor: soft,
              width: wide ? 104 : 74,
              aspectRatio: 1,
              borderRadius: 60,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {psalms ? (
              <Image
                accessible={false}
                source={lyre}
                resizeMode="contain"
                style={{ width: "100%", height: "100%", tintColor: accent }}
              />
            ) : (
              <Ionicons name="book-outline" size={wide ? 48 : 36} color={accent} />
            )}
          </View>
        )}
      </View>
      <View style={{ flexDirection: wide ? "row" : "column", gap: wide ? 32 : 12, paddingVertical: 8 }}>
        <View style={wide && { flex: 1.1 }}>
          <View style={{ gap: 12, marginBottom: 18 }}>
            {label("Overview")}
            {paragraphs(guide.setting)}
          </View>
          {guide.sections?.map((s) => disclosure(s.title, () => paragraphs(s.text)))}
        </View>
        <View style={wide ? { flex: 1, borderLeftWidth: 1, paddingLeft: 28, borderColor: c.line } : rule}>
          {label("Book outline")}
          {!!guide.outlineIntro && <Text style={[muted, { marginVertical: 12 }]}>{guide.outlineIntro}</Text>}
          {guide.outline.map((o) =>
            typeof o === "string" ? (
              <Text
                key={o}
                style={[body, { borderLeftWidth: 2, borderColor: accent, paddingLeft: 12, marginTop: 14 }]}
              >
                {o}
              </Text>
            ) : (
              disclosure(
                o.label,
                () => (
                  <>
                    {paragraphs(o.text)}
                    {button("Read " + o.reference, () => preview(o.reference))}
                  </>
                ),
                <>
                  <Text style={{ color: accent, fontWeight: "700", minWidth: 56 }}>{o.label}</Text>
                  <View style={{ flex: 1, borderLeftWidth: 2, borderColor: accent, paddingLeft: 12 }}>
                    <Text style={[body, link]}>{o.range}</Text>
                    <Text style={muted}>{o.title}</Text>
                  </View>
                </>,
              )
            ),
          )}
          <View style={{ gap: 8, marginTop: 20, flexDirection: wide ? "row" : "column" }}>
            <View style={wide && { flex: 1 }}>
              {button(
                "Read " + (psalms ? "Psalm 23" : sample) + " · " + translation.toUpperCase(),
                () => preview(sample),
                true,
              )}
            </View>
            {!!keys.length && button(all ? "Collapse all" : "Expand all", () => expand(all ? [] : keys))}
          </View>
        </View>
      </View>
      {guide.sources &&
        disclosure("Sources and further reading", () => (
          <>
            <Text style={muted}>References follow BSB numbering. Source links open externally.</Text>
            {guide.sources?.map((s) => (
              <View key={s.url}>
                <Text accessibilityRole="link" onPress={() => Linking.openURL(s.url)} style={[body, link]}>
                  {s.title} ↗
                </Text>
                <Text style={muted}>{s.note}</Text>
              </View>
            ))}
          </>
        ))}
      {!!reference && (
        <Excerpt reference={reference} translation={translation} reading={reading} hide={() => preview("")} />
      )}
    </>
  );
}

// Keep the introduction mounted at its scroll position and never navigate the main reader.
function Excerpt({
  reference,
  translation,
  reading,
  hide,
}: Pick<Props, "translation" | "reading"> & { reference: string; hide: () => void }) {
  const [verses, setVerses] = useState<BibleVerse[] | null>();
  const { palette: c, text } = reading;
  useEffect(() => {
    const query = reference.replace(/–/g, "-");
    const ref = parseReaderJump(query);
    if (!ref?.valid) {
      setVerses(null);
      return;
    }
    const controller = new AbortController();
    const request =
      translation === "bsb"
        ? fetchBsbPassage(query, controller.signal)
        : fetchBibleApiPassage(query, translation, controller.signal);
    request
      .then((passage) => {
        const rows = passage.verses || [];
        const excerpt = ref.start ? jumpVerses(rows, ref.start, ref.end) : rows;
        if (!controller.signal.aborted) setVerses(excerpt.length ? excerpt : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setVerses(null);
      });
    return () => controller.abort();
  }, [reference, translation]);

  return (
    <Modal transparent accessibilityLabel={reference} onRequestClose={hide}>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#10233b77",
          padding: 12,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 620,
            maxHeight: "88%",
            padding: 18,
            borderRadius: 18,
            backgroundColor: c.surface,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", paddingBottom: 10 }}>
            <Text
              accessibilityRole="header"
              style={{ flex: 1, color: c.ink, fontWeight: "700", fontSize: 18 }}
            >
              {reference} · {translation.toUpperCase()}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hide passage"
              onPress={hide}
              style={{ padding: 12 }}
            >
              <Ionicons name="close" size={21} color={c.ink} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12 }}>
            {verses ? (
              verses.map((v) => {
                const layout = readerLayout(v, translation, false);
                return (
                  <View key={v.verse}>
                    {!!layout.superscription && (
                      <Text style={[text, { fontStyle: "italic", textAlign: "center", color: c.muted }]}>
                        {layout.superscription}
                      </Text>
                    )}
                    <Text selectable style={text}>
                      {reading.prefs?.numbers !== false && (
                        <Text style={{ color: reading.accent, fontWeight: "700", fontSize: 14 }}>
                          {v.verse}{" "}
                        </Text>
                      )}
                      {layout.text}
                    </Text>
                  </View>
                );
              })
            ) : (
              <Text style={text}>
                {verses === null
                  ? "Passage unavailable. Close the excerpt and try again."
                  : "Loading passage…"}
              </Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
