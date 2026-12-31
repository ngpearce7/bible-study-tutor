import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import type { BiblePassage, BibleVerse } from "@/data/biblePassage";
import { readerChapterVerses } from "@/data/readerNavigation";
import { compareRows } from "@/data/readerComparison";
import type { Reading } from "./ReaderPanels";

type Edition = { id: "bsb" | "web" | "kjv"; label: string; name: string };
type Props = {
  reading: Reading;
  passage: BiblePassage;
  book: string;
  chapter: number;
  primary: Edition["id"];
  translations: Edition[];
  selection: number[];
  limited: boolean;
};

export function ReaderComparison({
  reading,
  passage,
  book,
  chapter,
  primary,
  translations,
  selection,
  limited,
}: Props) {
  const { palette: c, blue, accent, text } = reading;
  const { width } = useWindowDimensions();
  const others = translations.filter((t) => t.id !== primary);
  const [choice, choose] = useState(0);
  const [selectedOnly, setSelectedOnly] = useState(selection.length > 0);
  const [attempt, retry] = useState(0);
  const [loaded, setLoaded] = useState<Record<string, BibleVerse[] | null>>({});
  const editions = [
    translations.find((t) => t.id === primary)!,
    ...(choice === 2 ? others : [others[choice]]),
  ];
  const stacked = width < (choice === 2 ? 940 : 720);
  useEffect(() => {
    const controller = new AbortController();
    const targets = translations.filter((t) => t.id !== primary);
    for (const t of choice === 2 ? targets : [targets[choice]]) {
      readerChapterVerses(book, chapter, t.id, controller.signal)
        .catch(() => null)
        .then((verses) => {
          if (!controller.signal.aborted) setLoaded((prev) => ({ ...prev, [t.id]: verses }));
        });
    }
    return () => controller.abort();
  }, [book, chapter, primary, translations, choice, attempt]);
  const rows = compareRows(
    editions.map((t, i) => (i === 0 ? passage.verses || [] : loaded[t.id] || [])),
    chapter,
    selectedOnly ? selection : [],
    limited,
  );
  const failed = editions.slice(1).filter((t) => loaded[t.id] === null);
  const pending = editions.slice(1).some((t) => loaded[t.id] === undefined);
  const scope = limited ? "Reading" : "Chapter";
  return (
    <>
      <View style={{ gap: 8, paddingVertical: 6 }}>
        <Text style={{ color: blue, fontWeight: "700", fontSize: 16 }}>
          {passage.reference} · {editions[0].label}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={{ color: c.muted, fontWeight: "600" }}>Compare with</Text>
          {[...others.map((t) => t.label), "Both"].map((label, i) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: choice === i }}
              accessibilityLabel={"Compare with " + label}
              onPress={() => choose(i)}
              style={{
                flex: 1,
                minHeight: 44,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 10,
                borderWidth: 1,
                borderColor: c.line,
                backgroundColor: choice === i ? reading.activeFill : c.surface,
              }}
            >
              <Text style={{ fontWeight: "700", color: choice === i ? reading.activeText : blue }}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {!!selection.length && (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ color: c.muted }}>{selectedOnly ? selection.length + " selected" : scope}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectedOnly(!selectedOnly)}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <Text style={{ color: blue, fontWeight: "700" }}>
                {selectedOnly ? "Show full " + scope.toLowerCase() : "Show selection"}
              </Text>
            </Pressable>
          </View>
        )}
        {pending && (
          <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>
            Loading translations…
          </Text>
        )}
        {!!failed.length && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLoaded((prev) => Object.fromEntries(Object.entries(prev).filter(([, v]) => v)));
              retry((n) => n + 1);
            }}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text accessibilityLiveRegion="polite" style={{ color: blue, fontWeight: "700" }}>
              Couldn’t load {failed.map((t) => t.label).join(" and ")}. Retry
            </Text>
          </Pressable>
        )}
      </View>
      <ScrollView showsVerticalScrollIndicator={false} key={String(selectedOnly)} contentContainerStyle={{ paddingBottom: 16 }}>
        <Text style={{ color: c.muted, paddingBottom: 12, lineHeight: 20 }}>
          {editions.map((t) => t.label + " · " + t.name).join("\n")}
        </Text>
        {rows.map((row) => (
          <View
            key={row.number}
            style={{
              borderTopWidth: 1,
              borderColor: c.line,
              paddingVertical: 14,
              flexDirection: stacked ? "column" : "row",
              gap: stacked ? 12 : 24,
            }}
          >
            {editions.map((t, i) => {
              const value = row.texts[i];
              return (
                <View key={t.id} style={{ flex: stacked ? undefined : 1, minWidth: 0, gap: 4 }}>
                  <Text style={{ color: accent, fontWeight: "700", fontSize: 13 }}>
                    {t.label} · {row.number}
                  </Text>
                  <Text selectable style={value ? text : { color: c.muted, fontStyle: "italic" }}>
                    {value ||
                      (i && loaded[t.id] === undefined
                        ? "…"
                        : i && loaded[t.id] === null
                          ? "Unavailable"
                          : "No text at this verse number")}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
        <Text style={{ color: c.muted }}>
          Public domain · Verses are paired by number. Numbering can vary between translations.
        </Text>
      </ScrollView>
    </>
  );
}
