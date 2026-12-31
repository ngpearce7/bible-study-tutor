import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";
import { theme } from "./theme";

type Props = {
  dark: boolean;
  locked: boolean;
  onUnlock: () => void;
  onLock?: () => void;
};

export function PrivateNotesControl({ dark, locked, onUnlock, onLock }: Props) {
  const [confirming, setConfirming] = useState(false);
  if (!locked && !onLock) return null;
  const palette = dark ? theme.dark : theme.light;
  const label = locked ? "Private notes locked. Unlock private notes" : "Private notes unlocked. Lock private notes";
  const cancel = () => setConfirming(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={label}
        {...(Platform.OS === "web" ? { title: label } : {})}
        onPress={locked ? onUnlock : () => setConfirming(true)}
        style={({ pressed }) => ({
          width: 44, height: 44, alignItems: "center", justifyContent: "center",
          borderRadius: 22, backgroundColor: pressed ? palette.selected : undefined,
        })}>
        <Ionicons name={locked ? "lock-closed-outline" : "lock-open-outline"}
          size={19} color={dark ? theme.dark.bronze : theme.light.ink} />
      </Pressable>
      {confirming && !locked && (
        <Modal visible transparent animationType="fade" onRequestClose={cancel} accessibilityLabel="Lock private notes?">
          <View style={{ flex: 1, backgroundColor: "#0008", justifyContent: "center", alignItems: "center", padding: 20 }}>
            <View accessibilityViewIsModal style={{ width: "100%", maxWidth: 380, padding: 20, gap: 14, borderRadius: 16, backgroundColor: palette.surface }}>
              <Text accessibilityRole="header" style={{ color: palette.ink, fontSize: 20, fontWeight: "700" }}>Lock private notes?</Text>
              <Text style={{ color: palette.muted, lineHeight: 21 }}>This locks your journal on this device. Save any unfinished writing before locking.</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 12 }}>
                <Pressable accessibilityRole="button" onPress={cancel} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12 }}>
                  <Text style={{ color: palette.ink, fontWeight: "600" }}>Cancel</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => { cancel(); onLock?.(); }}
                  style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 18, borderRadius: 12, backgroundColor: dark ? theme.dark.bronze : theme.brand.navy }}>
                  <Text style={{ color: dark ? theme.dark.page : theme.light.surface, fontWeight: "700" }}>Lock now</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}
