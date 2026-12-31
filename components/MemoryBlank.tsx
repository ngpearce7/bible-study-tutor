import { scriptureType } from "./scriptureType";
import { memo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInput as TextInputType } from "react-native";
import {
  formatMemoryBlankValue,
  memoryAnswerIsReference,
  memoryBlankWidth,
  memoryHintRevealCount,
  memoryHintText,
  normalizeMemoryAnswer
} from "@/data/memory";
import { StableMemoryInputSlot } from "./StableMemoryInput";
import { colors } from "@/components/ui";

type MemoryBlankProps = {
  token: { index: number; answer: string };
  position?: number;
  total?: number;
  value: string;
  checked?: boolean;
  editable?: boolean;
  hintsVisible: boolean;
  hintLevel: number;
  inputRef?: (input: TextInputType | null) => void;
  onChange: (value: string, plainText?: string) => void;
  onSubmit?: (value: string) => void;
  onMoreHint: () => void;
  returnKeyType?: "next" | "done";
  compact?: boolean;
  darkMode?: boolean;
  autoFocus?: boolean;
};

function MemoryBlankComponent({
  token,
  position,
  total,
  value,
  checked = false,
  editable = true,
  hintsVisible,
  hintLevel,
  inputRef,
  onChange,
  onSubmit,
  onMoreHint,
  returnKeyType = "next",
  compact = false,
  darkMode = false,
  autoFocus = false
}: MemoryBlankProps) {
  const label = position && total ? `Blank ${position} of ${total}, word ${token.index + 1}` : `Word ${token.index + 1}`;
  const [attempted, setAttempted] = useState(false);
  const correct = !!value && normalizeMemoryAnswer(value) === normalizeMemoryAnswer(token.answer);
  const normalizedValue = normalizeMemoryAnswer(value);
  const normalizedAnswer = normalizeMemoryAnswer(token.answer);
  const incorrect = !!normalizedValue && !correct && (attempted || checked || normalizedValue.length >= normalizedAnswer.length);
  const canShowMoreHint = memoryHintRevealCount(token.answer, hintLevel) < token.answer.replace(/[^a-z0-9]/gi, "").length;

  return (
    <View style={[styles.wrap, { width: memoryBlankWidth(token.answer, compact) }]}>
      <StableMemoryInputSlot index={token.index} inputRef={inputRef} inputProps={{
        accessibilityLabel: label,
        autoFocus,
        editable,
        value,
        onChangeText: (nextValue) => {
          setAttempted(false);
          onChange(formatMemoryBlankValue(token.answer, nextValue));
        },
        onFocus: () => setAttempted(false),
        onBlur: () => setAttempted(true),
        onSubmitEditing: (event) => {
          setAttempted(true);
          onSubmit?.(event.nativeEvent?.text ?? value);
        },
        autoCapitalize: "none",
        autoCorrect: false,
        spellCheck: false,
        blurOnSubmit: false,
        keyboardType: memoryAnswerIsReference(token.answer) ? "numbers-and-punctuation" : "default",
        returnKeyType,
        style: [
          styles.input,
          darkMode && styles.darkInput,
          correct && styles.correctInput,
          darkMode && correct && styles.darkCorrectInput,
          incorrect && styles.incorrectInput
        ]
      }} />
      {hintsVisible && (
        <View pointerEvents={correct ? "none" : "auto"} accessibilityElementsHidden={correct} importantForAccessibility={correct ? "no-hide-descendants" : "auto"} style={[styles.hintRow, correct && { opacity: 0 }]}>
          <Text style={[styles.hintText, compact && styles.compactHintText, darkMode && styles.darkHintText]}>{memoryHintText(token.answer, hintLevel)}</Text>
          {canShowMoreHint && (
            <Pressable accessibilityRole="button" accessibilityLabel={"More hints for " + label} disabled={correct} onPress={onMoreHint} style={styles.moreHintButton}>
              <Text style={[styles.moreHintText, darkMode && styles.darkMutedText]}>Hint</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

export const MemoryBlank = memo(MemoryBlankComponent);

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 1,
    minHeight: 45
  },
  input: {
    backgroundColor: "transparent",
    borderBottomColor: colors.coral,
    borderBottomWidth: 2,
    borderColor: "transparent",
    borderRadius: 0,
    borderWidth: 0,
    color: colors.ink,
    fontSize: 16,
    ...scriptureType,
    lineHeight: 25,
    minHeight: 32,
    paddingHorizontal: 4,
    paddingVertical: 0,
    textAlign: "center",
    width: "100%"
  },
  correctInput: {
    backgroundColor: "rgba(138, 154, 91, 0.14)",
    borderColor: "rgba(102, 114, 78, 0.35)",
    borderBottomColor: colors.olive
  },
  darkInput: {
    color: "#f6f2ed"
  },
  darkCorrectInput: {
    backgroundColor: "rgba(233, 183, 106, 0.14)",
    borderColor: "rgba(233, 183, 106, 0.34)",
    borderBottomColor: "#d4a768",
    color: "#f6f2ed"
  },
  incorrectInput: {
    backgroundColor: "rgba(201, 103, 80, 0.18)",
    borderColor: "rgba(201, 103, 80, 0.75)",
    borderBottomColor: colors.coral,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.coral
  },
  hintRow: {
    alignItems: "center",
    gap: 2
  },
  hintText: {
    color: colors.coral,
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 12
  },
  compactHintText: {
    fontSize: 12,
    lineHeight: 15
  },
  darkHintText: {
    color: "#ee9b87"
  },
  moreHintButton: {
    paddingHorizontal: 3,
    paddingVertical: 1
  },
  moreHintText: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    lineHeight: 10
  },
  darkMutedText: {
    color: "#b9b0a3"
  }
});
