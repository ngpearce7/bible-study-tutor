import { useConvexConnectionState } from "convex/react";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

function deviceOffline() {
  return Platform.OS === "web" && typeof navigator !== "undefined" && navigator.onLine === false;
}

// The browser may know the device is offline before the socket times out.
// Going online alone never confirms that a pending write reached the server.
export function useConnectionNotice() {
  const { isWebSocketConnected, inflightMutations } = useConvexConnectionState();
  const [offline, setOffline] = useState(deviceOffline);
  const [delayed, setDelayed] = useState(false);
  const [restored, setRestored] = useState(false);
  const disconnected = offline || !isWebSocketConnected;

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const refresh = () => setOffline(deviceOffline());
    const lost = () => setOffline(true);
    window.addEventListener("offline", lost);
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => {
      window.removeEventListener("offline", lost);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (disconnected) {
      setRestored(false);
      if (delayed) return;
      const timer = setTimeout(() => setDelayed(true), 12000);
      return () => clearTimeout(timer);
    }
    if (delayed) {
      setDelayed(false);
      setRestored(true);
    }
  }, [disconnected, delayed]);

  useEffect(() => {
    if (!restored) return;
    const timer = setTimeout(() => setRestored(false), 8000);
    return () => clearTimeout(timer);
  }, [restored]);

  return {
    disconnected,
    warning: disconnected && delayed,
    offline,
    saving: inflightMutations > 0,
    restored: restored && !disconnected
  };
}
