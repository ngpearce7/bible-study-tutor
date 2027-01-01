import { Platform, Pressable, Switch, Text, View } from "react-native";
import type { StudyStep } from "@/data/methods";
import { studyTutor } from "@/data/studyResources";
import { studyPalette, w } from "./StudyWorkspace";

export function StudyTutor({
  dark,
  method,
  step,
  answer,
  enabled,
  locked,
  change,
  evidence,
}: {
  dark: boolean;
  method: string;
  step: StudyStep;
  answer: string;
  enabled: boolean;
  locked: boolean;
  change: (value: boolean) => void;
  evidence?: { label: string; run: () => void };
}) {
  const c = studyPalette(dark);
  const feedback = studyTutor(method, step.title, answer, enabled, locked);
  return (
    <View style={{ gap: 16 }}>
      <View style={[w.row, { minHeight: 44 }]}>
        <Text style={{ color: c.ink, fontWeight: "700", fontSize: 16, flex: 1 }}>Local coaching</Text>
        <Switch
          accessibilityLabel="Local coaching"
          value={enabled}
          onValueChange={change}
          trackColor={{ true: c.blue, false: dark ? "#746e65" : "#8494a3" }}
          {...(Platform.OS === "web" ? { activeThumbColor: c.on } : {})}
          thumbColor={enabled ? c.on : "white"}
        />
      </View>
      <Text style={{ color: c.muted, lineHeight: 21 }}>
        Suggestions use built-in prompts on this device. Your answers aren’t sent to an AI service.
      </Text>
      {enabled && locked && <Text style={{ color: c.muted }}>Unlock private notes to see feedback.</Text>}
      {feedback && (
        <View
          style={{
            gap: 12,
            backgroundColor: c.soft,
            padding: 16,
            borderRadius: 14,
          }}
        >
          <Text accessibilityRole="header" style={{ color: c.gold, fontWeight: "700" }}>
            {step.title}
            {step.responseType === "text"
              ? " · " + feedback.words + (feedback.words === 1 ? " word" : " words")
              : ""}
          </Text>
          {(feedback.prompts.length ? feedback.prompts : [step.prompt || step.action]).map((prompt) => (
            <Text key={prompt} style={{ color: c.ink, fontSize: 16, lineHeight: 24 }}>
              {prompt}
            </Text>
          ))}
          {!!evidence && (
            <Pressable
              accessibilityRole="button"
              onPress={evidence.run}
              style={{
                minHeight: 46,
                justifyContent: "center",
                alignItems: "center",
                borderRadius: 10,
                backgroundColor: c.blue,
              }}
            >
              <Text style={{ color: c.on, fontWeight: "700" }}>{evidence.label}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
