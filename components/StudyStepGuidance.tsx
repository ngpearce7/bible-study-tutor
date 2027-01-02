import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ReactNode, type ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import type { StudyStep } from "@/data/methods";
import { studyPalette, w } from "./StudyWorkspace";
import { serif } from "./scriptureType";

function Disclosure({
  title,
  icon,
  dark,
  children,
  initial = false,
}: {
  title: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  dark: boolean;
  children: ReactNode;
  initial?: boolean;
}) {
  const [open, setOpen] = useState(initial);
  const c = studyPalette(dark);
  return (
    <View
      style={{ borderTopWidth: 1, borderColor: dark ? "#564b39" : "#e6d6c0" }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        aria-expanded={open}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={[w.row, { minHeight: 48, gap: 8, paddingVertical: 6 }]}
      >
        <Ionicons accessible={false} name={icon} size={18} color={c.gold} />
        <Text
          style={{ flex: 1, fontWeight: "600", color: c.blue, lineHeight: 21 }}
        >
          {title}
        </Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={16}
          color={c.blue}
        />
      </Pressable>
      {open && (
        <View
          style={{
            backgroundColor: c.surface,
            padding: 14,
            borderRadius: 10,
            gap: 10,
            marginBottom: 12,
          }}
        >
          {children}
        </View>
      )}
    </View>
  );
}

export function StudyStepGuidance({
  step,
  source,
  dark,
  guided,
  children,
}: {
  step: StudyStep;
  source?: string;
  dark: boolean;
  guided: boolean;
  children?: ReactNode;
}) {
  const c = studyPalette(dark);
  const { general, guided: example } = step.lesson;
  const guide = guided ? example : general;
  const read = step.responseType === "none";
  const label = [w.label, { color: c.gold }];
  const body = { color: c.ink, fontSize: 15, lineHeight: 23 };
  const reference = source?.replace("-", "–") ?? "Example";
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          backgroundColor: dark ? "#393229" : "#fbf2e6",
          padding: 16,
          borderRadius: 14,
        }}
      >
        <Text
          style={{
            fontFamily: serif,
            color: c.ink,
            fontSize: 18,
            lineHeight: 27,
            marginBottom: 16,
          }}
        >
          {guide.lead}
        </Text>
        {guide.how.map(([heading, detail], index) => (
          <View
            key={heading}
            style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}
          >
            <Text
              style={[
                body,
                {
                  fontFamily: serif,
                  fontSize: 18,
                  fontWeight: "700",
                  color: c.gold,
                },
              ]}
            >
              {index + 1}.
            </Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[body, { fontWeight: "700" }]}>{heading}</Text>
              <Text style={body}>{detail}</Text>
            </View>
          </View>
        ))}
        <Disclosure
          title="Worked example"
          icon="book-outline"
          dark={dark}
          initial={guided}
        >
          <Text style={label}>
            {reference} · {step.title}
          </Text>
          {example.sample.map(([ref, text]) => (
            <View key={ref} style={{ flexDirection: "row", gap: 8 }}>
              <Text
                style={{
                  width: 52,
                  fontSize: 13,
                  lineHeight: 22,
                  color: c.gold,
                  fontWeight: "700",
                }}
              >
                {ref === "Today"
                  ? ref
                  : (ref.includes("–") || ref.includes(",") ? "vv. " : "v. ") +
                    ref}
              </Text>
              <Text style={[body, { flex: 1 }]}>{text}</Text>
            </View>
          ))}
          <View
            style={{
              borderTopWidth: 1,
              borderColor: c.line,
              paddingTop: 10,
              gap: 4,
            }}
          >
            <Text style={[body, { fontWeight: "700" }]}>
              {read ? "A question to carry forward" : "Why this works"}
            </Text>
            <Text style={[body, { color: c.muted }]}>{example.why}</Text>
          </View>
        </Disclosure>
        <Disclosure
          title="Common mistake"
          icon="alert-circle-outline"
          dark={dark}
        >
          <Text style={label}>{reference} · A common misstep</Text>
          <Text style={body}>{example.wrong}</Text>
          <Text style={label}>Try instead</Text>
          <Text style={body}>{example.better}</Text>
          <Text
            style={[
              body,
              {
                color: c.muted,
                borderTopWidth: 1,
                borderColor: c.line,
                paddingTop: 10,
              },
            ]}
          >
            {example.reason}
          </Text>
        </Disclosure>
        <Disclosure
          title="Help me get started"
          icon="help-circle-outline"
          dark={dark}
        >
          <Text style={body}>{guide.hint}</Text>
        </Disclosure>
      </View>
      <View style={{ gap: 5 }}>
        <Text style={label}>
          {read ? "Before you move on" : "What to write"}
        </Text>
        <Text style={body}>{step.output}</Text>
      </View>
      {read ? (
        <View style={{ gap: 6 }}>
          <Text style={label}>Think aloud</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {guide.chips.map((chip) => (
              <Text
                key={chip}
                style={{
                  color: c.blue,
                  backgroundColor: c.soft,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  borderRadius: 20,
                  fontWeight: "600",
                }}
              >
                {chip}
              </Text>
            ))}
          </View>
        </View>
      ) : (
        children
      )}
    </View>
  );
}
