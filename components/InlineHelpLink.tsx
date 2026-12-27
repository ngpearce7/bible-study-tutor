import { lazy, Suspense, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { HelpGuideId } from "@/data/helpGuides";
import { theme } from "./theme";

// Share the Help tab's lazy entry so Metro keeps the guide library out of startup.
const InlineArticle = lazy(() => import("@/components/HelpTab").then(module => ({ default: module.InlineArticle })));

// Keep sensitive forms and unsaved writing mounted while the reader follows the guide.
export function InlineHelpLink({ id, label, dark = false }: {
  id: HelpGuideId; label: string; dark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const color = dark ? theme.dark.bronze : theme.brand.navy;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open}
        style={{ minHeight: 40, justifyContent: "center" }} onPress={() => setOpen(!open)}>
        <Text style={{ color, fontWeight: "600", textDecorationLine: "underline" }}>{open ? "Hide guide" : label}</Text>
      </Pressable>
      {open && <Suspense fallback={<Text style={{ color }}>Loading guide…</Text>}>
        <InlineArticle id={id} dark={dark} />
      </Suspense>}
    </View>
  );
}
