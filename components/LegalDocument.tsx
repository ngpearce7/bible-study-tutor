import { useContext } from "react";
import { PilotServicesContext } from "@/data/journalContext";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { styles } from "./appStyles";
import { colors } from "./ui";
import * as publicLegal from "@/data/legal";

export function LegalDocument({
  title,
  icon,
  open,
  kind,
  onToggle,
  darkMode = false
}: {
  title: string;
  icon: string;
  open: boolean;
  kind: "privacy" | "terms";
  onToggle: () => void;
  darkMode?: boolean;
}) {
  const pilot = useContext(PilotServicesContext);
  const { LEGAL_LAST_UPDATED, PRIVACY_POLICY_SECTIONS, TERMS_OF_SERVICE_SECTIONS } = pilot?.legal ?? publicLegal;
  const sections = kind === "privacy" ? PRIVACY_POLICY_SECTIONS : TERMS_OF_SERVICE_SECTIONS;
  return (
    <View style={[styles.legalDocBox, darkMode && styles.accountDarkLegalDocBox]}>
      <Pressable onPress={onToggle} style={styles.legalDocHeader}>
        <View style={styles.feedbackHeader}>
          <Ionicons name={icon as any} size={18} color={darkMode ? "#d4a768" : colors.coral} />
          <Text style={[styles.feedbackTitle, darkMode && styles.accountDarkTitle]}>{title}</Text>
        </View>
        <Ionicons name={open ? "chevron-up-outline" : "chevron-down-outline"} size={17} color={darkMode ? "#bbb8b4" : colors.muted} />
      </Pressable>
      {open && (
        <View style={styles.legalDocBody}>
          <Text style={[styles.legalUpdatedText, darkMode && styles.accountDarkMutedText]}>Last updated {LEGAL_LAST_UPDATED}{pilot ? " · Admin preview" : ""}</Text>
          {sections.map((section) => (
            <View key={section.title} style={styles.legalDocSection}>
              <Text style={[styles.legalDocSectionTitle, darkMode && styles.accountDarkTitle]}>{section.title}</Text>
              <Text style={[styles.legalDocText, darkMode && styles.accountDarkMutedText]}>{section.body}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

