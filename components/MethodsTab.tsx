import Ionicons from "@expo/vector-icons/Ionicons";
import { useRef, useState, type ReactNode } from "react";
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
const labels = Array.from(new Set(methods.flatMap((m) => m.labels || [])));
const goals = [
  ["10 minutes", "read"],
  ["I want to pray", "lectio"],
  ["Go deeper", "inductive"],
  ["Reflect", "hear"],
  ["Group study", "coma"],
];
const title = (m: StudyMethod) => (m.id === "inductive" || m.id === "lectio" ? m.name : m.short);
type Props = {
  dark: boolean;
  navVisible: boolean;
  help: ReactNode;
  current: StudyMethod;
  active: StudyMethod | null;
  progress?: { passage: string; index: number; reviewing: boolean };
  filter: string;
  setFilter: (filter: string) => void;
  onDetails: (id: string) => void;
  positionView: (restore: boolean) => void;
  onStart: (id: string) => void;
  onExample: (id: string) => void;
};

export default function MethodsTab({
  dark,
  navVisible,
  help,
  current,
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
  const [goal, setGoal] = useState("");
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
  const selected = methods.find((m) => m.id === goal);
  const visible = methods.filter(
    (m) => filter === "All" || (groups[filter]?.includes(m.id) ?? m.labels?.includes(filter.slice(4))),
  );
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
    variant: "plain" | "primary" | "outline" = "plain",
    name = text,
    open?: boolean,
  ) {
    const primary = variant === "primary";
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        aria-expanded={open}
        onPress={press}
        style={({ pressed }) => [
          s.btn,
          variant !== "plain" && s.boxBtn,
          primary && { flexGrow: 0 },
          variant === "outline" && { borderColor: c.line, borderWidth: 1 },
          primary && { backgroundColor: theme.brand.navy },
          pressed && { opacity: 0.7 },
        ]}
      >
        <Text style={[s.btnText, { color: primary ? "white" : blue }]}>{text}</Text>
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
          compact && { paddingHorizontal: width >= 350 ? 7 : 9 },
        ]}
      >
        <Text style={{ color: checked ? "white" : blue, fontSize: compact ? 12 : 13, fontWeight: "600" }}>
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
          onDetails(m.id);
        }}
        style={
          currentButton
            ? [s.btn, { width: 44 }]
            : [s.btn, s.boxBtn, { borderColor: c.line, borderWidth: 1, flexGrow: 1 }]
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
  const viewId = active?.id || "library";
  return (
    <View
      style={[s.shell, border, compact && { padding: 14 }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View
        key={viewId}
        style={[s.stack, active && s.detail]}
        onLayout={() => {
          if (lastLayout.current === viewId) return;
          const returning = !!lastLayout.current;
          lastLayout.current = viewId;
          if (Platform.OS === "web" && returning) {
            if (active) back.current?.focus();
            else trigger.current?.focus();
          }
          positionView(!active && returning);
        }}
      >
        {active ? (
          <>
            <View style={s.between}>
              <Pressable ref={back} accessibilityRole="button" onPress={() => onDetails("")} style={s.btn}>
                <Text style={[s.btnText, { color: blue }]}>‹ All methods</Text>
              </Pressable>
              {help}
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
                      <Text style={{ color: blue, fontWeight: "700", fontSize: 16, flex: 1 }}>
                        {i + 1}. {step.title}
                      </Text>
                      <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={blue} />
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
              {heading(active.detail?.examplePassage || "Psalm 23")}
              {(active.detail?.exampleWalkthrough || active.steps.map((step) => step.example)).map((line) => {
                const split = line.indexOf(": ");
                return (
                  <Text key={line} style={[s.body, muted]}>
                    {split < 0 ? (
                      line
                    ) : (
                      <>
                        <Text style={[ink, { fontWeight: "700" }]}>{line.slice(0, split)}. </Text>
                        {line.slice(split + 2)}
                      </>
                    )}
                  </Text>
                );
              })}
            </View>
            {active.detail?.watchFor && (
              <View style={s.section}>
                {label("Watch for")}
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
              {action("Try example", () => onExample(active.id), "outline")}
              {action("Start study →", () => onStart(active.id), "primary")}
            </View>
          </>
        ) : (
          <>
            <View style={s.between}>
              <Text accessibilityRole="header" style={[s.title, ink]}>
                Methods
              </Text>
              {help}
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
                {action(progress ? "Continue study →" : "Open study →", () => onStart(current.id), "primary")}
              </View>
              <View
                style={[
                  s.panel,
                  { backgroundColor: dark ? theme.dark.selected : "#fcf6ee" },
                  columns === 3 ? { flex: 1 } : s.between,
                ]}
              >
                <View style={columns !== 3 && { flex: 1 }}>
                  <Text style={[ink, { fontWeight: "700", fontSize: compact ? 15 : 18 }]}>
                    Unsure where to start?
                  </Text>
                  {columns === 3 && paragraph("Choose a method that fits your goal.")}
                </View>
                {action(
                  "✧  Help me choose",
                  () => toggle("choose"),
                  "plain",
                  "Help me choose",
                  panel === "choose",
                )}
              </View>
            </View>
            {panel === "choose" && (
              <View style={[s.panel, { borderColor: c.line, borderWidth: 1 }]}>
                {heading("What would you like to do?")}
                <View style={s.wrap}>{goals.map(([text, id]) => chip(text, goal === id, () => setGoal(id)))}</View>
                {selected && (
                  <>
                    <Text accessibilityLiveRegion="polite" style={[s.body, ink]}>
                      {title(selected)} · {cards[selected.id][1]}
                    </Text>
                    <View style={s.actions}>
                      {explore(selected, "suggestion")}
                      {action("Start →", () => onStart(selected.id), "primary")}
                    </View>
                  </>
                )}
              </View>
            )}
            <View style={s.section}>
              <View style={s.between}>
                {heading("Explore methods")}
                <View style={s.horizontal}>
                  {action("⇄  Compare", () => toggle("compare"), "plain", "Compare", panel === "compare")}
                  {compact && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="More filters"
                      aria-expanded={panel === "more"}
                      onPress={() => toggle("more")}
                      style={[s.btn, { width: 44 }]}
                    >
                      <Ionicons name="options-outline" size={19} color={panel === "more" ? accent : blue} />
                    </Pressable>
                  )}
                </View>
              </View>
              {panel === "compare" && (
                <View style={[s.panel, { backgroundColor: soft }]}>
                  {methods.map((m) => (
                    <View key={m.id} style={[s.between, { flexWrap: "wrap" }]}>
                      <Text style={[ink, { fontWeight: "600" }]}>{title(m)}</Text>
                      {meta(m)}
                    </View>
                  ))}
                  {action("Full comparison guide ↗", () =>
                    Linking.openURL("https://biblestudytutor.org/bible-study-methods/compare"),
                  )}
                </View>
              )}
              <View style={[s.wrap, compact && { gap: 4 }]}>
                {quick.map((g) =>
                  chip(g, g === filter, () => {
                    setFilter(g);
                    setPanel("");
                  }),
                )}
                {(!compact || !quick.includes(filter)) &&
                  chip(
                    quick.includes(filter) ? "More ▾" : filter.slice(4) + " ▾",
                    panel === "more" || !quick.includes(filter),
                    () => toggle("more"),
                  )}
              </View>
              {panel === "more" && (
                <View style={s.wrap}>
                  {labels.map((g) =>
                    chip(g, filter === "tag:" + g, () => {
                      setFilter("tag:" + g);
                      setPanel("");
                    }),
                  )}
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
                    { width: columns === 1 ? "100%" : (width - 58 - 16 * (columns - 1)) / columns },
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
                      {action("Start →", () => onStart(m.id), "primary", "Start " + title(m))}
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
  shell: { borderRadius: 18, borderWidth: 1, padding: 28, width: "100%", maxWidth: 1190, alignSelf: "center" },
  stack: { gap: 18 },
  detail: { width: "100%", maxWidth: 760, alignSelf: "center" },
  title: { fontSize: 25, fontWeight: "800", letterSpacing: -0.6 },
  heading: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, flexShrink: 1 },
  label: { fontSize: 12, textTransform: "uppercase", letterSpacing: 0.8, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
  intro: { gap: 14 },
  horizontal: { flexDirection: "row", alignItems: "center" },
  panel: { padding: 16, borderRadius: 15, gap: 10, justifyContent: "center" },
  section: { gap: 9 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  bar: { gap: 5, flexDirection: "row" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  art: { width: "100%", aspectRatio: 2.6, overflow: "hidden" },
  card: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  copy: { padding: 16, gap: 10, flexGrow: 1 },
  meta: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 13, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  btn: { minHeight: 44, justifyContent: "center", alignItems: "center" },
  boxBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, flexGrow: 1 },
  btnText: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  chip: { minHeight: 40, justifyContent: "center", paddingHorizontal: 15, borderRadius: 22 },
});
