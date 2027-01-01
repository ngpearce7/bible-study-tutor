import Ionicons from "@expo/vector-icons/Ionicons";
import { createElement, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import type { StudyResponse } from "@/data/studyEarlierAnswers";
import { noteThemeCss } from "@/data/noteTheme";
import { styles } from "./appStyles";
import { FormattedNoteText } from "./StudyReviewHelpers";
import { studyPalette, w } from "./StudyWorkspace";

const previewCss =
  noteThemeCss.replace(/\.bst-note-editor/g, ".bst-answer-preview") +
  `
.bst-answer-preview { overflow-wrap: anywhere; }
.bst-answer-preview p { margin: 0 0 6px; }
`;

export function EarlierStudyAnswers({
  responses,
  dark,
  evidence,
}: {
  responses: StudyResponse[];
  dark: boolean;
  evidence?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const current =
    responses.find((item) => item.stepId === selected) ??
    responses[responses.length - 1];
  if (!current) return null;
  const c = studyPalette(dark);
  const preview = open && (
    <FormattedNoteText styles={styles} text={current.answer} darkMode={dark} />
  );
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 12,
        paddingHorizontal: 12,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Earlier answers"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={[w.row, { minHeight: 46, gap: 8 }]}
      >
        <Ionicons name="reader-outline" size={18} color={c.gold} />
        <Text style={{ flex: 1, fontWeight: "700", color: c.blue }}>
          Earlier answers ({responses.length})
        </Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={17}
          color={c.blue}
        />
      </Pressable>
      {open && (
        <View style={{ gap: 10, paddingBottom: 10 }}>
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
            {Platform.OS === "web"
              ? createElement(
                  "div",
                  {
                    className: dark
                      ? "bst-note-theme-dark"
                      : "bst-note-theme-light",
                  },
                  createElement("style", null, previewCss),
                  createElement(
                    "div",
                    { className: "bst-answer-preview" },
                    preview,
                  ),
                )
              : preview}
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
