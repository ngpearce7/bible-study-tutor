import { useState } from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import type { CommunityReference } from "@/data/communityScripture";
import {
  answerText,
  connectedHistory,
  relatedStudyHistory,
  journalReferences,
  type HistoryRow,
} from "@/data/journalReferences";
import { useJournalPages } from "@/data/profileClient";
import type { Id } from "@/convex/_generated/dataModel";
import { JournalButton, journalPalette, j } from "./JournalLayout";

export function JournalReferences({
  row,
  dark,
  open,
}: {
  row: HistoryRow;
  dark: boolean;
  open: (ref: CommunityReference) => void;
}) {
  const refs = journalReferences(row);
  const [more, setMore] = useState(false);
  if (!refs.length) return null;
  const c = journalPalette(dark);
  return (
    <View style={j.wrap}>
      {(more ? refs : refs.slice(0, 3)).map((ref) => (
        <JournalButton
          key={ref.reference}
          label={"Preview " + ref.reference}
          text={ref.reference}
          icon="book-outline"
          color={c.blue}
          style={{ backgroundColor: c.soft, paddingHorizontal: 10 }}
          onPress={() => open(ref)}
        />
      ))}
      {refs.length > 3 && (
        <JournalButton
          expanded={more}
          label="More Scripture references"
          text={more ? "Show fewer" : "+" + (refs.length - 3) + " more"}
          color={c.gold}
          onPress={() => setMore(!more)}
        />
      )}
    </View>
  );
}

export function ConnectedJournal({
  profileId,
  archived,
  study,
  passage,
  dark,
  back,
  close,
}: {
  profileId: Id<"profiles">;
  archived: boolean;
  study?: { draftId?:string; memory?:Parameters<typeof relatedStudyHistory>[4] };
  passage: CommunityReference;
  dark: boolean;
  back: () => void;
  close: () => void;
}) {
  // Only mount while requested. Use the existing unlocked, profile-scoped pages,
  // independent of Journal search and stored filter preferences.
  const pages = useJournalPages(profileId, archived, "all", true);
  const [cache] = useState(
    () => new WeakMap<HistoryRow, CommunityReference[]>(),
  );
  const items = study
    ? relatedStudyHistory(passage,pages,profileId,study.draftId,study.memory ?? [],cache)
    : connectedHistory(passage, pages, cache);
  const [expanded, expand] = useState("");
  const loading = pages.loading || (study && !study.memory);
  const [limit, setLimit] = useState(12);
  const c = journalPalette(dark);
  const counts = new Map<string, number>();
  for (const { kind, row, marks } of items) {
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    if (row.reviewStatus === "scheduled")
      counts.set("Review scheduled", (counts.get("Review scheduled") ?? 0) + 1);
    if (marks.length)
      counts.set("Markups", (counts.get("Markups") ?? 0) + marks.length);
  }
  return (
    <Modal visible transparent onRequestClose={back} animationType="fade">
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(12,26,42,0.45)",
          justifyContent: "center",
          alignItems: "center",
          padding: 12,
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            width: "100%",
            maxWidth: 580,
            maxHeight: "92%",
            backgroundColor: c.surface,
            borderRadius: 18,
            padding: 16,
            gap: 10,
          }}
        >
          <View style={j.row}>
            {!study && <JournalButton
              label="Back to Scripture"
              icon="chevron-back-outline"
              color={c.blue}
              onPress={back}
            />}
            <Text
              accessibilityRole="header"
              style={[
                j.grow,
                { color: c.ink, fontSize: 19, fontWeight: "700" },
              ]}
            >
              {passage.reference}
            </Text>
            <JournalButton
              label="Close related entries"
              icon="close-outline"
              color={c.blue}
              onPress={close}
            />
          </View>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ gap: 10 }}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: c.ink, fontWeight: "700", fontSize: 16 }}
            >
              {study ? "Connected history" : archived ? "Related archive entries" : "Related Journal entries"}{" "}
              · {loading ? "Checking history…" : items.length}
            </Text>
            {!!items.length && (
              <Text style={{ color: c.muted, lineHeight: 21 }}>
                {[...counts]
                  .map(([name, n]) => name + " (" + n + ")")
                  .join(" · ")}
              </Text>
            )}
            <Text style={{ color: c.muted, lineHeight: 21 }}>
              Includes overlapping verses and whole-chapter references in{" "}
              {study ? "earlier studies, other drafts, Journal reflections and Memory verses" : archived ? "your archive" : "active entries and drafts"}.
            </Text>
            {study && !loading && !items.length && (
              <Text style={{ color:c.ink, lineHeight:22 }}>No earlier entries for this passage yet.</Text>
            )}
            {items.slice(0, limit).map(({ row, kind, date, title }) => {
              const shown = expanded === row._id;
              return (
                <View
                  key={row._id}
                  style={{
                    borderTopWidth: 1,
                    borderColor: c.line,
                    paddingVertical: 6,
                    gap: 6,
                  }}
                >
                  <Text style={{ color: c.muted }}>
                    {kind} · {new Date(date).toLocaleDateString()}
                    {row.reviewStatus === "scheduled"
                      ? " · Review scheduled"
                      : ""}
                  </Text>
                  <JournalButton
                    label={title}
                    expanded={shown}
                    icon={shown ? "chevron-up-outline" : "chevron-down-outline"}
                    color={c.blue}
                    text={title}
                    style={{ justifyContent: "flex-start" }}
                    onPress={() => expand(shown ? "" : row._id)}
                  />
                  {shown && (
                    <Text
                      selectable
                      style={{ color: c.ink, fontSize: 16, lineHeight: 24 }}
                    >
                      {[
                        row.note,
                        ...(row.answers ?? []).map(
                          (a) =>
                            a.answer &&
                            [a.stepTitle, answerText(a.answer)]
                              .filter(Boolean)
                              .join("\n"),
                        ),
                        row.shareNote,
                        row.reviewNote,
                        ...(row.passageMarkups ?? []).map((m) =>
                          [m.reference, m.note].filter(Boolean).join(" · "),
                        ),
                        ...(row.coachingMoments ?? []).map(
                          (m) => m.nextRevision,
                        ),
                      ]
                        .filter(Boolean)
                        .join("\n\n") || "No written notes."}
                    </Text>
                  )}
                </View>
              );
            })}
            {items.length > limit && (
              <JournalButton
                label="Show more related entries"
                text="Show more"
                color={c.blue}
                onPress={() => setLimit(limit + 12)}
              />
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
