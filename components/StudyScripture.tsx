import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import type { BiblePassage, BibleVerse } from "@/data/biblePassage";
import { styles } from "./appStyles";
import type { Reading } from "./ReadingPreferences";
import { ScriptureParagraphs, useScriptureText } from "./ScriptureText";
import { serif } from "./scriptureType";

const darkMarks = { notice: "#304834", question: "#4d3e29", truth: "#56332e", apply: "#253f4d" };
type Mark = { id: keyof typeof darkMarks; background: string; label: string };
type Detail = { key: string; mark?: Mark; memory: boolean; focus: boolean; evidence: boolean; example: boolean };
type Props = {
  reading: Reading;
  passage: BiblePassage;
  details: (verse: BibleVerse) => Detail;
  selected: string[];
  active: string;
  toggle: (key: string) => void;
  children: ReactNode;
  guidance?: string;
};

export function StudyScripture({
  reading,
  passage,
  details,
  selected,
  active,
  toggle,
  children,
  guidance,
}: Props) {
  const { prefs, text, palette: c, accent, blue, size } = reading;
  const paragraph = !!prefs.layout && !selected.length;
  const content = useScriptureText(reading, passage, paragraph);
  const { rows, titles, verseText, speech } = content;
  const activeButton = useRef<View>(null);
  const keyboardSelection = useRef(false);
  useEffect(() => {
    if (keyboardSelection.current) activeButton.current?.focus();
    keyboardSelection.current = false;
  }, [active, passage]);
  function background({ mark, example }: Detail) {
    if (!prefs.marks) return undefined;
    if (mark) return reading.dark ? darkMarks[mark.id] : mark.background;
    if (example) return reading.dark ? "#483e30" : "#f9ecda";
  }
  function labels(d: Detail) {
    return prefs.marks
      ? [d.memory && "Memory", d.focus && "Focus", d.evidence && "Evidence"].filter(Boolean).join(" · ")
      : "";
  }
  return (
    <View style={{ gap: reading.phone ? 6 : 9, maxWidth: reading.maxWidth, width: "100%", alignSelf: "center" }}>
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: serif,
          color: c.ink,
          fontWeight: "700",
          fontSize: reading.phone ? 29 : 34,
          textAlign: "center",
          marginBottom: rows[0]?.layout.superscription ? 0 : 6,
        }}
      >
        {passage.reference}
      </Text>
      {!!guidance && <Text style={{ color: c.ink, fontWeight: "600", lineHeight: 22 }}>{guidance}</Text>}
      {!rows.length ? (
        <Text style={text}>{passage.text.trim()}</Text>
      ) : paragraph ? (
        <ScriptureParagraphs
          reading={reading}
          content={content}
          select={(verse, keyboard) => {
            keyboardSelection.current = !!keyboard;
            toggle(details(verse).key);
          }}
          highlight={(verse) => background(details(verse))}
          indicators={(verse) => {
            const label = labels(details(verse));
            return label ? <Text style={{ fontSize: 13, color: accent, fontWeight: "600" }}> {label}</Text> : null;
          }}
        />
      ) : (
        rows.map(({ verse, layout }) => {
          const d = details(verse);
          const isSelected = selected.includes(d.key);
          const label = labels(d);
          const isActive = isSelected && active === d.key;
          return (
            <View key={d.key}>
              {titles(layout)}
              <Pressable
                ref={isActive ? activeButton : undefined}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={[
                  (isSelected ? "Deselect " : "Select ") +
                    verse.book_name +
                    " " +
                    verse.chapter +
                    ":" +
                    verse.verse,
                  layout.text,
                  prefs.marks && d.mark?.label,
                  label,
                ]
                  .filter(Boolean)
                  .join(". ")}
                onPress={() => toggle(d.key)}
                style={[
                  styles.readerVerseRow,
                  { paddingHorizontal: 0, gap: 6, backgroundColor: background(d) },
                  prefs.marks && d.example && { borderLeftColor: accent, borderLeftWidth: 3 },
                  isSelected && {
                    borderColor: blue,
                    paddingHorizontal: 6,
                    backgroundColor: background(d) ?? (reading.dark ? "#634721" : "#f4dfb6"),
                  },
                ]}
              >
                {prefs.numbers && (
                  <Text
                    style={{
                      color: accent,
                      fontWeight: "700",
                      fontSize: size * 0.58,
                      minWidth: size,
                      lineHeight: text.lineHeight - 4,
                    }}
                  >
                    {verse.verse}
                  </Text>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={text}>{verseText(verse, layout)}</Text>
                  {!!label && <Text style={{ color: accent, fontSize: 13, fontWeight: "600" }}>{label}</Text>}
                </View>
                {isSelected && <Ionicons name="checkmark-circle" size={17} color={blue} />}
              </Pressable>
              {isActive && children}
            </View>
          );
        })
      )}
      {prefs.redLetters && speech === null && (
        <Text style={{ color: c.muted }}>
          Red lettering unavailable. Toggle it in Reading preferences to retry.
        </Text>
      )}
      <Text style={[styles.translationNote, { color: c.muted }]}>
        {passage.translation_name} · {passage.translation_note || "Public Domain"}
      </Text>
    </View>
  );
}
