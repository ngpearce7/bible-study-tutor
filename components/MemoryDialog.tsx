import type { KeyboardEvent, ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { AppButton, colors } from "./ui";
import { styles } from "./appStyles";

// React Native Web handles Enter on Pressable, but reserves Space for buttons.
function handleChoiceKey(event: KeyboardEvent<HTMLElement>) {
  const target = event.target as HTMLElement;
  const role = target.getAttribute("role");
  if (role !== "checkbox" && role !== "radio") return;
  if (event.key === " ") {
    event.preventDefault();
    if (!event.repeat) target.click();
  } else if (role === "radio" && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'));
    const step = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
    const next = options[(options.indexOf(target) + step + options.length) % options.length];
    next.focus();
    next.click();
  }
}

type Props = {
  label: string;
  visible?: boolean;
  dark: boolean;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
};

export default function MemoryDialog({ label, visible = true, dark, wide, onClose, children }: Props) {
  return (
    <Modal transparent visible={visible} accessibilityLabel={label} animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.editorDialogOverlay}>
        <Pressable accessible={false} tabIndex={-1} aria-hidden style={[styles.printOptionsScrim, dark && styles.printDarkOptionsScrim]} onPress={onClose} />
        <View {...(Platform.OS === "web" && { onKeyDown: handleChoiceKey })}
          style={[styles.printOptionsCard, wide && styles.memoryBookCollectionCard, styles.memorySafeDialog, dark && styles.accountDarkMainCard]}>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type VerseActionProps = {
  type: "archive" | "remove";
  reference: string;
  dark: boolean;
  phoneLayout: boolean;
  saving: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: (override?: "archive") => void;
};

export function MemoryVerseActionDialog({ type, reference, dark, phoneLayout, saving, error, onCancel, onConfirm }: VerseActionProps) {
  return (
    <MemoryDialog label={type === "archive" ? "Archive memory verse" : "Remove memory verse"} dark={dark} onClose={() => !saving && onCancel()}>
      <ScrollView style={styles.memoryBookCollectionScroll} contentContainerStyle={styles.memoryBookCollectionContent} keyboardShouldPersistTaps="handled">
        <View style={styles.printOptionsHeader}>
          <View style={styles.printOptionsTitleBlock}>
            <Text style={[styles.printOptionsTitle, dark && styles.accountDarkTitle]}>
              {type === "archive" ? "Archive this verse?" : "Remove this verse permanently?"}
            </Text>
            <Text style={[styles.printOptionsSubtitle, dark && styles.accountDarkMutedText]}>{reference}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Cancel memory verse action" onPress={() => !saving && onCancel()} style={styles.markupCloseButton}>
            <Ionicons name="close-outline" size={19} color={dark ? "#bbb8b4" : colors.muted} />
          </Pressable>
        </View>
        <Text style={[styles.helpIntro, dark && styles.accountDarkMutedText]}>
          {type === "archive"
            ? "This stops scheduled reviews and moves the verse to the Archive tab. Your verse, note, and Memory history stay saved. You can restore it whenever you wish."
            : "This deletes the saved verse, its note, and its linked Memory history. You cannot undo this. If you only want to stop reviews, archive the verse instead."}
        </Text>
        {!!error && <Text accessibilityLiveRegion="assertive" style={styles.warningText}>{error}</Text>}
      </ScrollView>
      <View style={[styles.printOptionsActions, phoneLayout && styles.phoneMemoryVerseActionButtons]}>
        <AppButton label="Cancel" variant="secondary" onPress={onCancel} disabled={saving} style={[phoneLayout && styles.phoneMemoryVerseActionButton, dark && styles.homeDarkResumeButton]} labelStyle={dark && styles.homeDarkResumeButtonText} />
        {type === "remove" && (
          <AppButton label="Archive instead" variant="secondary" onPress={() => void onConfirm("archive")} disabled={saving} style={[phoneLayout && styles.phoneMemoryVerseActionButton, dark && styles.homeDarkResumeButton]} labelStyle={dark && styles.homeDarkResumeButtonText} />
        )}
        <AppButton
          label={saving ? "Saving…" : type === "archive" ? "Archive verse" : "Remove permanently"}
          onPress={() => void onConfirm()}
          disabled={saving}
          style={[phoneLayout && styles.phoneMemoryVerseActionButton, type === "remove" && styles.memoryRemoveConfirmButton]}
        />
      </View>
    </MemoryDialog>
  );
}
