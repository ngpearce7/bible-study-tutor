import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
  studyConnection,
  type StudyResponse,
} from "@/data/studyEarlierAnswers";
import { styles } from "./appStyles";
import { FormattedNoteText } from "./StudyReviewHelpers";
import { studyPalette, w } from "./StudyWorkspace";

export function EarlierStudyAnswers({
  writing,
  guidance,
  responses,
  dark,
  evidence,
}: {
  writing?: {
    methodId: string;
    stepId: string;
    onInsert: (starter: string) => void;
  };
  guidance: ReactNode;
  responses: StudyResponse[];
  dark: boolean;
  evidence?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const current =
    responses.find((item) => item.stepId === selected) ??
    responses[responses.length - 1];
  if (!current) return <>{guidance}</>;
  const c = studyPalette(dark);
  const connection =
    writing &&
    studyConnection(writing.methodId, current.stepId, writing.stepId);
  const preview = open && (
    <FormattedNoteText styles={styles} text={current.answer} darkMode={dark} />
  );
  return (
    <View>
      <View
        style={[
          w.row,
          { flexWrap: "wrap", justifyContent: "space-between", rowGap: 0 },
        ]}
      >
        {guidance}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Earlier answers"
          aria-expanded={open}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((value) => !value)}
          style={[w.row, { minHeight: 44, gap: 5 }]}
        >
          <Ionicons name="time-outline" size={18} color={c.gold} />
          <Text style={{ fontWeight: "600", color: c.blue }}>
            Earlier answers
          </Text>
        </Pressable>
      </View>
      {open && (
        <View
          style={{
            gap: 10,
            padding: 12,
            borderRadius: 12,
            borderColor: c.line,
            borderWidth: 1,
          }}
        >
          {responses.length === 1 ? (
            <Text
              accessibilityRole="header"
              style={{ color: c.gold, fontWeight: "700" }}
            >
              {current.stepTitle}
            </Text>
          ) : (
            <View style={[w.row, { flexWrap: "wrap" }]}>
              {responses.map((item) => {
                const active = item === current;
                return (
                  <Pressable
                    key={item.stepId}
                    accessibilityRole="button"
                    aria-pressed={active}
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelected(item.stepId)}
                    style={{
                      maxWidth: "100%",
                      minHeight: 44,
                      justifyContent: "center",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      backgroundColor: active ? c.blue : c.soft,
                    }}
                  >
                    <Text
                      style={{
                        color: active ? c.on : c.blue,
                        fontWeight: "600",
                      }}
                    >
                      {item.stepTitle}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          <ScrollView
            key={current.stepId}
            nestedScrollEnabled
            tabIndex={0}
            style={{ maxHeight: 200 }}
            accessibilityLabel={current.stepTitle + " answer"}
          >
            {preview}
          </ScrollView>
          {!!evidence && current.stepId === "interpret" && (
            <Text style={{ color: c.muted }}>
              Supporting Scripture · {evidence}
            </Text>
          )}
          {writing && connection && (
            <View
              style={{
                borderTopWidth: 1,
                borderColor: c.line,
                paddingTop: 10,
                gap: 8,
              }}
            >
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: c.ink, fontSize: 15, lineHeight: 22 }}
              >
                {connection[0]}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Insert note starter: ${connection[1]}`}
                onPress={() => writing.onInsert(connection[1])}
                style={[
                  w.row,
                  {
                    alignSelf: "flex-start",
                    maxWidth: "100%",
                    minHeight: 44,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    gap: 6,
                    borderRadius: 18,
                    backgroundColor: c.soft,
                  },
                ]}
              >
                <Ionicons
                  accessible={false}
                  name="add-circle-outline"
                  size={18}
                  color={c.blue}
                />
                <Text
                  style={{
                    flexShrink: 1,
                    color: c.blue,
                    fontWeight: "600",
                    lineHeight: 20,
                  }}
                >
                  {connection[1]}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
    </View>
  );
}
