import Ionicons from "@expo/vector-icons/Ionicons";
import type { FunctionArgs } from "convex/server";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/convex/_generated/api";
import storage from "@/data/deviceStorage";
import { useMutation } from "@/data/profileClient";
import { theme } from "./theme";

type Mute = FunctionArgs<typeof api.community.setConnectionMute>;
type Layout = {
  view: "encourage" | "connections" | "history";
  connections: "friends" | "circles";
  recent: string;
  history: string;
  prayers: boolean;
  shared: boolean;
};

// Only store presentation choices. Never restore a recipient, draft or open thread.
function parseLayout(raw: string | null): Layout | null {
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (!value || !["encourage", "connections", "history"].includes(value.view) ||
      !["friends", "circles"].includes(value.connections) ||
      !["All", "Shared", "Private"].includes(value.recent) ||
      !["all", "private", "friends", "circles"].includes(value.history)) return null;
  return { view: value.view, connections: value.connections, recent: value.recent,
    history: value.history, prayers: value.prayers === true, shared: value.shared === true };
}

export function useCommunityDevice(profileId: string | null, current: Layout, restore: (layout: Layout) => void) {
  const layoutKey = "bst-community-layout-" + profileId;
  const prayerKey = "bst-prayer-reminder-" + profileId;
  const [reminder, setReminder] = useState<string | null>(null);
  const [remember, setRemember] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, report] = useState("");
  const today = new Date().toDateString();
  useEffect(() => {
    if (!profileId) return;
    let active = true;
    Promise.all([storage.getItem(prayerKey), storage.getItem(layoutKey)]).then(([date, raw]) => {
      if (!active) return;
      setReminder(date);
      const layout = parseLayout(raw);
      if (layout) {
        restore(layout);
        setRemember(true);
      }
    }).catch(() => { if (active) report("Couldn’t read preferences on this device."); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [profileId]);
  const snapshot = JSON.stringify(current);
  useEffect(() => {
    if (ready && remember && profileId) {
      storage.setItem(layoutKey, snapshot).catch(() => {
        setRemember(false);
        report("Couldn’t save the Community layout on this device.");
      });
    }
  }, [ready, remember, layoutKey, snapshot]);
  async function toggleLayout() {
    try {
      report("");
      if (remember) await storage.removeItem(layoutKey);
      setRemember(!remember);
    } catch { report("Couldn’t clear the Community layout on this device."); }
  }
  async function markPrayer(enabled: boolean) {
    try {
      report("");
      if (enabled) await storage.setItem(prayerKey, today);
      else await storage.removeItem(prayerKey);
      setReminder(enabled ? today : null);
    } catch { report("Couldn’t save your prayer reminder on this device."); }
  }
  return { ready, error, remember, toggleLayout, reminder, markPrayer, due: !!reminder && reminder !== today };
}
export type CommunityDevice = ReturnType<typeof useCommunityDevice>;

export function PreferenceSwitch({ label, on, dark, disabled, toggle }: {
  label: string; on: boolean; dark: boolean; disabled?: boolean; toggle: () => void;
}) {
  const palette = dark ? theme.dark : theme.light;
  const accent = on ? (dark ? theme.dark.bronze : theme.brand.navy) : palette.muted;
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} aria-checked={on}
    accessibilityState={{ checked: on, disabled }} disabled={disabled} onPress={toggle}
    style={{ minHeight: 46, flexDirection: "row", gap: 8, alignItems: "center", opacity: disabled ? 0.65 : 1 }}>
    <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: palette.ink }}>{label}</Text>
    <Text style={{ color: accent }}>{on ? "On" : "Off"}</Text>
    <Ionicons name={on ? "checkmark-circle" : "ellipse-outline"} size={21} color={accent} />
  </Pressable>;
}

export function ConnectionMute({ profileId, target, muted, dark }: Mute & { dark: boolean }) {
  const change = useMutation(api.community.setConnectionMute);
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");
  const circle = "circleId" in target;
  return <View>
    <PreferenceSwitch label={circle ? "Mute circle alerts" : "Mute friend alerts"} dark={dark} on={muted}
      disabled={status === "busy"} toggle={async () => {
        setStatus("busy");
        try {
          await change({ profileId, target, muted: !muted });
          setStatus("idle");
        } catch { setStatus("error"); }
      }} />
    <Text style={{ fontSize: 13, lineHeight: 19, color: (dark ? theme.dark : theme.light).muted }}>
      {circle ? "Muting clears and stops alerts from this circle on all your devices."
        : "Muting clears and stops alerts from this friend, including their activity in circles. They won’t be notified."}
    </Text>
    {status === "error" && <Text accessibilityRole="alert" style={{ color: (dark ? theme.dark : theme.light).ink }}>Couldn’t update alerts. Try again.</Text>}
  </View>;
}
