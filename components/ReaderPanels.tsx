import { serif } from "./scriptureType";
import { PassageHistory, type HistoryAccess } from "./PassageHistory";
import { ReaderActivity, type ActivityData } from "./ReaderActivity";
import { BookIntroduction } from "./BookIntroduction";
import { ReaderContext } from "./ReaderContext";
import { ReaderComparison } from "./ReaderComparison";
import type { BiblePassage } from "@/data/biblePassage";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import storage from "@/data/deviceStorage";
import {
  BIBLE_CHAPTER_COUNTS,
  NEW_TESTAMENT_BOOKS,
  OLD_TESTAMENT_BOOKS,
  bibleBooks,
} from "@/data/bibleLibrary";
import { parseReaderJump, readerChapterVerses } from "@/data/readerNavigation";
import { theme } from "./theme";

export { serif };
export type Panel =
  | "Manage reading"
  | "Verse note"
  | "Passage history"
  | "Reader actions"
  | "My Bible activity"
  | "Book introduction"
  | "Passage context"
  | "Compare translations"
  | "Browse Bible"
  | "Translation"
  | "Reading preferences"
  | "";
const choices = {
  font: ["Serif", "Modern"],
  spacing: ["Compact", "Regular", "Relaxed"],
  layout: ["Verses", "Paragraph"],
  width: ["Standard", "Wide"],
  appearance: ["Auto", "Light", "Warm", "Dark"],
};
const defaults = {
  size: 0,
  font: 0,
  spacing: 1,
  layout: 0,
  width: 0,
  appearance: 0,
  numbers: true,
  headings: true,
  redLetters: false,
  marks: true,
};
type Prefs = typeof defaults;
export function useReading(profile: string, phone: boolean, appDark: boolean) {
  const key = "bible-study-tutor-reader-style-" + profile;
  const [saved, setSaved] = useState({ key: "", value: defaults });
  const prefs = saved.key === key ? saved.value : defaults;
  useEffect(() => {
    let stale = false;
    storage
      .getItem(key)
      .then((raw) => {
        if (!raw || stale) return;
        const obj = JSON.parse(raw);
        const value = { ...defaults };
        for (const k of Object.keys(choices) as (keyof typeof choices)[]) {
          if (Number.isInteger(obj[k]) && choices[k][obj[k]]) value[k] = obj[k];
        }
        if (Number.isInteger(obj.size) && obj.size >= 15 && obj.size <= 32) value.size = obj.size;
        value.numbers = obj.numbers !== false;
        value.headings = obj.headings !== false;
        value.redLetters = obj.redLetters === true;
        value.marks = obj.marks !== false;
        setSaved((prev) => (prev.key === key ? prev : { key, value }));
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [key]);
  function change(update: Partial<Prefs>) {
    const value = { ...prefs, ...update };
    setSaved({ key, value });
    storage.setItem(key, JSON.stringify(value)).catch(() => {});
  }
  const dark = prefs.appearance === 3 || (!prefs.appearance && appDark);
  const warm = prefs.appearance === 2;
  const palette = dark
    ? theme.dark
    : warm
      ? { ...theme.light, surface: "#fff8e9", page: "#f5ead5", soft: "#f3e7d0", line: "#dfd1ba", ink: "#352817", muted: "#705c43" }
      : theme.light;
  const size = prefs.size || (phone ? 18 : 22);
  return {
    prefs,
    change,
    dark,
    warm,
    palette,
    size,
    phone,
    activeFill: dark ? theme.dark.bronze : theme.brand.navy,
    activeText: dark ? theme.dark.page : theme.light.surface,
    blue: dark ? palette.ink : theme.brand.navy,
    accent: dark ? theme.dark.bronze : theme.light.bronzeText,
    maxWidth: prefs.width ? 970 : 735,
    text: {
      fontSize: size,
      lineHeight: Math.round(size * [1.38, 1.62, 1.92][prefs.spacing]),
      fontFamily: prefs.font ? undefined : serif,
      color: palette.ink,
    },
  };
}
export type Reading = ReturnType<typeof useReading>;

type Recent = { book: string; chapter: number; reference: string };
type Props = {
  activity?: ActivityData;
  passageHistory?: HistoryAccess;
  actions?: {
    show: (panel: Panel) => void;
    study: () => void;
    help: () => void;
    studyLabel: string;
    navigation?: { items: string[]; index: number };
    travel: (direction: number) => void;
  };
  panel: Exclude<Panel, "">;
  passage: BiblePassage | null;
  selection: number[];
  limited: boolean;
  compare: () => void;
  close: () => void;
  reading: Reading;
  book: string;
  chapter: number;
  read: Record<string, number[]>;
  translation: "bsb" | "web" | "kjv";
  translations: { id: Props["translation"]; name: string; label: string }[];
  selectTranslation: (value: string) => void;
  history: Recent[];
  openRecent: (item: Recent) => void;
  children?: React.ReactNode;
  onKeyword: (s: string) => void;
};
export function ReaderPanels({
  activity,
  passageHistory,
  actions,
  panel,
  passage,
  selection,
  limited,
  compare,
  close,
  reading,
  book,
  chapter,
  read,
  translation,
  translations,
  selectTranslation,
  history,
  openRecent,
  children,
  onKeyword,
}: Props) {
  const { prefs, change, size, phone, dark, accent, blue, palette: c } = reading;
  const [intro, setIntro] = useState(panel === "Book introduction");
  const [query, setQuery] = useState("");
  const [testament, setTestament] = useState(Number(NEW_TESTAMENT_BOOKS.includes(book)));
  const [selected, setSelected] = useState("");
  const [number, setNumber] = useState(0);
  const [verses, setVerses] = useState<number[]>([]);
  const [error, setError] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const comparing = panel === "Compare translations";
  const settings = panel === "Reading preferences";
  const menu = panel === "Reader actions";
  const typed = query.trim();
  const q = /^\d{1,3}$/.test(typed) && +typed > 0 && +typed <= BIBLE_CHAPTER_COUNTS[book]
    ? book + " " + typed : typed;
  const jump = parseReaderJump(q);
  const books = typed
    ? bibleBooks.filter((b) => b.toLowerCase().includes(typed.toLowerCase()))
    : testament
      ? NEW_TESTAMENT_BOOKS
      : OLD_TESTAMENT_BOOKS;
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (!number) return;
    const controller = new AbortController();
    setError(false);
    setVerses([]);
    readerChapterVerses(selected, number, translation, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setVerses(rows.map((v) => v.verse));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [selected, number, translation]);
  function open(text: string) {
    close();
    onKeyword(text);
  }
  function chooseBook(name: string) {
    setQuery("");
    setSelected(name);
    setTestament(Number(NEW_TESTAMENT_BOOKS.includes(name)));
  }
  function submit() {
    if (!q) return;
    if (!jump && books.length === 1) chooseBook(books[0]);
    else open(q);
  }
  function label(t: string) {
    return (
      <Text style={{ fontWeight: "700", fontSize: 12, letterSpacing: 1, color: accent, marginTop: 6 }}>
        {t.toUpperCase()}
      </Text>
    );
  }
  function button(
    t: string,
    fn: () => void,
    chosen = false,
    kind: "num" | "segment" | "full" = "full",
    name = t,
    completed = false,
  ) {
    return (
      <Pressable
        key={t}
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityState={{ selected: chosen }}
        onPress={fn}
        style={{
          alignItems: "center",
          justifyContent: "center",
          minHeight: kind === "segment" ? 37 : 44,
          paddingHorizontal: 4,
          borderRadius: 10,
          backgroundColor: chosen ? reading.activeFill : undefined,
          borderWidth: kind === "segment" ? 0 : 1,
          borderColor: c.line,
          width:
            kind === "num" ? (phone ? "14%" : "9%") : undefined,
          flex: kind === "segment" ? 1 : undefined,
        }}
      >
        <Text
          style={{
            fontWeight: "600",
            fontSize: kind === "segment" ? 13 : 14,
            color: chosen ? reading.activeText : blue,
            textAlign: "center",
          }}
        >
          {t}
        </Text>
        {completed && (
          <View aria-hidden style={{
            position: "absolute", bottom: 4, width: 5, height: 5, borderRadius: 3,
            backgroundColor: chosen ? reading.activeText : accent,
          }} />
        )}
      </Pressable>
    );
  }
  const row = { flexDirection: "row", gap: 6, flexWrap: "wrap" } as const;
  function segments(items: string[], index: number, fn: (i: number) => void) {
    return (
      <View
        style={{
          flexDirection: "row",
          padding: 4,
          borderRadius: 13,
          backgroundColor: "soft" in c ? c.soft : c.raised,
        }}
      >
        {items.map((t, i) => button(t, () => fn(i), i === index, "segment"))}
      </View>
    );
  }
  const line = {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  } as const;
  function action(icon: keyof typeof Ionicons.glyphMap, text: string, run: () => void) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={text} onPress={run}
        style={[line, { gap: 12, minHeight: 50, borderTopWidth: 1, borderColor: c.line }]}>
        <Ionicons name={icon} color={accent} size={19} />
        <Text style={{ flex: 1, fontWeight: "600", fontSize: 15, color: blue }}>{text}</Text>
        <Ionicons name="chevron-forward" color={c.muted} size={15} />
      </Pressable>
    );
  }
  const title = intro ? "Introduction to " + (selected || book) : selected ? selected + (number ? " " + number : "") : panel;
  return (
    <Modal visible transparent accessibilityLabel={title} animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          backgroundColor: dark ? "#00000099" : "#10233b44",
          justifyContent: phone ? "flex-end" : "center",
          alignItems: !phone && settings ? "flex-end" : "center",
          paddingHorizontal: phone ? 0 : 32,
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            zIndex: 1,
            width: "100%",
            maxWidth: intro ? 1056 : comparing ? 1140 : settings || menu ? 405 : 620,
            maxHeight: "92%",
            backgroundColor: c.surface,
            borderRadius: 20,
            paddingHorizontal: phone ? 17 : 24,
            paddingTop: 10,
            paddingBottom: phone ? 32 : 18,
          }}
        >
          <View style={line}>
            {intro && selected ? (
              button("‹ Back to chapters", () => setIntro(false))
            ) : (
              <Text
                accessibilityRole="header"
                style={{ flex: 1, fontSize: 21, fontWeight: "700", color: c.ink }}
              >
                {intro ? "Book introduction" : selected ? panel : title}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close reader panel"
              onPress={close}
              style={{ padding: 12 }}
            >
              <Ionicons name="close-outline" size={22} color={blue} />
            </Pressable>
          </View>
          {panel === "Passage context" ? (
            passage?.verses?.length ? (
              <ReaderContext
                key={book + chapter + translation + passage.reference}
                book={book}
                chapter={chapter}
                reading={reading}
                translation={translation}
                verses={passage.verses}
                selection={selection}
                limited={limited}
              />
            ) : (
              <Text style={{ color: c.muted }}>Open a passage to explore its context.</Text>
            )
          ) : comparing ? (
            passage?.verses?.length ? (
              <ReaderComparison
                key={book + chapter + translation + passage.reference}
                reading={reading}
                book={book}
                chapter={chapter}
                passage={passage}
                primary={translation}
                translations={translations}
                selection={selection}
                limited={limited}
              />
            ) : (
              <Text style={{ color: c.muted }}>Open a passage in the reader to compare translations.</Text>
            )
          ) : (
            <ScrollView
              key={String(intro)}
              ref={scroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
            >
              {panel === "Manage reading" || panel === "Verse note" ? children : menu && actions ? (
                <View>
                  {action("book-outline", "Introduction to " + book, () => actions.show("Book introduction"))}
                  {!selection.length && (
                    <>
                      {action("git-branch-outline", "Context and cross-references", () => actions.show("Passage context"))}
                      {action("create-outline", actions.studyLabel, () => { close(); actions.study(); })}
                    </>
                  )}
                  {!!selection.length && action("albums-outline", "Passage history", () => actions.show("Passage history"))}
                  {action("time-outline", "My Bible activity", () => actions.show("My Bible activity"))}
                  {action("settings-outline", "Manage reading", () => actions.show("Manage reading"))}
                  {action("help-circle-outline", "Reader help", () => { close(); actions.help(); })}
                  {[-1, 1].map(direction => {
                    const nav = actions.navigation;
                    const target = nav?.items[nav.index + direction];
                    return target ? (
                      <View key={direction}>
                        {action(direction < 0 ? "arrow-back" : "arrow-forward",
                          (direction < 0 ? "Back to " : "Forward to ") + target,
                          () => { close(); actions.travel(direction); })}
                      </View>
                    ) : null;
                  })}
                </View>
              ) : panel === "Passage history" && activity && passageHistory ? (
                <activity.Boundary resetKey={String(activity.profile?.profileId)}
                  fallback={<Text style={{ color: c.muted }}>Couldn’t load passage history. Close and reopen to retry.</Text>}>
                  <PassageHistory key={book + chapter + String(activity.locked)} {...passageHistory}
                    activity={activity} book={book} chapter={chapter}
                    verses={selection.length ? selection : limited ? passage?.verses?.map(v => v.verse) : []}
                    reading={reading} segments={segments} button={button}
                    unlock={() => { close(); passageHistory.unlock(); }} />
                </activity.Boundary>
              ) : panel === "My Bible activity" && activity ? (
                <>
                  {actions && action("albums-outline", "Passage history", () => actions.show("Passage history"))}
                  {actions && action("settings-outline", "Manage bookmarks, notes, progress & plans", () => actions.show("Manage reading"))}
                  <ReaderActivity {...activity} reading={reading} history={history} open={open} button={button} segments={segments} />
                </>
              ) : intro ? (
                <BookIntroduction key={(selected || book) + translation} book={selected || book} reading={reading} translation={translation} label={label} button={button} />
              ) : settings ? (
                <>
                  {label("Text size")}
                  <View style={line}>
                    {Platform.OS === "web" ? (
                      <input
                        type="range"
                        aria-label="Text size"
                        style={{ width: "80%", accentColor: reading.activeFill }}
                        min={15}
                        max={32}
                        value={size}
                        onChange={(e) => change({ size: +e.target.value })}
                      />
                    ) : (
                      <View style={row}>
                        {button(" A− ", () => change({ size: Math.max(15, size - 1) }))}
                        {button(" A+ ", () => change({ size: Math.min(32, size + 1) }))}
                      </View>
                    )}
                    <Text style={{ color: c.ink }}>{size} px</Text>
                  </View>
                  {(Object.keys(choices) as (keyof typeof choices)[]).map((k, i) =>
                    phone && k === "width" ? null : (
                      <View key={k} style={{ gap: 8 }}>
                        {label(
                          ["Typeface", "Line spacing", "Reading layout", "Reading width", "Appearance"][i],
                        )}
                        {segments(choices[k], prefs[k], (n) => change({ [k]: n }))}
                      </View>
                    ),
                  )}
                  {(["numbers", "headings", "redLetters", "marks"] as const).map((k) => {
                    const name = { numbers: "Verse numbers", headings: "Section headings", redLetters: "Words of Jesus in red", marks: "Highlights & annotations" }[k];
                    return (
                      <View key={k} style={line}>
                        <Text style={{ color: c.ink, fontWeight: "600", flexShrink: 1 }}>{name}</Text>
                        <Switch
                          accessibilityLabel={name}
                          trackColor={{ true: reading.activeFill, false: dark ? "#746e65" : "#8494a3" }}
                          {...(Platform.OS === "web" ? { activeThumbColor: reading.activeText } : {})}
                          thumbColor={dark && prefs[k] ? theme.dark.page : "white"}
                          value={prefs[k]}
                          onValueChange={(v) => change({ [k]: v })}
                        />
                      </View>
                    );
                  })}
                  <View style={line}>
                    {button("  Reset  ", () => change(defaults))}
                    {button("  Done  ", close, true)}
                  </View>
                </>
              ) : panel === "Translation" ? (
                <>
                  {button("Compare translations", compare)}
                  {translations.map((t) =>
                    button(
                      t.label + " · " + t.name,
                      () => {
                        selectTranslation(t.id);
                        close();
                      },
                      translation === t.id,
                    ),
                  )}
                </>
              ) : (
                <>
                  <View>
                    <TextInput
                      accessibilityLabel="Find a Bible book, reference or words"
                      placeholder="Book, reference or words"
                      placeholderTextColor={c.muted}
                      autoCorrect={false}
                      value={query}
                      onChangeText={(v) => {
                        setNumber(0);
                        setSelected("");
                        setQuery(v);
                      }}
                      onSubmitEditing={submit}
                      returnKeyType="search"
                      style={{
                        fontSize: 16,
                        minHeight: 48,
                        paddingLeft: 42,
                        paddingRight: 10,
                        color: c.ink,
                        borderWidth: 1,
                        borderColor: c.line,
                        borderRadius: 12,
                      }}
                    />
                    <View pointerEvents="none" aria-hidden style={{ position: "absolute", left: 12, top: 0, bottom: 0, justifyContent: "center" }}>
                      <Ionicons name="search-outline" size={20} color={c.muted} />
                    </View>
                  </View>
                  {q
                    ? button(jump ? "Open " + q : "Search Scripture for “" + q + "”", () => open(q), true)
                    : null}
                  {selected ? (
                    <>
                      <View style={line}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={number ? "Back to chapters" : "Back to books"}
                          onPress={() => number ? setNumber(0) : setSelected("")}
                          style={{ ...line, width: number ? 92 : 74, justifyContent: "flex-start", gap: 4 }}
                        >
                          <Ionicons name="chevron-back" size={17} color={blue} />
                          <Text style={{ fontWeight: "600", color: blue }}>{number ? "Chapters" : "Books"}</Text>
                        </Pressable>
                        <Text accessibilityRole="header" style={{ flex: 1, fontWeight: "700", textAlign: "center", color: c.ink }}>
                          {title}
                        </Text>
                        {number ? <View style={{ width: 92 }} /> : (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={"Introduction to " + selected}
                            onPress={() => setIntro(true)}
                            style={{ ...line, width: 74, justifyContent: "flex-end", gap: 5 }}
                          >
                            <Ionicons name="book-outline" size={17} color={blue} />
                            <Text style={{ color: blue, fontWeight: "600" }}>Intro</Text>
                          </Pressable>
                        )}
                      </View>
                      {number ? (
                        <>
                          {button("Read whole chapter", () => open(title), true)}
                          {label("Jump to verse")}
                          {error || !verses.length ? (
                            <Text style={{ color: c.muted }}>
                              {error
                                ? "Couldn’t load the verse list. Open the chapter to retry."
                                : "Loading verses…"}
                            </Text>
                          ) : (
                            <View style={row}>
                              {verses.map((v) =>
                                button(String(v), () => open(title + ":" + v), false, "num", "Verse " + v),
                              )}
                            </View>
                          )}
                        </>
                      ) : (
                        <>
                          <Text style={{ color: c.muted, fontSize: 13 }}>
                            {read[selected]?.length || 0} of {BIBLE_CHAPTER_COUNTS[selected]} read · A dot marks a read chapter.
                          </Text>
                          <View style={row}>
                            {Array.from({ length: BIBLE_CHAPTER_COUNTS[selected] }, (_, i) => {
                              const n = i + 1,
                                done = read[selected]?.includes(n);
                              return button(
                                String(n),
                                () => setNumber(n),
                                selected === book && chapter === n,
                                "num",
                                selected + " chapter " + n + (done ? ", read" : ""),
                                done,
                              );
                            })}
                          </View>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      {!q && (
                        <>
                          {history.length > 1 && (
                            <>
                              {label("Recent passages")}
                              <View style={row}>
                                {history.slice(1, 4).map((item) => (
                                  <Pressable
                                    key={item.reference}
                                    accessibilityRole="button"
                                    accessibilityLabel={item.reference}
                                    onPress={() => {
                                      close();
                                      openRecent(item);
                                    }}
                                    style={({ pressed }) => ({
                                      ...line, gap: 6, maxWidth: "100%", paddingHorizontal: 11, borderRadius: 24,
                                      backgroundColor: pressed ? c.selected : "soft" in c ? c.soft : c.raised,
                                    })}
                                  >
                                    <Ionicons name="time-outline" size={16} color={blue} />
                                    <Text style={{ flexShrink: 1, color: blue, fontSize: 13, fontWeight: "600" }}>{item.reference}</Text>
                                  </Pressable>
                                ))}
                              </View>
                            </>
                          )}
                          {label("Choose a book")}
                          {segments(["Old Testament", "New Testament"], testament, setTestament)}
                        </>
                      )}
                      <View style={row}>
                        {books.map((b) => (
                          <Pressable
                            key={b}
                            accessibilityRole="button"
                            accessibilityLabel={b}
                            accessibilityState={{ selected: b === book }}
                            onPress={() => chooseBook(b)}
                            style={({ pressed }) => ({
                              ...line,
                              width: phone ? "48%" : "32%",
                              paddingHorizontal: 10,
                              paddingVertical: 6,
                              borderRadius: 10,
                              borderWidth: 1,
                              borderColor: c.line,
                              backgroundColor: b === book
                                ? reading.warm ? "#f3dfbc" : c.selected
                                : pressed ? ("soft" in c ? c.soft : c.raised) : c.surface,
                            })}
                          >
                            <Text style={{ flex: 1, color: blue, fontSize: 14, fontWeight: "600" }}>{b}</Text>
                            <Ionicons name="chevron-forward" size={15} color={blue} />
                          </Pressable>
                        ))}
                      </View>
                    </>
                  )}
                </>
              )}
            </ScrollView>
          )}
        </View>
        <Pressable style={{ position: "absolute", inset: 0 }} accessible={false} tabIndex={-1} onPress={close} />
      </View>
    </Modal>
  );
}
