import Ionicons from "@expo/vector-icons/Ionicons";
import { type ReactNode, type ComponentProps } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { methods, type StudyMethod } from "@/data/methods";
import { theme } from "./theme";
import { ReadingPreferences, type Reading } from "./ReadingPreferences";
import { BookIntroduction } from "./BookIntroduction";
import { OriginalLanguage } from "./ReaderContext";
import { languageChapters } from "@/data/studyResources";
import { displayBibleBookName } from "@/data/bibleLibrary";
import type { BibleVerse } from "@/data/biblePassage";
import { serif } from "./scriptureType";

type Icon = ComponentProps<typeof Ionicons>["name"];
export type StudyPanel =
  | "Study actions"
  | "Study method"
  | "Choose passage"
  | "Study steps"
  | "Reading preferences"
  | "Study drafts"
  | "Resources"
  | "Passage context"
  | "Compare translations"
  | "Book introduction"
  | "Original language"
  | "Tutor feedback"
  | "";
export function studyPanelProps(active: boolean, pane: "Scripture" | "Notebook") {
  return active && Platform.OS === "web"
    ? { nativeID: "study-panel-" + pane, role: "tabpanel" as const,
        "aria-labelledby": "study-tab-" + pane, tabIndex: 0 as const }
    : {};
}

export function studyPalette(dark: boolean) {
  return dark
    ? {
        ...theme.dark,
        soft: "#2b2c2f",
        blue: "#c7def4",
        gold: theme.dark.bronze,
        active: "#253b50",
        on: theme.light.ink,
      }
    : {
        ...theme.light,
        blue: theme.brand.navy,
        gold: theme.light.bronzeText,
        active: theme.light.selected,
        on: theme.light.surface,
      };
}
export function Tool({
  label,
  icon,
  dark,
  onPress,
  expanded,
}: {
  label: string;
  icon: Icon;
  dark: boolean;
  onPress: () => void;
  expanded?: boolean;
}) {
  const c = studyPalette(dark);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={[w.tool, expanded && { backgroundColor: c.active }]}
    >
      <Ionicons name={icon} size={17} color={c.blue} />
      <Text style={{ color: c.blue, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}
type Props = {
  dark: boolean;
  compact: boolean;
  focus: boolean;
  toggleFocus: () => void;
  review: boolean;
  method: StudyMethod;
  selectMethod: (id: string) => void;
  index: number;
  jump: (i: number) => void;
  status: (i: number) => string;
  book: boolean;
  switchPane: (v: boolean) => void;
  reference: string;
  query: string;
  setQuery: (v: string) => void;
  apply: () => void;
  translation: "bsb" | "kjv" | "web";
  verses: BibleVerse[];
  selected: BibleVerse[];
  tutor: ReactNode;
  passageTools: ReactNode;
  translations: ReactNode;
  help: () => void;
  reading: Reading;
  panel: StudyPanel;
  open: (p: StudyPanel) => void;
  saved: string;
  actions: ReactNode;
  drafts: ReactNode;
  resources: ReactNode;
};
export function StudyHeader(p: Props) {
  const { dark, compact, method, index, book, panel, open } = p,
    c = studyPalette(dark);
  const close = () => open("");
  const detail =
    panel === "Passage context" ||
    panel === "Compare translations" ||
    panel === "Book introduction" ||
    panel === "Original language";
  const drawer = detail || panel === "Resources";
  const currentBook = displayBibleBookName(p.verses[0]?.book_name || "");
  const back = () => open("Resources");
  const run = (action: () => void) => () => {
    close();
    action();
  };
  const caret = <Ionicons name="chevron-down" size={15} color={c.blue} />;
  const text = { color: c.blue, fontWeight: "600" as const };
  const step = method.steps[index];
  const progress = "Step " + (index + 1) + " of " + method.steps.length;
  const apply = () => {
    if (p.query.trim()) {
      close();
      p.apply();
    }
  };
  const row = (title: string, fn: () => void, selected?: boolean, detail?: string, icon?: Icon) => (
    <Pressable
      key={title}
      onPress={fn}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[w.option, { borderTopColor: c.line }]}
    >
      {icon && <Ionicons name={icon} size={20} color={c.gold} />}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[text, { fontSize: 16 }]}>{title}</Text>
        {!!detail && <Text style={{ color: c.muted, lineHeight: 20 }}>{detail}</Text>}
      </View>
      {selected && <Ionicons name="checkmark" size={20} color={c.blue} />}
    </Pressable>
  );
  const focusLabel = p.focus ? "Turn study focus mode off" : "Turn study focus mode on";
  const aa = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Reading preferences"
      style={w.icon}
      onPress={() => open("Reading preferences")}
    >
      <Text style={[text, { fontFamily: serif, fontSize: 21 }]}>Aa</Text>
    </Pressable>
  );
  return (
    <>
      <View
        style={[
          w.header,
          {
            paddingHorizontal: compact ? 10 : 22,
            paddingVertical: compact ? 6 : 14,
          },
        ]}
      >
        {!compact && (
          <Text accessibilityRole="header" style={[w.title, { color: c.ink, marginRight: 12 }]}>
            Study
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Choose passage and translation, " + p.reference + " " + p.translation}
          onPress={() => open("Choose passage")}
          style={[
            w.picker,
            !compact && {
              borderColor: c.line,
              borderWidth: 1,
              paddingHorizontal: 12,
            },
          ]}
        >
          {!compact && <Ionicons name="book-outline" size={21} color={c.gold} />}
          <Text style={[text, { flexShrink: 1, fontSize: compact ? 15 : 16 }]}>
            {p.reference} <Text style={{ fontSize: 12, color: c.muted }}>{p.translation.toUpperCase()}</Text>
          </Text>
          {caret}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Change study method, " + method.name}
          onPress={() => open("Study method")}
          style={[
            w.picker,
            { flexShrink: 0 },
            !compact && {
              borderColor: c.line,
              borderWidth: 1,
              paddingHorizontal: 12,
            },
          ]}
        >
          <Text style={text}>{method.short}</Text>
          {caret}
        </Pressable>
        <View style={{ flex: 1 }} />
        {!compact && !!p.saved && (
          <Text accessibilityLiveRegion="polite" style={{ color: c.muted, fontSize: 13 }}>
            {p.saved}
          </Text>
        )}
        {!compact && (
          <Pressable accessibilityRole="button" onPress={p.help} style={w.icon}>
            <Text style={text}>Help</Text>
          </Pressable>
        )}
        {!compact && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={focusLabel}
            onPress={p.toggleFocus}
            style={w.icon}
          >
            <Ionicons name={p.focus ? "contract-outline" : "expand-outline"} size={21} color={c.blue} />
          </Pressable>
        )}
        {compact && !!p.saved && (
          <View accessibilityLiveRegion="polite" accessible accessibilityLabel={p.saved}>
            <Ionicons
              name={p.saved.startsWith("Saving") ? "cloud-upload-outline" : "checkmark-circle-outline"}
              color={c.gold}
              size={16}
            />
          </View>
        )}
        {compact && aa}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Study actions"
          style={w.icon}
          onPress={() => open("Study actions")}
        >
          <Ionicons name="ellipsis-horizontal" size={23} color={c.blue} />
        </Pressable>
      </View>
      {!p.review &&
        (compact ? (
          <View style={{ paddingHorizontal: 16, gap: 9, paddingBottom: 12 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={step.title + ", " + progress + ", choose step"}
              onPress={() => open("Study steps")}
              style={[w.row, { minHeight: 44 }]}
            >
              <Text style={[text, { color: c.ink, fontSize: 17, flexShrink: 1 }]}>{step.title}</Text>
              {caret}
              <Text style={{ marginLeft: "auto", color: c.muted }}>{progress}</Text>
            </Pressable>
            <View style={{ height: 5, backgroundColor: c.line, borderRadius: 4 }}>
              <View
                style={{
                  height: 5,
                  borderRadius: 4,
                  backgroundColor: c.blue,
                  width: `${((index + 1) * 100) / method.steps.length}%`,
                }}
              />
            </View>
            <View
              accessibilityRole="tablist"
              accessibilityLabel="Study workspace"
              style={{
                flexDirection: "row",
                borderRadius: 30,
                padding: 4,
                backgroundColor: c.soft,
                marginTop: 5,
              }}
            >
              {["Scripture", "Notebook"].map((title, i) => {
                const selected = book === (i === 0);
                return (
                  <Pressable
                    key={title}
                    accessibilityRole="tab"
                    accessibilityLabel={title}
                    nativeID={"study-tab-" + title}
                    {...(Platform.OS === "web" && {
                      "aria-selected": selected,
                      "aria-controls": "study-panel-" + title,
                      tabIndex: selected ? 0 as const : -1 as const,
                      onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
                        if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
                        event.preventDefault();
                        const nextBook = event.key === "Home" || (event.key !== "End" && i === 1);
                        p.switchPane(nextBook);
                        document.getElementById(nextBook ? "study-tab-Scripture" : "study-tab-Notebook")?.focus();
                      },
                    })}
                    accessibilityState={{ selected }}
                    onPress={() => p.switchPane(i === 0)}
                    style={[
                      w.tool,
                      {
                        flex: 1,
                        borderRadius: 26,
                        backgroundColor: selected ? c.blue : undefined,
                      },
                    ]}
                  >
                    <Ionicons
                      name={i === 0 ? "book-outline" : "create-outline"}
                      size={17}
                      color={selected ? c.on : c.blue}
                    />
                    <Text style={[text, { color: selected ? c.on : c.blue, flexShrink: 1 }]}>{title}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View
            style={[
              w.row,
              {
                backgroundColor: c.soft,
                paddingHorizontal: 18,
                paddingVertical: 10,
              },
            ]}
          >
            {method.steps.map((item, i) => {
              const state = p.status(i),
                current = i === index;
              return (
                <View key={item.id} style={[w.row, { flex: 1 }]}>
                  {i > 0 && <View style={{ height: 2, backgroundColor: c.line, flex: 1 }} />}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Step " + (i + 1) + ", " + item.title + ", " + state}
                    accessibilityState={{ selected: current }}
                    onPress={() => p.jump(i)}
                    style={[
                      w.row,
                      {
                        minHeight: 44,
                        flexShrink: 1,
                        marginHorizontal: "auto",
                      },
                    ]}
                  >
                    <View
                      style={[
                        w.circle,
                        {
                          backgroundColor: current ? c.blue : state === "completed" ? c.active : c.surface,
                          borderColor: current ? c.blue : c.line,
                        },
                      ]}
                    >
                      {state === "completed" ? (
                        <Ionicons name="checkmark" size={18} color={c.blue} />
                      ) : (
                        <Text style={[text, { color: current ? c.on : c.muted }]}>
                          {state === "skipped" ? "–" : i + 1}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={{
                        color: current ? c.blue : c.muted,
                        fontWeight: current ? "700" : "600",
                        flexShrink: 1,
                      }}
                    >
                      {item.id === "read" && method.id === "oia" ? "Read" : item.title}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      {panel === "Reading preferences" ? (
        <ReadingPreferences reading={p.reading} close={close} />
      ) : (
        !!panel && (
          <Modal transparent visible onRequestClose={detail ? back : close} animationType="fade">
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              style={[w.overlay, drawer && { alignItems: "flex-end", padding: 0 }]}
            >
              <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
              <View
                accessibilityViewIsModal
                style={[
                  w.dialog,
                  { backgroundColor: c.surface },
                  drawer && {
                    height: "100%",
                    maxHeight: "100%",
                    maxWidth: compact ? "100%" : 540,
                    borderRadius: 0,
                  },
                ]}
              >
                <View style={[w.row, { justifyContent: "space-between" }]}>
                  {detail && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Back to resources"
                      onPress={back}
                      style={w.icon}
                    >
                      <Ionicons name="chevron-back" size={22} color={c.blue} />
                    </Pressable>
                  )}
                  <Text
                    accessibilityRole="header"
                    accessibilityLiveRegion="polite"
                    style={[w.title, { color: c.ink, flexShrink: 1 }]}
                  >
                    {panel}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={close}
                    style={w.icon}
                  >
                    <Ionicons name="close" size={23} color={c.blue} />
                  </Pressable>
                </View>
                <ScrollView
                  key={panel}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingBottom: 24 }}
                >
                  {panel === "Study method" &&
                    methods.map((item) =>
                      row(
                        item.short,
                        run(() => p.selectMethod(item.id)),
                        method.id === item.id,
                        item.name + " · " + (item.detail?.duration || item.tone),
                      ),
                    )}
                  {panel === "Study steps" &&
                    method.steps.map((item, i) =>
                      row(
                        i + 1 + " · " + item.title,
                        run(() => p.jump(i)),
                        i === index,
                        p.status(i),
                      ),
                    )}
                  {panel === "Choose passage" && (
                    <View style={{ gap: 14, paddingVertical: 10 }}>
                      <TextInput
                        accessibilityLabel={
                          p.focus ? "Bible passage reference in focus mode" : "Bible passage reference"
                        }
                        value={p.query}
                        onChangeText={p.setQuery}
                        onSubmitEditing={apply}
                        placeholder="John 15:1-11 or Ps 23"
                        placeholderTextColor={c.muted}
                        style={{
                          minHeight: 48,
                          padding: 12,
                          fontSize: 16,
                          borderRadius: 12,
                          borderColor: c.line,
                          borderWidth: 1,
                          color: c.ink,
                        }}
                      />
                      <Text style={[w.label, { color: c.gold }]}>Translation</Text>
                      {p.translations}
                      <Pressable
                        accessibilityRole="button"
                        disabled={!p.query.trim()}
                        onPress={apply}
                        style={[
                          w.tool,
                          {
                            backgroundColor: c.blue,
                            opacity: p.query.trim() ? 1 : 0.5,
                          },
                        ]}
                      >
                        <Text style={[text, { color: c.on }]}>Use this Bible passage</Text>
                      </Pressable>
                    </View>
                  )}
                  {panel === "Study actions" && (
                    <>
                      {!!p.saved && <Text style={{ color: c.muted, marginVertical: 10 }}>{p.saved}</Text>}
                      {row(
                        "Resources",
                        () => open("Resources"),
                        undefined,
                        "Context, translations, study helps and plans",
                        "library-outline",
                      )}
                      {row(focusLabel, run(p.toggleFocus), undefined, undefined, "expand-outline")}
                      {row("Study Help", run(p.help), undefined, undefined, "help-circle-outline")}
                      {p.actions}
                    </>
                  )}
                  {panel === "Study drafts" && p.drafts}
                  {panel === "Resources" && (
                    <>
                      <Text
                        style={{
                          color: c.gold,
                          fontWeight: "700",
                          paddingBottom: 12,
                        }}
                      >
                        {p.reference}
                      </Text>
                      {currentBook ? (
                        <>
                          {row(
                            "Context and cross-references",
                            () => open("Passage context"),
                            undefined,
                            undefined,
                            "git-branch-outline",
                          )}
                          {row(
                            "Compare translations",
                            () => open("Compare translations"),
                            undefined,
                            undefined,
                            "git-compare-outline",
                          )}
                          {row(
                            "Introduction to " + currentBook,
                            () => open("Book introduction"),
                            undefined,
                            undefined,
                            "book-outline",
                          )}
                          {row(
                            "Original language",
                            () => open("Original language"),
                            undefined,
                            undefined,
                            "language-outline",
                          )}
                        </>
                      ) : (
                        <Text style={{ color: c.muted }}>
                          Passage tools are available once Scripture loads.
                        </Text>
                      )}
                      {row(
                        "Tutor feedback",
                        () => open("Tutor feedback"),
                        undefined,
                        undefined,
                        "chatbubbles-outline",
                      )}
                      {p.resources}
                    </>
                  )}
                  {panel === "Tutor feedback" && p.tutor}
                  {(panel === "Passage context" || panel === "Compare translations") && p.passageTools}
                  {panel === "Book introduction" && currentBook && (
                    <View
                      style={{
                        backgroundColor: p.reading.palette.surface,
                        padding: 10,
                        borderRadius: 12,
                      }}
                    >
                      <BookIntroduction
                        key={currentBook}
                        book={currentBook}
                        translation={p.translation}
                        reading={p.reading}
                        label={(title) => <Text style={[w.label, { color: p.reading.accent }]}>{title}</Text>}
                        button={(title, press) => row(title, press)}
                      />
                    </View>
                  )}
                  {panel === "Original language" && (
                    <View
                      style={{
                        backgroundColor: p.reading.palette.surface,
                        gap: 12,
                        padding: 8,
                      }}
                    >
                      {languageChapters(p.selected.length ? p.selected : p.verses).map((group) => (
                        <View key={group.book + group.chapter} style={{ gap: 8 }}>
                          <Text style={{ color: p.reading.blue, fontWeight: "700" }}>
                            {group.book} {group.chapter}
                          </Text>
                          <OriginalLanguage embedded {...group} reading={p.reading} />
                        </View>
                      ))}
                    </View>
                  )}
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </Modal>
        )
      )}
    </>
  );
}
export const w = StyleSheet.create({
  format: {
    minHeight: 44,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 5 },
  picker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 44,
    flexShrink: 1,
    minWidth: 44,
    borderRadius: 12,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  tool: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 5,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    width: 29,
    height: 29,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  title: { fontSize: 23, fontWeight: "700", letterSpacing: -0.5 },
  label: {
    textTransform: "uppercase",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  overlay: {
    flex: 1,
    backgroundColor: "#08182e66",
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  dialog: {
    width: "100%",
    maxWidth: 530,
    maxHeight: "90%",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 19,
    gap: 10,
  },
  option: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    minHeight: 50,
    paddingVertical: 13,
    borderTopWidth: 1,
  },
  pane: { flex: 1, minWidth: 0, padding: 24, gap: 14 },
  mobile: { padding: 15, paddingTop: 6, gap: 12, minWidth: 0 },
});
