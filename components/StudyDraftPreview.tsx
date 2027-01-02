import { Text, View } from "react-native";
import { theme } from "./theme";

type DraftPreview = {
  answers?: { answer: string; stepTitle?: string }[];
  stepIndex?: number;
  methodState?: { focusText?: string };
  shareNote?: string;
  passageMarkups?: { reference: string; label: string; note?: string }[];
};

// A display-only projection. Never send this text back to the editor or sync layer.
function readableAnswer(value: string) {
  if (
    !/<\/?(?:p|br|div|blockquote|cite|span|em|strong|mark|b|i|u|ul|ol|li)\b/i.test(
      value,
    )
  )
    return value.trim();
  const lists: number[] = [];
  return value
    .replace(
      /<\/?([a-z][\w-]*)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi,
      (tag, name: string) => {
        const closing = tag.startsWith("</");
        switch (name.toLowerCase()) {
          case "ol":
          case "ul":
            if (closing) lists.pop();
            else lists.push(name.toLowerCase() === "ol" ? 1 : 0);
            return "";
          case "li":
            if (closing) return "\n";
            return lists[lists.length - 1]
              ? lists[lists.length - 1]++ + ". "
              : "• ";
          case "br":
            return "\n";
          case "blockquote":
            return closing ? "\n" : "";
          case "p":
          case "div":
            return closing ? "\n" : "";
          default:
            return "";
        }
      },
    )
    .replace(
      /&(nbsp|amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi,
      (entity, code: string) => {
        const named: Record<string, string> = {
          nbsp: " ",
          amp: "&",
          lt: "<",
          gt: ">",
          quot: '"',
          apos: "'",
        };
        if (code[0] !== "#") return named[code.toLowerCase()];
        const point = Number(code.slice(1).replace(/^x/i, "0x"));
        return point > 0 && point <= 0x10ffff
          ? String.fromCodePoint(point)
          : entity;
      },
    )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function StudyDraftPreview({
  label,
  copy,
  dark,
}: {
  label: string;
  copy?: DraftPreview | null;
  dark: boolean;
}) {
  const c = dark ? theme.dark : theme.light;
  const highlights = copy?.passageMarkups ?? [];
  const sections = [
    { title: "Scripture focus", text: copy?.methodState?.focusText?.trim() },
    ...(copy?.answers ?? []).map((item, index) => ({
      title: item.stepTitle || "Answer " + (index + 1),
      text: readableAnswer(item.answer),
    })),
    { title: "Sharing note", text: copy?.shareNote?.trim() },
    ...highlights.map((mark) => ({
      title: mark.reference + " · " + mark.label,
      text: mark.note?.trim(),
    })),
  ].filter((section) => section.text);
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 14,
        padding: 14,
        gap: 10,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ fontWeight: "700", fontSize: 17, color: c.ink }}
      >
        {label}
      </Text>
      {copy?.answers ? (
        <>
          <Text style={{ color: c.muted, lineHeight: 20 }}>
            Step {(copy.stepIndex ?? 0) + 1} · {highlights.length}{" "}
            {highlights.length === 1 ? "highlight" : "highlights"}
          </Text>
          {sections.length === 0 && (
            <Text style={{ color: c.muted }}>No written responses</Text>
          )}
          {sections.map((section, index) => (
            <View key={index} style={{ gap: 4 }}>
              <Text
                accessibilityRole="header"
                style={{
                  color: dark ? theme.dark.bronze : theme.light.bronzeText,
                  fontWeight: "600",
                }}
              >
                {section.title}
              </Text>
              <Text
                selectable
                style={{ color: c.ink, lineHeight: 23, fontSize: 16 }}
              >
                {section.text}
              </Text>
            </View>
          ))}
        </>
      ) : (
        <Text style={{ color: c.muted, lineHeight: 21 }}>
          {copy === undefined
            ? "Checking saved copy…"
            : "This draft was completed or removed elsewhere."}
        </Text>
      )}
    </View>
  );
}
