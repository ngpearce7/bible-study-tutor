import { InlineHelpLink } from "./InlineHelpLink";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { styles } from "./appStyles";

export default function EditorTipsDialog({ compact, dark, onClose }: {
  compact: boolean;
  dark: boolean;
  onClose: () => void;
}) {
  const accent = dark ? "#d4a768" : "#24496b";
  const body = [styles.contextHelpTipText, { flex: 0 }, dark && styles.accountDarkText];
  const bold = { fontWeight: "700" } as const;
  const web = Platform.OS === "web";

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={[styles.contextHelpOverlay, { justifyContent: "center" }]}>
        <Pressable accessible={false} style={styles.contextHelpScrim} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.contextHelpCard, { marginTop: 0, maxHeight: "85%" }, dark && styles.accountDarkMainCard]}>
          <View style={styles.contextHelpHeader}>
            <Text accessibilityRole="header" style={[styles.feedbackTitle, dark && styles.accountDarkTitle]}>Editor tips</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close editor tips" hitSlop={6} onPress={onClose} style={styles.inlineHelpButton}>
              <Ionicons name="close-outline" size={22} color={accent} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>
            <View style={{ backgroundColor: dark ? "#263341" : "#edf4fa", padding: 12, borderRadius: 10, gap: 6 }}>
              <Text accessibilityRole="header" style={[bold, { color: accent }]}>Insert Scripture</Text>
              <Text style={body}>
                Type <Text style={bold}>Psalm 1:1</Text> or a range like <Text style={bold}>John 3:16-17</Text> in your note. Pause with the cursor just after the last number.
              </Text>
              <Text style={body}>
                Choose <Text style={bold}>Insert</Text> to add the words from your selected Bible translation. Choose <Text style={bold}>×</Text> to keep just the reference.
              </Text>
              <InlineHelpLink id="insert-scripture" label="Scripture insertion guide" dark={dark} />
            </View>
            <Text style={body}>
              <Text style={bold}>No prompt? </Text>
              {compact ? "Expand Editing tools, then open the gear. " : "Open the gear beside Tips. "}
              Untick “Disable scripture insert popup” and choose Save.
            </Text>
            <Text style={body}>
              <Text style={bold}>Style inserted verses. </Text>
              Use the gear to choose bold, italic, colour and whether the reference comes before or after the verse.
            </Text>
            <Text style={body}>
              <Text style={bold}>Format your notes. </Text>
              Select text and choose B for bold, I for italics or U for underline. Open ••• and choose H to highlight.
              {web && !compact && " Hold H to choose a highlight colour."}
            </Text>
            <Text style={body}>
              <Text style={bold}>Make a list. </Text>
              Select lines and choose the list icon for bullets or 1. for a numbered list.
            </Text>
            <Text style={body}>
              <Text style={bold}>Insert Scripture. </Text>
              Choose the book icon and select verses from your passage. Check the selection before you insert it.
            </Text>
            {web && (
              <Text style={body}>
                <Text style={bold}>Undo or redo. </Text>
                Use the curved left arrow to undo an edit and the right arrow to bring it back.
              </Text>
            )}
            <InlineHelpLink id="formatting" label="Formatting guide" dark={dark} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
