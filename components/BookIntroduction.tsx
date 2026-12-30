import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { loadBookIntroduction, type BookIntroduction as Guide } from "@/data/bookIntroductions";
import { fetchBibleApiPassage, fetchBsbPassage, type BibleVerse } from "@/data/biblePassage";
import { normalizeBibleBookName } from "@/data/bibleLibrary";
import { jumpVerses, parseReaderJump } from "@/data/readerNavigation";
import type { Reading } from "./ReaderPanels";

type Props = {
  book: string;
  translation: "bsb" | "web" | "kjv";
  reading: Reading;
  label: (title: string) => React.ReactNode;
  button: (title: string, press: () => void) => React.ReactNode;
};

export function BookIntroduction({ book, translation, reading, label, button }: Props) {
  const [guide, setGuide] = useState<Guide | null>();
  const [retry, refresh] = useState(0);
  const [show, toggle] = useState(false);
  const [verses, setVerses] = useState<BibleVerse[] | null>();
  const { palette: c, text } = reading;
  const body = {
    color: c.ink,
    fontSize: Math.max(16, reading.size - 3),
    lineHeight: Math.max(24, text.lineHeight - 4),
  };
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
  const reference = guide ? normalizeBibleBookName(book) + " " + guide.reference : "";
  useEffect(() => {
    if (!show) return;
    const ref = parseReaderJump(reference);
    if (!ref?.valid || !ref.start) {
      setVerses(null);
      return;
    }
    const controller = new AbortController();
    setVerses(undefined);
    const { start, end } = ref;
    const request =
      translation === "bsb"
        ? fetchBsbPassage(reference, controller.signal)
        : fetchBibleApiPassage(reference, translation, controller.signal);
    request
      .then((passage) => {
        const excerpt = jumpVerses(passage.verses || [], start, end);
        if (!controller.signal.aborted) setVerses(excerpt.length ? excerpt : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setVerses(null);
      });
    return () => controller.abort();
  }, [show, reference, translation]);
  if (!guide)
    return guide === null ? (
      button("Introduction unavailable. Retry", () => refresh((n) => n + 1))
    ) : (
      <Text style={body}>Loading introduction…</Text>
    );
  return (
    <>
      {label(guide.genre)}
      <Text style={body}>{guide.setting}</Text>
      {label("Book outline")}
      {guide.outline.map((part) => (
        <View key={part} style={{ borderLeftWidth: 3, borderColor: reading.accent, paddingLeft: 12 }}>
          <Text style={body}>{part}</Text>
        </View>
      ))}
      {label("Explore " + reference)}
      <Text style={body}>{guide.question}</Text>
      {button(show ? "Hide passage" : "Read " + reference + " · " + translation.toUpperCase(), () =>
        toggle(!show),
      )}
      {show &&
        (verses ? (
          verses.map((v) => (
            <Text key={v.verse} selectable style={text}>
              <Text style={{ color: reading.accent, fontWeight: "700", fontSize: 14 }}>{v.verse} </Text>
              {v.text}
            </Text>
          ))
        ) : (
          <Text style={body}>
            {verses === null ? "Passage unavailable. Close the excerpt and try again." : "Loading passage…"}
          </Text>
        ))}
    </>
  );
}
