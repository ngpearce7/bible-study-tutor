import { Text, View } from "react-native";
import { getHelpGuide, type HelpGuide, type HelpGuideId } from "@/data/helpGuides";
import { styles } from "./appStyles";
import { HelpWalkthrough } from "./HelpWalkthrough";

export function HelpArticle({ guide, dark }: { guide: HelpGuide; dark: boolean }) {
  const instructions = guide.steps.map((step, index) => (
    <View key={step} style={styles.helpGuideStep}>
      <Text style={[styles.helpGuideStepNumber, dark && styles.helpDarkGuideStepNumber]}>{index + 1}</Text>
      <Text style={[styles.helpGuideStepText, { fontSize: 14, lineHeight: 21 }, dark && styles.accountDarkText]}>{step}</Text>
    </View>
  ));
  return guide.preview ? (
    <HelpWalkthrough id={guide.preview} steps={guide.steps} dark={dark}>{instructions}</HelpWalkthrough>
  ) : <>{instructions}</>;
}

export default function InlineArticle({ id, dark }: { id: HelpGuideId; dark: boolean }) {
  const guide = getHelpGuide(id);
  if (!guide) return null;
  return (
    <View style={{ gap: 12, paddingVertical: 8 }}>
      <Text accessibilityRole="header" style={[styles.helpFaqQuestion, dark && styles.accountDarkTitle]}>{guide.title}</Text>
      <HelpArticle guide={guide} dark={dark} />
    </View>
  );
}
