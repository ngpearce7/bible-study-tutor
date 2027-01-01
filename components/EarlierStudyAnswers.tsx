import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StudyResponse } from "@/data/studyEarlierAnswers";
import { styles } from "./appStyles";
import { FormattedNoteText } from "./StudyReviewHelpers";
import { studyPalette, w } from "./StudyWorkspace";

export function EarlierStudyAnswers({
  guidance,
  responses,
  dark,
  evidence,
}: {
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
        </View>
      )}
    </View>
  );
}
