import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { useQuery } from "@/data/profileClient";
import { historyScope } from "@/data/passageHistory";
import { memoryHistoryEventLabel, memoryProgressLabel } from "@/data/memory";
import type { ActivityData } from "./ReaderActivity";
import type { Reading } from "./ReaderPanels";

export type HistoryAccess = {
  ready: boolean;
  anonymous: boolean;
  unlock: () => void;
  plain: (value: string) => string;
  memory?: Doc<"memoryVerses">[];
};
type Props = HistoryAccess & {
  activity: ActivityData;
  book: string;
  chapter: number;
  verses?: number[];
  reading: Reading;
  button: (text: string, action: () => void) => ReactNode;
  segments: (items: string[], index: number, select: (index: number) => void) => ReactNode;
};
const tabs = ["Journal", "Study", "Memory"];
export function PassageHistory(props: Props) {
  const { activity, reading, button, ready, anonymous, unlock, verses } = props;
  const muted = { color: reading.palette.muted };
  if (activity.locked)
    return (
      <>
        <Text style={muted}>Unlock private notes to view your Journal, Study and Memory history.</Text>
        {button("Unlock private notes", unlock)}
      </>
    );
  if (anonymous)
    return (
      <Text style={muted}>Your history will appear here when you save a study, note or memory verse.</Text>
    );
  if (!ready || !activity.profile || !verses)
    return <Text style={muted}>Waiting for your reading data…</Text>;
  return <HistoryList {...props} profileId={activity.profile.profileId} verses={verses} />;
}

type Item = { id: string; title: string; ref: string; date: number; detail?: string };
function HistoryList({
  profileId,
  book,
  chapter,
  verses,
  activity,
  memory,
  plain,
  reading,
  segments,
  button,
}: Props & { profileId: Id<"profiles">; verses: number[] }) {
  const [tab, select] = useState(0);
  const [expanded, toggle] = useState("");
  const [limit, show] = useState(10);
  const { label, matches } = historyScope(book, chapter, verses);
  const args = { profileId, limit: 50 };
  const sessions: Doc<"sessions">[] | undefined = useQuery(
    api.study.recentSessions,
    tab !== 2 ? args : "skip",
  );
  const drafts: Doc<"drafts">[] | undefined = useQuery(api.study.recentDrafts, tab === 1 ? args : "skip");
  const journal = useQuery(api.accountability.recentCheckins, tab === 0 ? args : "skip");
  const events: Doc<"memoryHistory">[] | undefined = useQuery(
    api.memory.listHistory,
    tab === 2 ? { profileId, limit: 150 } : "skip",
  );
  const loading = tab === 2 ? !memory || !events : !sessions || !(tab ? drafts : journal);
  const items: Item[] = [];
  const c = reading.palette;
  if (tab === 0) {
    for (const b of activity.bookmarks)
      if (b.note?.trim() && matches(b.reference)) {
        items.push({
          id: b.id,
          title: "Bible note",
          ref: b.reference,
          date: Date.parse(b.createdAt),
          detail: b.note,
        });
      }
    for (const entry of journal || []) {
      if (!("profileId" in entry) || entry.profileId !== profileId || entry.mood !== "Highlight reflection")
        continue;
      const ref = entry.note.match(/^Passage: (.+)$/m)?.[1];
      if (ref && matches(ref))
        items.push({
          id: entry._id,
          title: "Highlight reflection",
          ref,
          date: entry.createdAt,
          detail: entry.note,
        });
    }
  }
  if (tab !== 2) {
    for (const entry of [...(sessions || []), ...(drafts || [])]) {
      const meditation = entry.methodId === "memory-meditation" || entry.methodName === "Memory Meditation";
      if (entry.profileId !== profileId || meditation !== (tab === 0)) continue;
      const mark = entry.passageMarkups?.find((m) => matches(m.reference));
      const ref = [
        "passageReference" in entry ? entry.passageReference : undefined,
        entry.passage,
        mark?.reference,
      ].find(matches);
      if (!ref) continue;
      const draft = "stepIndex" in entry;
      const detail = [
        ...entry.answers.filter((a) => a.answer.trim()).map((a) => a.stepTitle + "\n" + plain(a.answer)),
        ...(entry.passageMarkups || []).filter((m) => m.note).map((m) => m.reference + " · " + m.note),
        !draft && entry.reviewNote,
        entry.shareNote,
      ]
        .filter(Boolean)
        .join("\n\n");
      items.push({
        id: entry._id,
        title: meditation ? "Meditation" : (draft ? "Draft · " : "Completed · ") + entry.methodName,
        ref,
        date: draft ? entry.updatedAt : entry.completedAt,
        detail,
      });
    }
  } else {
    for (const v of memory || [])
      if (v.profileId === profileId && matches(v.reference)) {
        items.push({
          id: v._id,
          title: (v.archivedAt ? "Archived" : memoryProgressLabel(v)) + " · " + v.translationName,
          ref: v.reference,
          date: v.updatedAt,
          detail: [v.verseText, v.note].filter(Boolean).join("\n\n"),
        });
      }
    for (const e of events || [])
      if (e.profileId === profileId && matches(e.reference)) {
        items.push({
          id: e._id,
          title: memoryHistoryEventLabel(e.event, e.practiceLevel),
          ref: e.reference,
          date: e.createdAt,
        });
      }
  }
  items.sort((a, b) => b.date - a.date);
  return (
    <>
      <Text style={{ color: c.ink, fontWeight: "700", fontSize: 18 }}>{label}</Text>
      {segments(tabs, tab, (i) => {
        select(i);
        toggle("");
        show(10);
      })}
      <Text style={{ color: c.muted }}>
        {tab === 0
          ? "Bible notes, meditations and highlight reflections"
          : tab === 1
            ? "Completed studies and saved drafts"
            : "Saved verses and recent practice"}{" "}
        · {verses.length ? "Includes whole-chapter entries" : "All verses"}
      </Text>
      {loading ? (
        <Text style={{ color: c.muted }}>Loading…</Text>
      ) : (
        <>
          {!items.length && <Text style={{ color: c.ink }}>No matching recent {tabs[tab]} activity.</Text>}
          {items.slice(0, limit).map((item) => {
            const active = expanded === item.id;
            const summary = (
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: reading.blue, fontSize: 16, fontWeight: "700" }}>{item.title}</Text>
                <Text style={{ color: c.muted }}>
                  {item.ref} · {new Date(item.date).toLocaleDateString()}
                </Text>
              </View>
            );
            return (
              <View
                key={item.id}
                style={{ borderTopWidth: 1, borderColor: c.line, paddingVertical: 10, gap: 10 }}
              >
                {item.detail ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: active }}
                    onPress={() => toggle(active ? "" : item.id)}
                    style={{ flexDirection: "row", alignItems: "center", minHeight: 44, gap: 8 }}
                  >
                    {summary}
                    <Text style={{ color: reading.blue, fontWeight: "600" }}>{active ? "Hide" : "Read"}</Text>
                  </Pressable>
                ) : (
                  summary
                )}
                {active && (
                  <Text selectable style={{ color: c.ink, fontSize: 16, lineHeight: 24 }}>
                    {item.detail}
                  </Text>
                )}
              </View>
            );
          })}
          {limit < items.length && button("Show more", () => show(limit + 10))}
          <Text style={{ color: c.muted, fontSize: 12 }}>
            {
              [
                "Checks saved Bible notes, the latest 50 sessions and 50 journal updates.",
                "Checks the latest 50 sessions and 50 drafts.",
                "Checks the latest 500 saved verses and 150 Memory events.",
              ][tab]
            }
          </Text>
        </>
      )}
    </>
  );
}
