import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { styles } from "@/components/appStyles";
import { AppButton, Card, colors } from "@/components/ui";

export type AdminChoice<Value extends string = string> = readonly [value: Value, label: string];

export function AdminPanel({ title, action, darkMode, children }: {
  title: string;
  action?: ReactNode;
  darkMode: boolean;
  children: ReactNode;
}) {
  return (
    <Card style={[panelStyles.card, darkMode && styles.accountDarkMainCard]}>
      <View style={panelStyles.header}>
        <Text accessibilityRole="header" style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>{title}</Text>
        {action}
      </View>
      {children}
    </Card>
  );
}

export function AdminChoices<Value extends string>({ choices, value, onChange, darkMode, tabs = false }: {
  choices: readonly AdminChoice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  darkMode: boolean;
  tabs?: boolean;
}) {
  return (
    <View accessibilityRole={tabs ? "tablist" : undefined} style={panelStyles.choices}>
      {choices.map(([id, label]) => (
        <Pressable
          key={id}
          accessibilityRole={tabs ? "tab" : "button"}
          accessibilityState={{ selected: value === id }}
          onPress={() => onChange(id)}
          style={[
            styles.feedbackCategoryChip,
            panelStyles.choice,
            tabs && panelStyles.tab,
            darkMode && styles.helpDarkCategoryChip,
            value === id && styles.activeFeedbackCategoryChip
          ]}
        >
          <Text style={[
            styles.feedbackCategoryText,
            tabs && panelStyles.tabText,
            darkMode && styles.homeDarkResumeButtonText,
            value === id && styles.activeFeedbackCategoryText
          ]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function AdminSelect<Value extends string>({ label, choices, value, onChange, darkMode, inRow = false }: {
  label: string;
  choices: readonly AdminChoice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  darkMode: boolean;
  inRow?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const selection = choices.find(([key]) => key === value)?.[1] ?? label;
  return (
    <View style={[panelStyles.select, inRow && panelStyles.selectInRow]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${selection}`}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={[styles.adminCountRow, panelStyles.selectButton, darkMode && styles.accountDarkInsetBox]}
      >
        <View style={panelStyles.selectText}>
          <AdminMeta darkMode={darkMode}>{label}</AdminMeta>
          <Text style={[styles.adminCountLabel, darkMode && styles.accountDarkText]}>{selection}</Text>
        </View>
        <Ionicons name={expanded ? "chevron-up-outline" : "chevron-down-outline"} color={darkMode ? "#d4a768" : colors.muted} size={16} />
      </Pressable>
      {expanded && (
        <AdminChoices choices={choices} value={value} darkMode={darkMode} onChange={(next) => {
          onChange(next);
          setExpanded(false);
        }} />
      )}
    </View>
  );
}

export function AdminMeta({ children, darkMode }: { children: ReactNode; darkMode: boolean }) {
  return <Text style={[styles.adminEventMeta, darkMode && styles.accountDarkMutedText]}>{children}</Text>;
}

export function AdminMessage({ children, darkMode }: { children: ReactNode; darkMode: boolean }) {
  return <Text accessibilityLiveRegion="polite" style={[styles.helpIntro, darkMode && styles.accountDarkText]}>{children}</Text>;
}

export function AdminPagination({ status, onLoad, darkMode }: {
  status: string;
  onLoad: () => void;
  darkMode: boolean;
}) {
  if (status === "LoadingFirstPage") return <AdminMessage darkMode={darkMode}>Loading…</AdminMessage>;
  if (status === "LoadingMore" || status === "CanLoadMore") {
    return <AppButton label={status === "LoadingMore" ? "Loading more…" : "Load more"} variant="secondary" disabled={status === "LoadingMore"} onPress={onLoad} />;
  }
  return null;
}

export function adminDate(value?: number) {
  if (value === undefined) return "";
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function adminLabel(value: string) {
  if (value === "accountability") return "Community";
  return value.replace(/(^|[_-])([a-z])/g, (_, separator: string, letter: string) => `${separator ? " " : ""}${letter.toUpperCase()}`);
}

const panelStyles = StyleSheet.create({
  card: { gap: 12, minWidth: 0 },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  choices: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  tab: { flexGrow: 1, flexBasis: 66, alignItems: "center", paddingHorizontal: 4, borderRadius: 11 },
  tabText: { fontSize: 14 },
  choice: { minHeight: 44, justifyContent: "center" },
  select: { gap: 6 },
  selectInRow: { minWidth: 140, flexGrow: 1, flexBasis: 140 },
  selectButton: { minHeight: 48, gap: 10 },
  selectText: { flex: 1 }
});
