import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { styles } from "./appStyles";
import { colors } from "./ui";

export function AccountSection({ title, summary, icon, dark, children, expanded, onToggle, onPosition, label }: {
  title: string;
  summary: string;
  icon: keyof typeof Ionicons.glyphMap;
  dark: boolean;
  children: ReactNode;
  expanded?: boolean;
  onToggle?: (open: boolean) => void;
  onPosition?: (y: number) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const shown = expanded ?? open;
  return (
    <View style={[styles.accountSection, styles.openSection, styles.sectionDivider, dark && styles.darkSectionDivider]}
      onLayout={onPosition && (event => onPosition(event.nativeEvent.layout.y))}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }}
        accessibilityLabel={label ?? title} accessibilityHint={summary}
        style={({ pressed }) => [styles.accountCollapsibleHeader, pressed && { opacity: 0.7 }]}
        onPress={() => {
          if (expanded === undefined) setOpen(!shown);
          onToggle?.(!shown);
        }}>
        <Ionicons name={icon} size={22} color={dark ? "#d4a768" : colors.blue} />
        <View style={styles.accountCollapsibleTitleBlock}>
          <Text style={[styles.accountRowTitle, dark && styles.accountDarkTitle]}>{title}</Text>
          <Text style={[styles.helpIntro, styles.accountCollapsibleSummary, dark && styles.accountDarkMutedText]}>{summary}</Text>
        </View>
        <Ionicons name={shown ? "chevron-up-outline" : "chevron-down-outline"} size={19} color={dark ? "#bbb8b4" : colors.muted} />
      </Pressable>
      {shown && <View style={styles.accountCollapsibleBody}>{children}</View>}
    </View>
  );
}
