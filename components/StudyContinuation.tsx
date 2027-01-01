import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { Id } from "@/convex/_generated/dataModel";
import { api } from "@/convex/_generated/api";
import { useQuery } from "@/data/profileClient";
import { methods } from "@/data/methods";
import { draftSummary, draftTargets, type DraftTarget } from "@/data/studyContinuation";
import { studyPalette, w } from "./StudyWorkspace";

type Actions = { dark: boolean; resume: (target: DraftTarget) => void };
export function StudyContinuation({
  target,
  dark,
  resume,
  browse,
  start,
}: Actions & { target: DraftTarget; browse: () => void; start: () => void }) {
  const c = studyPalette(dark);
  const method = methods.find((m) => m.id === target.methodId)!;
  return (
    <View style={{ margin: 14, backgroundColor: c.soft, padding: 16, borderRadius: 16, gap: 10 }}>
      <Text style={[w.label, { color: c.gold }]}>Continue studying</Text>
      <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: "700", color: c.ink }}>
        {target.reference}
      </Text>
      <Text style={{ color: c.muted, lineHeight: 20 }}>{draftSummary(target)}</Text>
      <View style={{ backgroundColor: c.line, height: 6, borderRadius: 6 }}>
        <View
          style={{
            height: 6,
            borderRadius: 6,
            backgroundColor: c.blue,
            width: `${(100 * target.index) / method.steps.length}%`,
          }}
        />
      </View>
      <View style={[w.row, { flexWrap: "wrap", marginTop: 4 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Continue study " + target.reference}
          onPress={() => resume(target)}
          style={[
            w.row,
            {
              backgroundColor: c.blue,
              borderRadius: 10,
              paddingHorizontal: 15,
              minHeight: 46,
              justifyContent: "center",
              flexGrow: 1,
            },
          ]}
        >
          <Text style={{ color: c.on, fontWeight: "700" }}>Continue study</Text>
          <Ionicons name="arrow-forward-outline" size={18} color={c.on} />
        </Pressable>
        <View style={[w.row, { flexGrow: 1, justifyContent: "space-around", flexWrap: "wrap" }]}>
          {(
            [
              ["Other drafts", browse],
              ["New study", start],
            ] as const
          ).map(([label, action]) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={action}
              style={{ minHeight: 44, paddingHorizontal: 8, justifyContent: "center" }}
            >
              <Text style={{ color: c.blue, fontWeight: "600" }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

export function StudyDraftList({ profileId, dark, resume }: Actions & { profileId: Id<"profiles"> }) {
  const c = studyPalette(dark);
  const [cursors, setCursors] = useState<string[]>([]);
  const page = useQuery(api.study.journalPage, {
    profileId,
    source: "drafts",
    archived: false,
    paginationOpts: { cursor: cursors[cursors.length - 1] ?? null, numItems: 10 },
  });
  const drafts = draftTargets(page?.page ?? [], profileId);
  return (
    <View style={{ gap: 8 }}>
      {!drafts.length && (
        <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>
          {page ? "No active drafts on this page." : "Loading drafts…"}
        </Text>
      )}
      {drafts.map((target) => (
        <Pressable
          key={target.id}
          accessibilityRole="button"
          accessibilityLabel={`Resume ${target.reference}, ${draftSummary(target)}`}
          onPress={() => resume(target)}
          style={[w.option, { borderTopColor: c.line }]}
        >
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={{ color: c.ink, fontSize: 17, fontWeight: "700" }}>{target.reference}</Text>
            <Text style={{ color: c.muted, lineHeight: 21 }}>{draftSummary(target)}</Text>
            <Text style={{ color: c.muted, fontSize: 13 }}>
              {new Date(target.updatedAt).toLocaleDateString()}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.blue} />
        </Pressable>
      ))}
      <View style={[w.row, { justifyContent: "space-between" }]}>
        {!!cursors.length && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setCursors(cursors.slice(0, -1))}
            style={w.tool}
          >
            <Text style={{ color: c.blue, fontWeight: "600" }}>Newer drafts</Text>
          </Pressable>
        )}
        {page && !page.isDone && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setCursors([...cursors, page.continueCursor])}
            style={w.tool}
          >
            <Text style={{ color: c.blue, fontWeight: "600" }}>Older drafts</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
