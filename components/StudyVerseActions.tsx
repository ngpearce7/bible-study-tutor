import Ionicons from "@expo/vector-icons/Ionicons";
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  Platform,
  useWindowDimensions,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import type { BiblePassage } from "@/data/biblePassage";
import type { Reading } from "./ReadingPreferences";
import { useScriptureText } from "./ScriptureText";

type Icon = ComponentProps<typeof Ionicons>["name"];
type Action = { label: string; icon: Icon; run: () => void };
type Props = {
  reading: Reading;
  reference: string;
  clear: () => void;
  pin?: Action;
  insert?: () => boolean;
  methodAction?: Action;
  memory: Action;
  print: () => void;
  preferences: () => void;
  single: boolean;
  marked: boolean;
  hasNotes: boolean;
  remove: () => void;
  highlights: (forNote: boolean) => ReactNode;
  note: ReactNode;
  status: string;
};

export function StudyVerseActions(p: Props) {
  const { palette: c, blue, accent, prefs } = p.reading;
  const [panel, setPanel] = useState<
    "highlight" | "note" | "more" | "remove" | "retry" | ""
  >("");
  const { width } = useWindowDimensions();
  const compact = width < 390 && !!p.insert && prefs.marks;
  const actionBar = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const frame = requestAnimationFrame(() => {
      const el = actionBar.current as unknown as HTMLElement | null;
      if (!el || !el.getBoundingClientRect().height) return;
      // Leave space for the fixed navigation on phones and the reader pane on desktop.
      el.style.scrollMarginBottom = p.reading.phone ? "88px" : "12px";
      el.style.scrollMarginTop = p.reading.phone ? "76px" : "12px";
      el.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [panel, p.marked, p.reading.phone, width]);
  const noteAction = {
    label: "Note",
    icon: "document-text-outline",
    run: () => toggle("note"),
  } as const;
  const showNote = prefs.marks && p.single;
  const secondary = p.methodAction ?? (showNote ? noteAction : p.memory);
  function toggle(value: typeof panel) {
    setPanel(panel === value ? "" : value);
  }
  function tool({ label, icon, run }: Action, expanded?: boolean) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={expanded === undefined ? undefined : { expanded }}
        onPress={run}
        style={{
          flexGrow: 1,
          flexBasis: 50,
          minHeight: 48,
          padding: 3,
          gap: 3,
          borderRadius: 9,
          backgroundColor: expanded ? c.surface : undefined,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={icon} size={18} color={blue} />
        <Text
          style={{
            color: blue,
            fontSize: 12,
            fontWeight: "600",
            textAlign: "center",
          }}
        >
          {label}
        </Text>
      </Pressable>
    );
  }
  const row = {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 4,
  } as const;
  const info = { color: c.muted, fontSize: 14, lineHeight: 20 } as const;
  return (
    <View
      ref={actionBar}
      style={{
        backgroundColor: "soft" in c ? c.soft : c.raised,
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 12,
        padding: 8,
        gap: 5,
      }}
    >
      <View style={row}>
        <Text
          style={{
            flex: 1,
            color: c.ink,
            fontSize: 16,
            fontWeight: "700",
            paddingLeft: 5,
          }}
        >
          {p.reference}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear selected verses"
          onPress={p.clear}
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="close-outline" size={22} color={blue} />
        </Pressable>
      </View>
      <View style={row}>
        {p.pin && tool(p.pin)}
        {p.insert &&
          tool({
            label: "Insert",
            icon: "enter-outline",
            run: () => {
              if (!p.insert?.()) setPanel("retry");
            },
          })}
        {prefs.marks &&
          tool(
            {
              label: "Highlight",
              icon: "color-palette-outline",
              run: () => toggle("highlight"),
            },
            panel === "highlight",
          )}
        {!compact &&
          tool(
            secondary,
            secondary === noteAction ? panel === "note" : undefined,
          )}
        {tool(
          {
            label: "More",
            icon: "ellipsis-horizontal",
            run: () => toggle("more"),
          },
          panel === "more",
        )}
      </View>
      {panel === "more" && (
        <View
          style={[
            row,
            { borderTopWidth: 1, borderColor: c.line, paddingTop: 6 },
          ]}
        >
          {compact && tool(secondary)}
          {p.methodAction && showNote && tool(noteAction)}
          {secondary !== p.memory && tool(p.memory)}
          {tool({ label: "Print", icon: "print-outline", run: p.print })}
        </View>
      )}
      {!prefs.marks && (
        <Pressable
          accessibilityRole="button"
          onPress={p.preferences}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Text style={{ color: blue, textAlign: "center" }}>
            Highlights hidden · Reading preferences
          </Text>
        </Pressable>
      )}
      {prefs.marks &&
        (panel === "highlight" || (panel === "note" && !p.marked)) && (
          <>
            {panel === "note" && (
              <Text style={info}>
                Choose a highlight to attach your verse note.
              </Text>
            )}
            {p.highlights(panel === "note")}
            {p.marked && (
              <Pressable
                accessibilityRole="button"
                onPress={() => (p.hasNotes ? setPanel("remove") : p.remove())}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <Text style={{ color: accent, fontWeight: "600" }}>Unmark</Text>
              </Pressable>
            )}
          </>
        )}
      {prefs.marks && panel === "note" && p.marked && p.note}
      {prefs.marks && panel === "remove" && (
        <>
          <Text style={info}>
            Removing these highlights also deletes the attached verse notes.
          </Text>
          <View style={row}>
            {tool({
              label: "Cancel",
              icon: "arrow-back-outline",
              run: () => setPanel("highlight"),
            })}
            {tool({
              label: "Remove highlights and notes",
              icon: "trash-outline",
              run: p.remove,
            })}
          </View>
        </>
      )}
      {panel === "retry" && (
        <Text accessibilityRole="alert" style={info}>
          The editor isn’t ready. Try Insert again when it loads.
        </Text>
      )}
      {!!p.status && (
        <Text accessibilityLiveRegion="polite" style={info}>
          {p.status}
        </Text>
      )}
    </View>
  );
}

export function PinnedScripture({
  reading,
  passage,
  clear,
}: {
  reading: Reading;
  passage: BiblePassage;
  clear: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const { palette: c, blue, accent, text, prefs } = reading;
  const { rows, verseText } = useScriptureText(reading, passage, false);
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderColor: c.line,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Pinned Scripture, " + passage.reference}
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)}
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            minHeight: 46,
          }}
        >
          <Ionicons name="pin" size={17} color={accent} />
          <Text
            style={{
              flexShrink: 1,
              color: blue,
              fontSize: 15,
              fontWeight: "700",
            }}
          >
            {passage.reference} · {passage.translation_id.toUpperCase()}
          </Text>
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={16}
            color={blue}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unpin all Scripture"
          onPress={clear}
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="close-outline" size={22} color={blue} />
        </Pressable>
      </View>
      {expanded && (
        <ScrollView
          nestedScrollEnabled
          style={{ maxHeight: reading.phone ? 168 : 230 }}
          contentContainerStyle={{ gap: 6, paddingBottom: 12 }}
        >
          {rows.map(({ verse, layout }) => (
            <Text
              key={verse.book_name + ":" + verse.chapter + ":" + verse.verse}
              style={text}
            >
              {prefs.numbers && (
                <Text
                  style={{
                    fontSize: reading.size * 0.7,
                    color: accent,
                    fontWeight: "700",
                  }}
                >
                  {verse.verse}{" "}
                </Text>
              )}
              {verseText(verse, layout)}
            </Text>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
