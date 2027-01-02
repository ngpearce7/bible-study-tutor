import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { theme } from "./theme";

export function SignInHelp({
  dark,
  children,
}: {
  dark: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const color = dark ? theme.dark.muted : theme.light.muted;
  return (
    <View style={{ gap: 12, marginTop: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Need help signing in?"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen((value) => !value)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          minHeight: 44,
          gap: 6,
        }}
      >
        <Text style={{ color, fontSize: 14, lineHeight: 21, flexShrink: 1 }}>
          Need help signing in?
        </Text>
        <Ionicons
          accessible={false}
          name={open ? "chevron-up" : "chevron-down"}
          size={16}
          color={color}
        />
      </Pressable>
      {open && children}
    </View>
  );
}
