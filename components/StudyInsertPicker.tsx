import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type RefObject } from "react";
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import type { BiblePassage, BibleVerse } from "@/data/biblePassage";
import { studyExcerpts, type StudyInsert } from "@/data/studyVerseActions";
import { studyPalette, w } from "./StudyWorkspace";
import { useScriptureText } from "./ScriptureText";
import type { Reading } from "./ReadingPreferences";

type Props = {
  passage: BiblePassage | null;
  reading: Reading;
  dark: boolean;
  suggested: BibleVerse[];
  insert: RefObject<StudyInsert | null>;
};

export function StudyInsertPicker(props: Props) {
  const [open, setOpen] = useState(false);
  const available = !!props.passage?.verses?.length;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Insert Scripture"
        accessibilityState={{ disabled: !available }}
        disabled={!available}
        style={[w.format, !available && { opacity: 0.45 }]}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
      >
        <Ionicons
          name="book-outline"
          color={studyPalette(props.dark).ink}
          size={19}
        />
      </Pressable>
      {open && available && props.passage && (
        <Picker
          {...props}
          passage={props.passage}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function Picker({
  passage,
  reading,
  dark,
  suggested,
  insert,
  close,
}: Props & { passage: BiblePassage; close: () => void }) {
  const c = studyPalette(dark);
  const [chosen, setChosen] = useState(() => new Set(suggested));
  const [error, setError] = useState(false);
  const { rows, verseText } = useScriptureText(reading, passage, false);
  const selected = rows
    .filter((row) => chosen.has(row.verse))
    .map((row) => row.verse);
  function submit() {
    if (!selected.length) return;
    if (insert.current?.(studyExcerpts(selected, passage.translation_id)))
      close();
    else setError(true);
  }
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      onRequestClose={close}
      accessibilityLabel="Insert Scripture"
    >
      <View style={w.overlay}>
        <View
          accessibilityViewIsModal
          style={[w.dialog, { backgroundColor: c.surface }]}
        >
          <View style={w.row}>
            <View style={{ flex: 1 }}>
              <Text
                accessibilityRole="header"
                style={[w.title, { color: c.ink }]}
              >
                Insert Scripture
              </Text>
              <Text style={{ color: c.muted }}>
                {passage.reference} · {passage.translation_id.toUpperCase()}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel Scripture insertion"
              onPress={close}
              style={w.icon}
            >
              <Ionicons name="close-outline" size={24} color={c.blue} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{
              backgroundColor: reading.palette.surface,
              borderRadius: 12,
            }}
          >
            {rows.map(({ verse, layout }) => {
              const checked = chosen.has(verse);
              const ref =
                verse.book_name + " " + verse.chapter + ":" + verse.verse;
              return (
                <Pressable
                  key={ref}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  accessibilityLabel={ref + ". " + layout.text}
                  onPress={() => {
                    const next = new Set(chosen);
                    if (checked) next.delete(verse);
                    else next.add(verse);
                    setChosen(next);
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 10,
                    padding: 12,
                    minHeight: 48,
                    borderWidth: 1,
                    borderRadius: 10,
                    borderColor: checked ? reading.blue : "transparent",
                  }}
                >
                  <Ionicons
                    name={checked ? "checkbox" : "square-outline"}
                    size={22}
                    color={reading.blue}
                  />
                  <Text style={[reading.text, { flex: 1 }]}>
                    {reading.prefs.numbers && (
                      <Text
                        style={{
                          color: reading.accent,
                          fontSize: 14,
                          fontWeight: "700",
                        }}
                      >
                        {verse.verse}{" "}
                      </Text>
                    )}
                    {verseText(verse, layout)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {error && (
            <Text accessibilityRole="alert" style={{ color: c.ink }}>
              The editor is still loading. Try again.
            </Text>
          )}
          <View
            style={[
              w.row,
              { justifyContent: "space-between", flexWrap: "wrap" },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => setChosen(new Set())}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <Text style={{ color: c.blue, fontWeight: "600" }}>Clear</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!selected.length}
              accessibilityState={{ disabled: !selected.length }}
              onPress={submit}
              style={{
                minHeight: 44,
                paddingHorizontal: 16,
                justifyContent: "center",
                backgroundColor: c.blue,
                borderRadius: 10,
                opacity: selected.length ? 1 : 0.5,
              }}
            >
              <Text style={{ color: c.surface, fontWeight: "700" }}>
                {selected.length
                  ? "Insert " +
                    selected.length +
                    (selected.length === 1 ? " verse" : " verses")
                  : "Select verses"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
