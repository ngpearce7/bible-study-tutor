import { useMutation, usePaginatedQuery } from "convex/react";
import { useState, type ComponentType, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { StoredBibleBookmark } from "@/data/feedbackPreferences";
import type { Reading } from "./ReaderPanels";
import { highlightChoices, VerseHighlightActions, type VerseHighlightColor } from "./VerseHighlightActions";

export type ActivityData = {
  removeBookmark?: (id: string) => void;
  profile?: { profileId: Id<"profiles">; clientKey?: string };
  Boundary: ComponentType<{ resetKey: string; fallback: ReactNode; children: ReactNode }>;
  locked: boolean;
  bookmarks: StoredBibleBookmark[];
  count: number;
};
type Controls = {
  reading: Reading;
  open: (reference: string) => void;
  button: (text: string, action: () => void) => ReactNode;
  segments: (items: string[], index: number, select: (index: number) => void) => ReactNode;
};

export function ReaderActivity(props: ActivityData & Controls & { history: { reference: string }[] }) {
  const { Boundary, profile, locked, bookmarks, count, history, segments, reading, button, open } = props;
  const [section, select] = useState(0);
  const muted = { color: reading.palette.muted };
  const saved = bookmarks.filter((item) => item.bookmarked !== false);
  const notes = locked ? [] : bookmarks.filter((item) => item.note?.trim());
  return (
    <>
      <Text style={muted}>
        {count} chapter{count === 1 ? "" : "s"} read · {saved.length} bookmark{saved.length === 1 ? "" : "s"}
        {locked ? " · Notes locked" : ` · ${notes.length} note${notes.length === 1 ? "" : "s"}`}
      </Text>
      {segments(["Highlights", "Saved", "Recent"], section, select)}
      {section === 0 ? (
        <Boundary
          resetKey={String(profile?.profileId)}
          fallback={<Text style={muted}>Couldn’t load highlights. Reopen My Bible activity to retry.</Text>}
        >
          <Highlights {...props} />
        </Boundary>
      ) : section === 1 ? (
        <>
          <Text style={muted}>
            Bookmarks and notes{locked ? " · Unlock private notes to read them." : ""}
          </Text>
          {bookmarks.map((item) =>
            item.bookmarked !== false || (!locked && item.note) ? (
              <View key={item.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{ flex: 1 }}>{button(item.reference, () => open(item.reference))}</View>
                  {item.bookmarked !== false && props.removeBookmark && (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Remove bookmark for ${item.reference}`}
                      onPress={() => props.removeBookmark?.(item.id)} style={{ minHeight: 44, justifyContent: "center" }}>
                      <Text style={{ color: reading.blue, fontWeight: "600" }}>Remove bookmark</Text>
                    </Pressable>
                  )}
                </View>
                {!locked && !!item.note && <Text style={{ color: reading.palette.ink }}>{item.note}</Text>}
              </View>
            ) : null,
          )}
          {!saved.length && !notes.length && (
            <Text style={muted}>Select a verse and choose Bookmark to save it here.</Text>
          )}
        </>
      ) : history.length ? (
        history.map(({ reference }, i) => <View key={i}>{button(reference, () => open(reference))}</View>)
      ) : (
        <Text style={muted}>Chapters you open will appear here.</Text>
      )}
    </>
  );
}

function Highlights({ profile, open, reading, segments, button }: Controls & Pick<ActivityData, "profile">) {
  const [filter, setFilter] = useState(0);
  const [editing, edit] = useState("");
  const [confirm, ask] = useState(false);
  const [busy, saving] = useState(false);
  const [status, report] = useState("");
  const save = useMutation(api.bibleHighlights.setHighlights);
  const page = usePaginatedQuery(
    api.bibleHighlights.myHighlights,
    profile ? { ...profile, color: highlightChoices[filter - 1]?.color } : "skip",
    { initialNumItems: 20 },
  );
  const c = reading.palette;
  function select(ref = "") {
    edit(ref);
    ask(false);
    report("");
  }
  return (
    <>
      {segments(["All", ...highlightChoices.map((x) => x.label)], filter, (i) => {
        select();
        setFilter(i);
      })}
      <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>
        {busy
          ? "Saving…"
          : status ||
            (profile && page.status.startsWith("Loading")
              ? "Loading…"
              : page.results.length
                ? "Newest first · Select a reference to read it."
                : filter
                  ? "No highlights in this colour."
                  : "Select a verse in the reader and choose Highlight to start.")}
      </Text>
      {page.results.map(({ book, chapter, verse, color }) => {
        const ref = book + " " + chapter + ":" + verse;
        const choice = highlightChoices.find((x) => x.color === color)!;
        const active = editing === ref;
        async function change(value: VerseHighlightColor | null) {
          if (!profile || busy) return;
          if (!value && !confirm) return ask(true);
          saving(true);
          try {
            await save({ ...profile, book, chapter, verses: [verse], color: value });
            select();
            report(ref + (value ? " updated." : " highlight removed."));
          } catch {
            report("Couldn’t update " + ref + ". Try again.");
          } finally {
            saving(false);
          }
        }
        return (
          <View key={ref} style={{ borderBottomWidth: 1, borderColor: c.line, paddingBottom: 8, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Read " + ref}
                onPress={() => open(ref)}
                style={{ flex: 1, justifyContent: "center", minHeight: 44 }}
              >
                <Text style={{ color: reading.blue, fontWeight: "700", fontSize: 16 }}>{ref}</Text>
              </Pressable>
              <Text
                style={{
                  color: c.ink,
                  backgroundColor: reading.dark ? choice.dark : choice.light,
                  borderRadius: 6,
                  padding: 6,
                }}
              >
                {choice.label}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: active }}
                disabled={busy}
                accessibilityLabel={(active ? "Close editor for " : "Edit highlight for ") + ref}
                onPress={() => select(active ? "" : ref)}
                style={{ minWidth: 48, minHeight: 44, justifyContent: "center" }}
              >
                <Text style={{ color: reading.blue, fontWeight: "600", textAlign: "center" }}>
                  {active ? "Cancel" : "Edit"}
                </Text>
              </Pressable>
            </View>
            {active &&
              !busy &&
              (confirm ? (
                button("Remove highlight from " + ref + "?", () => change(null))
              ) : (
                <VerseHighlightActions darkMode={reading.dark} onChoose={change} />
              ))}
          </View>
        );
      })}
      {page.status === "CanLoadMore" && button("More highlights", () => page.loadMore(20))}
    </>
  );
}
