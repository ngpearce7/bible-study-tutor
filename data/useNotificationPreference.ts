import { useEffect, useState } from "react";
import storage from "./deviceStorage";

// This presentation choice never marks inbox items read or changes account mutes.
export function useNotificationPreference(profileId: string | null, setting: "badges" | "previews") {
  const key = profileId ? `bst-community-${setting}-${profileId}` : null;
  const [choice, setChoice] = useState({ key: null as string | null, visible: true, busy: false, error: "" });
  useEffect(() => {
    let active = true;
    if (!key) {
      setChoice({ key, visible: false, busy: false, error: "" });
    } else {
      storage.getItem(key).then(value => {
        if (active) setChoice({ key, visible: value === null, busy: false, error: "" });
      }).catch(() => {
        if (active) setChoice({ key, visible: false, busy: false, error: "Couldn’t load notification preferences." });
      });
    }
    return () => { active = false; };
  }, [key]);

  const ready = !!key && choice.key === key;
  async function toggle() {
    if (!key || !ready || choice.busy) return;
    setChoice({ ...choice, busy: true, error: "" });
    try {
      if (choice.visible) await storage.setItem(key, "off");
      else await storage.removeItem(key);
      setChoice(current => current.key === key ? { ...current, visible: !choice.visible, busy: false } : current);
    } catch {
      setChoice(current => current.key === key ? { ...current, busy: false, error: "Couldn’t save notification preferences." } : current);
    }
  }
  return { visible: ready && choice.visible, disabled: !ready || choice.busy, error: ready ? choice.error : "", toggle };
}
