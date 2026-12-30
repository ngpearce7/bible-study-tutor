import type { MethodsHelpView } from "@/data/help";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";
import {
  fetchBibleApiPassage,
  fetchBsbPassage,
  forgetChapter,
  parseBsbPassageReference,
  type BiblePassage,
} from "@/data/biblePassage";
import { normalizeBibleBookName } from "@/data/bibleLibrary";
import { experience, findMethods, questions } from "@/data/methodFinder";
import { methods, type StudyMethod } from "@/data/methods";
import { theme } from "./theme";

const cards: Record<string, [ImageSourcePropType, string]> = {
  oia: [
    require("../assets/methods/oia.webp"),
    "Notice what the passage says, consider its meaning in context and choose a response.",
  ],
  soap: [
    require("../assets/methods/soap.webp"),
    "Write down a verse, reflect on it in context and turn your response into prayer.",
  ],
  inductive: [
    require("../assets/methods/inductive.webp"),
    "Trace repeated words, follow the structure and test your conclusions against the passage.",
  ],
  lectio: [
    require("../assets/methods/lectio.webp"),
    "Read slowly, meditate on the passage and respond to God in prayer.",
  ],
  read: [
    require("../assets/methods/read.webp"),
    "Explore a short passage and choose one practical step for today.",
  ],
  hear: [
    require("../assets/methods/hear.webp"),
    "Highlight a phrase, explain it in your own words and decide how to respond.",
  ],
  coma: [
    require("../assets/methods/coma.webp"),
    "Work through the context and meaning of a passage together before discussing application.",
  ],
};
const groups: Record<string, string[]> = {
  Beginner: ["oia", "read"],
  Devotional: ["soap", "lectio", "hear"],
  "In depth": ["inductive", "coma"],
  Groups: ["oia", "coma"],
};
const quick = ["All", ...Object.keys(groups)];
// One choice per distinct result set. The quick filters and specific filters
// use the same lookup, regardless of viewport.
const filters: Record<string, string[]> = {
  ...groups,
  "Daily study": ["oia"],
  "Prayer journal": ["soap"],
  "Teaching prep": ["inductive"],
  "Slow reading": ["lectio"],
  "Quick study": ["read"],
  Highlighting: ["hear"],
  Structured: ["coma"],
  Reflective: ["lectio", "hear"],
  "Devotional writing": ["soap", "hear"],
};
const more = Object.keys(filters).filter((name) => !quick.includes(name));
const title = (m: StudyMethod) => (m.id === "inductive" || m.id === "lectio" ? m.name : m.short);
type Props = {
  translation: "bsb" | "web" | "kjv";
  dark: boolean;
  navVisible: boolean;
  help: (view: MethodsHelpView) => ReactNode;
  current: StudyMethod;
  study?: { passage: string; saved: boolean; hasContent: boolean };
  active: StudyMethod | null;
  progress?: { passage: string; index: number; reviewing: boolean };
  filter: string;
  setFilter: (filter: string) => void;
  onDetails: (id: string) => void;
  positionView: (restore: boolean, offset?: number) => void;
  onStart: (id: string) => void;
  onExample: (id: string) => void;
};

function ExampleReading({
  detail,
  translation,
  dark,
}: Pick<Props, "translation" | "dark"> & {
  detail: NonNullable<StudyMethod["detail"]>;
}) {
  const { examplePassage, exampleFocus } = detail;
  const [reading, setReading] = useState<BiblePassage | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const request =
      translation === "bsb"
        ? fetchBsbPassage(examplePassage, signal)
        : fetchBibleApiPassage(examplePassage, translation, signal);
    request
      .then((data) => {
        if (signal.aborted) return;
        const range = parseBsbPassageReference(examplePassage)!;
        const verses = data.verses;
        const start = range.startVerse!;
        const complete =
          data.translation_id?.toLowerCase() === translation &&
          verses?.length === (range.endVerse ?? start) - start + 1 &&
          verses.every(
            (v, i) =>
              normalizeBibleBookName(v.book_name) === range.bookName &&
              v.verse === start + i &&
              v.chapter === range.chapter &&
              v.text.trim(),
          );
        setReading(complete ? data : null);
      })
      .catch(() => {
        if (!signal.aborted) setReading(null);
      });
    return () => controller.abort();
  }, [examplePassage, translation, attempt]);

  const c = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.light.bronzeText;
  const focus = parseBsbPassageReference(exampleFocus)!;
  return (
    <View style={[s.card, { backgroundColor: c.surface, borderColor: c.line, padding: 12, gap: 9 }]}>
      <Text style={[s.label, { color: accent }]}>
        {examplePassage} · {translation}
        {reading && " · " + reading.translation_name}
      </Text>
      {reading === undefined ? (
        <Text accessibilityLiveRegion="polite" style={[s.body, { color: c.muted }]}>
          Loading Scripture…
        </Text>
      ) : reading === null ? (
        <Pressable
          accessibilityRole="button"
          style={s.btn}
          onPress={() => {
            forgetChapter(examplePassage, translation);
            setReading(undefined);
            retry(attempt + 1);
          }}
        >
          <Text style={[s.btnText, { color: accent }]}>Couldn’t load the full passage. Retry</Text>
        </Pressable>
      ) : (
        reading.verses?.map(({ verse, text }) => {
          const marked =
            exampleFocus !== examplePassage &&
            verse >= focus.startVerse! &&
            verse <= (focus.endVerse ?? focus.startVerse!);
          return (
            <Text
              selectable
              key={verse}
              style={{
                color: c.ink,
                fontSize: 17,
                lineHeight: 27,
                fontFamily: Platform.OS === "android" ? "serif" : "Georgia",
              }}
            >
              <Text style={[s.label, { color: accent }]}>{verse} </Text>
              <Text style={marked && { backgroundColor: dark ? theme.dark.selected : "#fff0d6" }}>
                {text}
              </Text>
            </Text>
          );
        })
      )}
    </View>
  );
}

export default function MethodsTab({
  translation,
  dark,
  navVisible,
  help,
  current,
  study,
  active,
  progress,
  filter,
  setFilter,
  onDetails,
  positionView,
  onStart,
  onExample,
}: Props) {
  const [width, setWidth] = useState(0);
  const [panel, setPanel] = useState("");
  const [comparing, setComparing] = useState(false);
  const [pair, setPair] = useState(() => [current, methods.find((m) => m.id !== current.id)!]);
  const [slot, setSlot] = useState<number | null>(null);
  const compareButton = useRef<View>(null);
  const selectors = useRef<(View | null)[]>([]);
  const [finderStep, setFinderStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const finding = panel === "choose";
  const question = questions[finderStep];
  const suggestions = finding && !question ? findMethods(answers) : [];
  const finderButton = useRef<View | null>(null);
  const [expanded, setExpanded] = useState<number[]>([0]);
  const origin = useRef("");
  const trigger = useRef<View | null>(null);
  const back = useRef<View | null>(null);
  const lastLayout = useRef("");
  const c = dark ? theme.dark : theme.light;
  const ink = { color: c.ink };
  const muted = { color: c.muted };
  const accent = dark ? theme.dark.bronze : theme.light.bronzeText;
  const blue = dark ? theme.dark.ink : theme.brand.navy;
  const soft = dark ? theme.dark.raised : theme.light.soft;
  const border = { backgroundColor: c.surface, borderColor: c.line };
  const columns = width >= 960 ? 3 : width >= 630 ? 2 : 1;
  const compact = width < 630;
  const visible = methods.filter((m) => !filters[filter] || filters[filter].includes(m.id));
  const [collapsed, setCollapsed] = useState(false);
  const scripture = useRef<View>(null);
  const radios = useRef<(View | null)[]>([]);
  function choose(index: number) {
    const next = [...answers];
    next[finderStep] = index;
    setAnswers(next);
  }
  function backToScripture() {
    setCollapsed(false);
    requestAnimationFrame(() => {
      const target = scripture.current;
      if (Platform.OS === "web") {
        const node = target as unknown as HTMLElement;
        node?.focus({ preventScroll: true });
        node?.scrollIntoView({ block: "start" });
      } else {
        target?.measureInWindow((_, y) => positionView(false, y));
      }
    });
  }
  function filterChip(name: string) {
    return chip(name, filter === name, () => {
      setFilter(name);
      setPanel("");
    });
  }
  const toggle = (name: string) => setPanel(panel === name ? "" : name);
  const heading = (text: string) => (
    <Text accessibilityRole="header" style={[s.heading, ink]}>
      {text}
    </Text>
  );
  const label = (text: string) => <Text style={[s.label, { color: accent }]}>{text}</Text>;
  const paragraph = (text: string) => <Text style={[s.body, muted]}>{text}</Text>;
  function action(
    text: string,
    press: () => void,
    variant: "plain" | "primary" | "outline" | "study" = "plain",
    name = text,
    open?: boolean,
    reference?: string,
  ) {
    const primary = variant === "primary" || variant === "study";
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={reference ? name + ", " + reference : name}
        aria-expanded={open}
        onPress={press}
        style={({ pressed }) => [
          s.btn,
          variant !== "plain" && s.boxBtn,
          variant === "primary" && { flexGrow: 0 },
          variant === "outline" && { borderColor: c.line, borderWidth: 1 },
          primary && { backgroundColor: theme.brand.navy },
          (reference || variant === "study") && s.studyButton,
          pressed && { opacity: 0.7 },
        ]}
      >
        <Text style={[s.btnText, { color: primary ? "white" : blue }]}>{text}</Text>
        {!!reference && (
          <Text style={{ fontSize: 13, color: primary ? "white" : c.muted, textAlign: "center" }}>
            {reference}
          </Text>
        )}
      </Pressable>
    );
  }
  function chip(text: string, checked: boolean, press: () => void) {
    return (
      <Pressable
        key={text}
        accessibilityRole="button"
        aria-pressed={checked}
        onPress={press}
        style={[
          s.chip,
          { backgroundColor: checked ? theme.brand.navy : soft },
          compact && { paddingHorizontal: 12 },
        ]}
      >
        <Text
          style={{
            color: checked ? "white" : blue,
            fontSize: compact ? 12 : 13,
            fontWeight: "600",
          }}
        >
          {text}
        </Text>
      </Pressable>
    );
  }
  function artwork(m: StudyMethod) {
    return (
      <View style={[s.art, { backgroundColor: soft, borderRadius: active ? 12 : 0 }]}>
        <Image
          accessible={false}
          source={cards[m.id]?.[0]}
          resizeMode="cover"
          style={{ width: "100%", height: "100%" }}
        />
      </View>
    );
  }
  function meta(m: StudyMethod) {
    return (
      <View style={s.meta}>
        <Ionicons name="time-outline" size={16} color={c.muted} />
        <Text style={[s.metaText, muted]}>
          {m.detail?.duration.replace("minutes", "min")} · {m.steps.length} steps
        </Text>
      </View>
    );
  }
  function explore(m: StudyMethod, key = m.id) {
    const currentButton = key === "current";
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={currentButton ? "Current method details" : "Explore " + title(m)}
        ref={origin.current === key ? trigger : undefined}
        onPress={() => {
          origin.current = key;
          setExpanded([0]);
          setCollapsed(false);
          onDetails(m.id);
        }}
        style={
          currentButton
            ? [s.btn, { width: 44 }]
            : [s.btn, s.boxBtn, s.studyButton, { borderColor: c.line, borderWidth: 1 }]
        }
      >
        {currentButton ? (
          <Ionicons name="information-circle-outline" size={20} color={blue} />
        ) : (
          <Text style={[s.btnText, { color: blue }]}>Explore method</Text>
        )}
      </Pressable>
    );
  }
  function studyLabel(m: StudyMethod) {
    if (current.id === m.id) {
      if (study?.saved) return "View saved study";
      if (progress) return progress.reviewing ? "Continue review" : "Continue study";
    }
    return "Use this method";
  }

  function studyAction(m: StudyMethod, detail = false) {
    const text = studyLabel(m);
    return action(
      text,
      () => onStart(m.id),
      "study",
      detail ? text : text + " · " + title(m),
      undefined,
      detail ? study?.passage || "Your passage" : undefined,
    );
  }

  function studyGuidance(m: StudyMethod) {
    const same = current.id === m.id;
    const next =
      same && study?.saved
        ? "returns to your saved study summary."
        : same && progress
          ? "returns to where you left off."
          : "keeps the passage selected in Study. You can change it there.";
    return (
      <View style={[s.panel, { backgroundColor: soft }]}>
        {label("Choose how to study")}
        <Text style={[s.body, muted]}>
          <Text style={[ink, { fontWeight: "700" }]}>Try guided example</Text> opens{" "}
          {m.detail?.examplePassage} at step one with sample answers alongside your own writing.
        </Text>
        <Text style={[s.body, muted]}>
          <Text style={[ink, { fontWeight: "700" }]}>{studyLabel(m)}</Text> {next}
        </Text>
        {study?.hasContent &&
          paragraph("Before replacing your current work, you can keep a draft or cancel.")}
      </View>
    );
  }
  function compareButtonFor(fromFinder = false) {
    return (
      <Pressable
        ref={compareButton}
        accessibilityRole="button"
        accessibilityLabel={fromFinder ? "Compare suggestions" : "Compare"}
        style={s.btn}
        onPress={() => {
          if (fromFinder) setPair(suggestions.map((x) => x.method));
          setComparing(true);
        }}
      >
        <Text style={[s.btnText, { color: blue }]}>{fromFinder ? "Compare suggestions" : "⇄  Compare"}</Text>
      </Pressable>
    );
  }
  function comparisonRow(name: string, value: (m: StudyMethod) => string) {
    return (
      <View style={[s.section, { borderTopWidth: 1, borderColor: c.line, paddingTop: 12 }]}>
        {label(name)}
        <View style={s.columns}>
          {pair.map((m) => (
            <Text
              key={m.id}
              accessibilityLabel={title(m) + ", " + name + ", " + value(m)}
              style={[s.body, ink, { flex: 1 }, compact && { fontSize: 14, lineHeight: 20 }]}
            >
              {value(m)}
            </Text>
          ))}
        </View>
      </View>
    );
  }
  const viewId = active?.id || (comparing ? "comparison" : finding ? "finder-" + finderStep : "library");
  return (
    <View
      style={[s.shell, border, compact && { padding: 14 }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View
        key={viewId}
        style={[s.stack, (active || finding || comparing) && s.detail]}
        onLayout={() => {
          if (lastLayout.current === viewId) return;
          const previous = lastLayout.current;
          const returningFromDetails = methods.some((m) => m.id === previous);
          lastLayout.current = viewId;
          if (Platform.OS === "web" && previous) {
            if (returningFromDetails) trigger.current?.focus();
            else if (previous === "comparison") compareButton.current?.focus();
            else if (active || finding || comparing) back.current?.focus();
            else finderButton.current?.focus();
          }
          positionView(returningFromDetails);
        }}
      >
        {active ? (
          <>
            <View style={s.between}>
              <Pressable ref={back} accessibilityRole="button" onPress={() => onDetails("")} style={s.btn}>
                <Text style={[s.btnText, { color: blue }]}>
                  {comparing ? "‹ Comparison" : finding ? "‹ Suggestions" : "‹ All methods"}
                </Text>
              </Pressable>
              {help("example")}
            </View>
            {artwork(active)}
            <View style={s.section}>
              {label(title(active) === active.name ? "Study method" : active.short)}
              <Text accessibilityRole="header" style={[s.title, ink]}>
                {active.name}
              </Text>
              {meta(active)}
              {paragraph(active.detail?.purpose || active.description)}
            </View>
            <View style={s.section}>
              {heading("When to use it")}
              {paragraph(active.detail?.bestFor.join(" · ") || active.tone)}
            </View>
            {studyGuidance(active)}
            <View>
              {heading("How it works")}
              {active.steps.map((step, i) => {
                const open = expanded.includes(i);
                return (
                  <View key={step.id} style={{ borderBottomWidth: 1, borderColor: c.line }}>
                    <Pressable
                      accessibilityRole="button"
                      aria-expanded={open}
                      style={[s.between, { minHeight: 52 }]}
                      onPress={() =>
                        setExpanded((prev) => (prev.includes(i) ? prev.filter((n) => n !== i) : [...prev, i]))
                      }
                    >
                      <Text
                        style={{
                          color: blue,
                          fontWeight: "700",
                          fontSize: 16,
                          flex: 1,
                        }}
                      >
                        {i + 1}. {step.title}
                      </Text>
                      <Ionicons
                        aria-hidden
                        name={open ? "chevron-up" : "chevron-down"}
                        size={18}
                        color={blue}
                      />
                    </Pressable>
                    {open && (
                      <View style={[s.section, { paddingBottom: 16 }]}>
                        {paragraph(step.action)}
                        {paragraph(step.prompt)}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
            <View style={[s.panel, { backgroundColor: soft }]}>
              {label("Worked example")}
              {paragraph(
                "Read the passage first. These sample answers use paraphrases and show one possible response.",
              )}
              <Text style={[s.body, ink, { fontWeight: "600" }]}>{active.detail?.exampleQuestion}</Text>
              {active.detail && (
                <>
                  <Pressable
                    ref={scripture}
                    accessibilityRole="button"
                    accessibilityLabel={collapsed ? "Show Scripture" : "Collapse Scripture"}
                    aria-expanded={!collapsed}
                    onPress={() => setCollapsed(!collapsed)}
                    style={[
                      s.between,
                      { minHeight: 44 },
                      Platform.OS === "web" && ({ scrollMarginTop: 100 } as object),
                    ]}
                  >
                    <Text style={[s.btnText, { color: blue, flexShrink: 1, textAlign: "left" }]}>
                      {collapsed ? "Show Scripture · " + active.detail.examplePassage : "Collapse Scripture"}
                    </Text>
                    <Ionicons name={collapsed ? "chevron-down" : "chevron-up"} size={18} color={blue} />
                  </Pressable>
                  {!collapsed && (
                    <>
                      {active.detail.exampleFocus !== active.detail.examplePassage &&
                        paragraph("Focus on " + active.detail.exampleFocus)}
                      <ExampleReading
                        key={active.id + translation}
                        detail={active.detail}
                        translation={translation}
                        dark={dark}
                      />
                    </>
                  )}
                </>
              )}
            </View>
            <View style={s.intro}>
              {label("Sample answers")}
              {active.steps.map((step) => (
                <Text key={step.id} style={[s.body, muted]}>
                  <Text style={[ink, { fontWeight: "700" }]}>{step.title}. </Text>
                  {step.example}
                </Text>
              ))}
              {active.detail &&
                action("↑ Back to Scripture", backToScripture, "outline", "Back to Scripture")}
            </View>
            {active.detail?.watchFor && (
              <View style={s.section}>
                {label("Handle Scripture carefully")}
                {paragraph(active.detail.watchFor)}
              </View>
            )}
            <View
              style={[
                s.actions,
                { backgroundColor: c.surface, paddingVertical: 10 },
                Platform.OS === "web" && {
                  position: "sticky" as "relative",
                  bottom: navVisible ? 65 : 0,
                  borderTopWidth: 1,
                  borderColor: c.line,
                },
              ]}
            >
              {action(
                "Try guided example",
                () => onExample(active.id),
                "outline",
                "Try guided example",
                undefined,
                active.detail?.examplePassage,
              )}
              {studyAction(active, true)}
            </View>
          </>
        ) : comparing ? (
          <>
            <View style={s.between}>
              <Pressable
                ref={back}
                accessibilityRole="button"
                style={s.btn}
                onPress={() => {
                  setSlot(null);
                  setComparing(false);
                }}
              >
                <Text style={[s.btnText, { color: blue }]}>
                  {finding ? "‹ Suggestions" : "‹ All methods"}
                </Text>
              </Pressable>
              {help("compare")}
            </View>
            <View style={s.section}>
              {heading("Compare methods")}
              {paragraph("Change either method to compare them without switching your study.")}
            </View>
            <View style={s.columns}>
              {pair.map((m, i) => (
                <Pressable
                  key={i}
                  ref={(el) => {
                    selectors.current[i] = el;
                  }}
                  accessibilityRole="button"
                  aria-expanded={slot === i}
                  accessibilityLabel={"Change " + (i ? "second" : "first") + " method, " + title(m)}
                  onPress={() => setSlot(slot === i ? null : i)}
                  style={[
                    s.card,
                    { flex: 1, backgroundColor: soft, borderColor: slot === i ? blue : c.line },
                  ]}
                >
                  {artwork(m)}
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[s.btnText, ink, { marginTop: 10, fontSize: 16 }]}
                  >
                    {title(m)}
                  </Text>
                  <View style={[s.btn, { marginTop: "auto" }]}>
                    <Text style={[s.btnText, { color: blue }]}>{slot === i ? "Close ▴" : "Change ▾"}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
            {slot !== null && (
              <View style={[s.panel, { backgroundColor: soft }]}>
                {label(slot ? "Second method" : "First method")}
                {methods.map((m) => {
                  const other = m.id === pair[1 - slot].id;
                  const selected = m.id === pair[slot].id;
                  return (
                    <Pressable
                      key={m.id}
                      accessibilityRole="button"
                      disabled={other}
                      aria-pressed={selected}
                      accessibilityLabel={[
                        title(m),
                        m.detail?.duration,
                        m.steps.length + " steps",
                        other ? "already in comparison" : "",
                      ]
                        .join(" ")
                        .trim()}
                      onPress={() => {
                        setPair(pair.map((item, i) => (i === slot ? m : item)));
                        setSlot(null);
                        requestAnimationFrame(() => selectors.current[slot]?.focus());
                      }}
                      style={[s.between, { minHeight: 44, flexWrap: "wrap" }]}
                    >
                      <Text style={[other ? muted : ink, { fontWeight: "700" }]}>
                        {title(m)}
                        {selected ? " ✓" : other ? " · In use" : ""}
                      </Text>
                      {meta(m)}
                    </Pressable>
                  );
                })}
              </View>
            )}
            {comparisonRow("Estimated time", (m) => m.detail!.duration)}
            {comparisonRow("Approach", (m) => cards[m.id][1])}
            {comparisonRow("Best for", (m) => m.detail!.bestFor.slice(0, 2).join(" · "))}
            {comparisonRow("Experience", (m) =>
              experience[0].prefer.includes(m.id)
                ? "Beginner friendly"
                : experience[2].prefer.includes(m.id)
                  ? "Comfortable studying independently"
                  : "Some guided practice",
            )}
            {comparisonRow("Guided steps", (m) =>
              m.steps.map((step, i) => i + 1 + ". " + step.title).join("\n"),
            )}
            {comparisonRow(
              "Writing",
              (m) => m.steps.filter((step) => step.responseType === "text").length + " writing prompts",
            )}
            {comparisonRow("Worked example", (m) => m.detail!.examplePassage)}
            {comparisonRow("What to watch for", (m) => m.detail!.watchFor)}
            <View style={s.columns}>
              {pair.map((m) => (
                <View key={m.id} style={[s.section, { flex: 1 }]}>
                  <Text style={[s.btnText, ink, { marginTop: "auto" }]}>{title(m)}</Text>
                  <View style={s.actions}>{explore(m)}</View>
                  <View style={s.actions}>{studyAction(m)}</View>
                </View>
              ))}
            </View>
            {action("Full comparison guide ↗", () =>
              Linking.openURL("https://biblestudytutor.org/bible-study-methods/compare"),
            )}
          </>
        ) : finding ? (
          <>
            <View style={s.between}>
              <Pressable ref={back} accessibilityRole="button" onPress={() => setPanel("")} style={s.btn}>
                <Text style={[s.btnText, { color: blue }]}>‹ All methods</Text>
              </Pressable>
              {help(question ? "finder" : "suggestions")}
            </View>
            {question ? (
              <>
                <View style={s.section}>
                  {label("Method finder · " + (finderStep + 1) + " of " + questions.length)}
                  <View style={s.bar}>
                    {questions.map((q, i) => (
                      <View
                        key={q.title}
                        style={{
                          flex: 1,
                          height: 5,
                          borderRadius: 4,
                          backgroundColor: i <= finderStep ? blue : c.line,
                        }}
                      />
                    ))}
                  </View>
                  <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[s.title, ink]}>
                    {question.title}
                  </Text>
                  {finderStep === 0 &&
                    paragraph("Choose one goal. You’ll get two suggestions without changing your study.")}
                </View>
                <View style={s.section} accessibilityRole="radiogroup" accessibilityLabel={question.title}>
                  {question.options.map(({ label: option }, i) => {
                    const checked = answers[finderStep] === i;
                    return (
                      <Pressable
                        key={option}
                        accessibilityRole="radio"
                        ref={(node) => {
                          radios.current[i] = node;
                        }}
                        accessibilityLabel={option}
                        accessibilityState={{ checked }}
                        aria-checked={checked}
                        onPress={() => choose(i)}
                        {...(Platform.OS === "web" && {
                          tabIndex: (answers[finderStep] ?? 0) === i ? (0 as const) : (-1 as const),
                          onKeyDown: (event: React.KeyboardEvent) => {
                            const delta = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, " ": 0 }[
                              event.key
                            ];
                            if (delta === undefined || event.altKey || event.metaKey || event.ctrlKey) return;
                            event.preventDefault();
                            const count = question.options.length;
                            const index = (i + delta + count) % count;
                            choose(index);
                            radios.current[index]?.focus();
                          },
                        })}
                        style={[
                          s.option,
                          {
                            backgroundColor: checked ? soft : c.surface,
                            borderColor: checked ? blue : c.line,
                          },
                        ]}
                      >
                        <Ionicons
                          name={checked ? "radio-button-on" : "radio-button-off"}
                          size={20}
                          color={checked ? blue : c.muted}
                        />
                        <Text style={[s.body, ink, { flex: 1, fontWeight: checked ? "700" : "500" }]}>
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={s.actions}>
                  {finderStep > 0 && action("Back", () => setFinderStep(finderStep - 1), "outline")}
                  <Pressable
                    accessibilityRole="button"
                    disabled={answers[finderStep] === undefined}
                    accessibilityState={{
                      disabled: answers[finderStep] === undefined,
                    }}
                    onPress={() => setFinderStep(finderStep + 1)}
                    style={[
                      s.btn,
                      s.boxBtn,
                      {
                        backgroundColor: answers[finderStep] === undefined ? soft : theme.brand.navy,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.btnText,
                        {
                          color: answers[finderStep] === undefined ? c.muted : "white",
                        },
                      ]}
                    >
                      {finderStep === questions.length - 1 ? "See suggestions" : "Next"}
                    </Text>
                  </Pressable>
                </View>
                {paragraph("Your answers stay in this tab and clear when you leave Methods.")}
              </>
            ) : (
              <>
                <View style={s.section}>
                  {label("Method finder")}
                  <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[s.title, ink]}>
                    Your suggestions
                  </Text>
                  {paragraph(questions.map((q, i) => q.options[answers[i]].label).join(" · "))}
                  <View style={s.between}>
                    {action("Edit answers", () => setFinderStep(0))}
                    {action("Start over", () => {
                      setAnswers([]);
                      setFinderStep(0);
                    })}
                  </View>
                </View>
                <View style={[s.intro, !compact && { flexDirection: "row" }]}>
                  {suggestions.map(({ method: m, reason }, i) => (
                    <View key={m.id} style={[s.card, border, !compact && { flex: 1 }]}>
                      {artwork(m)}
                      <View style={s.copy}>
                        {label(i ? "Another option" : "Recommended")}
                        {heading(title(m))}
                        {meta(m)}
                        {paragraph(reason)}
                        <View style={[s.actions, { marginTop: "auto", paddingTop: 6 }]}>
                          {explore(m)}
                          {studyAction(m)}
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
                {suggestions.length === 2 && compareButtonFor(true)}
                {paragraph("Times are approximate. Choose a shorter passage if you’re short on time.")}
              </>
            )}
          </>
        ) : (
          <>
            <View style={s.between}>
              <Text accessibilityRole="header" style={[s.title, ink]}>
                Methods
              </Text>
              {help("library")}
            </View>
            <View style={[s.intro, columns === 3 && { flexDirection: "row" }]}>
              <View
                style={[
                  s.panel,
                  { backgroundColor: soft },
                  columns === 3 && { flex: 1.7 },
                  !compact && s.horizontal,
                ]}
              >
                <View style={[s.section, !compact && { flex: 1 }]}>
                  <View style={[s.between, { marginVertical: -12 }]}>
                    {label(progress ? "Your current study" : "Current method")}
                    {explore(current, "current")}
                  </View>
                  {heading(progress ? progress.passage + " · " + title(current) : title(current))}
                  {progress ? (
                    <>
                      {paragraph(
                        progress.reviewing
                          ? "Review your study"
                          : "Step " +
                              (progress.index + 1) +
                              " of " +
                              current.steps.length +
                              " · " +
                              current.steps[progress.index]?.title,
                      )}
                      <View style={s.bar}>
                        {current.steps.map((step, i) => (
                          <View
                            key={step.id}
                            style={{
                              flex: 1,
                              height: 6,
                              borderRadius: 4,
                              backgroundColor:
                                progress.reviewing || i <= progress.index
                                  ? dark
                                    ? accent
                                    : theme.brand.navy
                                  : dark
                                    ? c.line
                                    : "#cddfea",
                            }}
                          />
                        ))}
                      </View>
                    </>
                  ) : (
                    paragraph(title(current) === current.name ? current.tone : current.name)
                  )}
                </View>
                {action(
                  progress || study?.saved ? studyLabel(current) : "Open study",
                  () => onStart(current.id),
                  "primary",
                )}
              </View>
              <View
                style={[
                  s.panel,
                  { backgroundColor: dark ? theme.dark.selected : "#fcf6ee" },
                  columns === 3 ? { flex: 1 } : compact ? { gap: 0, alignItems: "center" } : s.between,
                ]}
              >
                <View style={columns === 2 && { flex: 1 }}>
                  <Text style={[ink, { fontWeight: "700", fontSize: compact ? 15 : 18 }]}>
                    Unsure where to start?
                  </Text>
                  {columns === 3 && paragraph("Choose a method that fits your goal.")}
                </View>
                <Pressable
                  ref={finderButton}
                  accessibilityRole="button"
                  accessibilityLabel="Help me choose"
                  onPress={() => setPanel("choose")}
                  style={s.btn}
                >
                  <Text style={[s.btnText, { color: blue }]}>✧ Help me choose</Text>
                </Pressable>
              </View>
            </View>
            <View style={s.section}>
              <View style={s.between}>
                {heading("Explore methods")}
                {compareButtonFor()}
              </View>
              <View style={s.wrap}>
                {quick.map(filterChip)}
                {action(
                  panel === "more" ? "Fewer filters ▴" : "More filters ▾",
                  () => toggle("more"),
                  "plain",
                  panel === "more" ? "Fewer filters" : "More filters",
                  panel === "more",
                )}
              </View>
              {panel === "more" && (
                <View style={[s.wrap, border, { borderTopWidth: 1, paddingTop: 12 }]}>
                  {more.map(filterChip)}
                </View>
              )}
              {filter !== "All" && (
                <View style={s.between}>
                  <Text accessibilityLiveRegion="polite" style={[muted, { flexShrink: 1 }]}>
                    {filter} · {visible.length} {visible.length === 1 ? "method" : "methods"}
                  </Text>
                  {action("Clear filter", () => {
                    setFilter("All");
                    setPanel("");
                  })}
                </View>
              )}
            </View>
            <View style={[s.wrap, { gap: 16 }]}>
              {visible.map((m) => (
                <View
                  key={m.id}
                  style={[
                    s.card,
                    border,
                    {
                      width: columns === 1 ? "100%" : (width - 58 - 16 * (columns - 1)) / columns,
                    },
                  ]}
                >
                  {artwork(m)}
                  <View style={s.copy}>
                    <View style={[s.between, { flexWrap: "wrap" }]}>
                      {heading(title(m))}
                      {meta(m)}
                    </View>
                    <Text style={{ fontWeight: "600", fontSize: 14, color: accent }}>
                      {m.id === "inductive"
                        ? "A closer look at the text"
                        : m.id === "lectio"
                          ? "Prayerful reading"
                          : m.name}
                    </Text>
                    {paragraph(cards[m.id]?.[1] || m.description)}
                    <View style={[s.actions, { marginTop: "auto", paddingTop: 6 }]}>
                      {explore(m)}
                      {studyAction(m)}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  shell: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    width: "100%",
    maxWidth: 1190,
    alignSelf: "center",
  },
  stack: { gap: 18 },
  columns: { flexDirection: "row", gap: 16 },
  detail: { width: "100%", maxWidth: 760, alignSelf: "center" },
  title: { fontSize: 25, fontWeight: "800", letterSpacing: -0.6 },
  heading: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  label: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontWeight: "700",
  },
  body: { fontSize: 15, lineHeight: 22 },
  intro: { gap: 14 },
  horizontal: { flexDirection: "row", alignItems: "center" },
  panel: { padding: 16, borderRadius: 15, gap: 10, justifyContent: "center" },
  section: { gap: 9 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  bar: { gap: 5, flexDirection: "row" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  art: { width: "100%", aspectRatio: 2.6, overflow: "hidden" },
  card: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  copy: { padding: 16, gap: 10, flexGrow: 1 },
  meta: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 13, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  btn: { minHeight: 44, justifyContent: "center", alignItems: "center" },
  studyButton: { flexBasis: 0, flexGrow: 1, minWidth: 0, paddingHorizontal: 5, gap: 3 },
  boxBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    flexGrow: 1,
  },
  btnText: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 15,
    borderRadius: 22,
  },
});
