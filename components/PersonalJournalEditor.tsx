import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Id } from "@/convex/_generated/dataModel";
import { communityReferences } from "@/data/communityScripture";
import { WritingSyncOff } from "@/data/journalContext";
import { personalLimits } from "@/data/personalEntry";
import { EncryptionBadge } from "./EncryptionBadge";
import { JournalButton, journalPalette, j } from "./JournalLayout";

export type PersonalOriginal = {
  _id: Id<"personalEntries">;
  revision: number;
  title: string;
  passage: string;
  note: string;
};

type Props = {
  original: PersonalOriginal | null;
  dark: boolean;
  suspended: boolean;
  save: (
    note: string,
    target?: { entryId: Id<"personalEntries">; revision: number },
  ) => Promise<string | null>;
  close: (saved?: boolean) => void;
};

export function PersonalJournalEditor({
  original,
  dark,
  suspended,
  save,
  close,
}: Props) {
  const c = journalPalette(dark);
  const [title, setTitle] = useState(original?.title ?? "");
  const [reference, setReference] = useState(original?.passage ?? "");
  const [body, setBody] = useState(original?.note ?? "");
  const [discard, confirmDiscard] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const dirty =
    title !== (original?.title ?? "") ||
    reference !== (original?.passage ?? "") ||
    body !== (original?.note ?? "");
  const heading = original ? "Edit personal entry" : "Personal entry";
  const field = {
    color: c.ink,
    backgroundColor: c.surface,
    borderColor: c.line,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    minHeight: 46,
  };
  const label = { color: c.ink, fontWeight: "600" as const, fontSize: 14 };
  const cancel = () => {
    if (saving.current) return;
    if (discard) confirmDiscard(false);
    else if (dirty) confirmDiscard(true);
    else close();
  };
  async function submit(asCopy = false) {
    if (saving.current) return;
    if (!body.trim())
      return setError("Write something before saving your entry.");
    if (body.length > personalLimits.body)
      return setError("Shorten your entry to 6,000 characters before saving.");
    const raw = reference.trim();
    const passage =
      raw &&
      communityReferences(raw).find((match) => match.label === raw)?.passage
        .reference;
    if (raw && !passage)
      return setError(
        "Enter one chapter or verse range, such as John 15:1–5, or leave the reference blank.",
      );
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      const id = await save(
        JSON.stringify({
          title: title.trim(),
          reference: passage || "",
          body: body.trim(),
        }),
        original && !asCopy
          ? { entryId: original._id, revision: original.revision }
          : undefined,
      );
      if (!id) {
        setError(
          "This entry changed or was deleted on another device. Your writing is still here. You can save a separate copy.",
        );
        setConflict(true);
      } else close(true);
    } catch (err) {
      setError(
        err instanceof WritingSyncOff
          ? "Writing sync is off. Your entry hasn’t been saved."
          : "Couldn’t save your entry. Your writing is still here. Please try again.",
      );
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  const [conflict, setConflict] = useState(false);
  return (
    <Modal
      transparent
      visible={!suspended}
      onRequestClose={cancel}
      animationType="fade"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          backgroundColor: "rgba(12,26,42,0.45)",
          justifyContent: "center",
          alignItems: "center",
          padding: 12,
        }}
      >
        <View
          accessibilityViewIsModal
          accessibilityLabel={heading}
          style={{
            maxHeight: "92%",
            width: "100%",
            maxWidth: 620,
            backgroundColor: c.surface,
            borderRadius: 20,
            padding: 16,
            gap: 10,
          }}
        >
          <View style={j.row}>
            <Text
              accessibilityRole="header"
              style={[
                j.grow,
                { fontSize: 21, fontWeight: "700", color: c.ink },
              ]}
            >
              {heading}
            </Text>
            <JournalButton
              label="Close personal entry"
              icon="close-outline"
              color={c.blue}
              onPress={cancel}
            />
          </View>
          {discard ? (
            <>
              <Text style={{ color: c.ink, fontSize: 16 }}>
                Discard your unsaved changes?
              </Text>
              <View style={j.wrap}>
                <JournalButton
                  label="Keep writing"
                  text="Keep writing"
                  color={c.blue}
                  onPress={cancel}
                />
                <JournalButton
                  label="Discard changes"
                  text="Discard changes"
                  color={dark ? "#ffb9af" : "#98362c"}
                  onPress={() => close()}
                />
              </View>
            </>
          ) : (
            <>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  gap: 9,
                  paddingHorizontal: 3,
                  paddingBottom: 4,
                }}
              >
                <Text style={{ color: c.muted, lineHeight: 21 }}>
                  Only you can see this entry in the app. It stays out of
                  Community. Choose Save to keep your writing.
                </Text>
                <EncryptionBadge mode="editor" dark={dark} />
                <Text style={label}>Title (optional)</Text>
                <TextInput
                  accessibilityLabel="Title (optional)"
                  value={title}
                  onChangeText={setTitle}
                  editable={!busy}
                  maxLength={personalLimits.title}
                  style={field}
                />
                <Text style={label}>Scripture reference (optional)</Text>
                <TextInput
                  accessibilityLabel="Scripture reference (optional)"
                  placeholder="Psalm 23 or John 15:1–5"
                  placeholderTextColor={c.muted}
                  value={reference}
                  onChangeText={setReference}
                  editable={!busy}
                  maxLength={personalLimits.reference}
                  style={field}
                />
                <Text style={label}>Your entry</Text>
                <TextInput
                  accessibilityLabel="Your entry"
                  multiline
                  textAlignVertical="top"
                  value={body}
                  onChangeText={setBody}
                  editable={!busy}
                  style={[field, { minHeight: 175, lineHeight: 24 }]}
                />
                <Text
                  style={{ textAlign: "right", color: c.muted, fontSize: 13 }}
                >
                  {body.length} / {personalLimits.body}
                </Text>
              </ScrollView>
              {!!error && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: dark ? "#ffb9af" : "#98362c" }}
                >
                  {error}
                </Text>
              )}
              <View style={[j.wrap, { justifyContent: "flex-end" }]}>
                <JournalButton
                  label="Cancel"
                  text="Cancel"
                  color={c.blue}
                  onPress={cancel}
                />
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => submit(conflict)}
                  style={[
                    j.button,
                    {
                      paddingHorizontal: 17,
                      backgroundColor: c.button,
                      opacity: busy ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text style={[j.buttonText, { color: c.onButton }]}>
                    {busy
                      ? "Saving…"
                      : conflict
                        ? "Save a copy"
                        : original
                          ? "Save changes"
                          : "Save entry"}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
