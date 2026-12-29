import Ionicons from "@expo/vector-icons/Ionicons";
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { invitationLink, invitationMessage, type InviteKind } from "@/data/communityInvitation";
import { AppButton } from "./ui";
import { theme } from "./theme";

function InviteQr({ link }: { link: string }) {
  const image = useRef<Image>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const frame = requestAnimationFrame(() => {
      const element = image.current as unknown as HTMLElement | null;
      element?.scrollIntoView?.({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const qr = useMemo(() => {
    const matrix = qrcode(0, "M");
    matrix.addData(link);
    matrix.make();
    return matrix;
  }, [link]);
  const label = "Invitation QR code. Use your phone’s camera to scan.";
  const modules = qr.getModuleCount();
  const size = (modules + 8) * 4;
  const uri = useMemo(() => Platform.OS === "web" ? qr.createDataURL(4, 16) : "", [qr]);
  if (uri) return <Image ref={image} accessibilityLabel={label} source={{ uri }} style={{ width: size, height: size, alignSelf: "center" }} />;
  // Native builds may not have a GIF decoder. Draw contiguous dark runs with a four-module quiet zone.
  return <View accessible accessibilityLabel={label} style={{ padding: 16, alignSelf: "center", backgroundColor: "#fff" }}>
    {Array.from({ length: modules }, (_, y) => {
      const runs = [];
      for (let x = 0; x < modules;) {
        const start = x++;
        if (!qr.isDark(y, start)) continue;
        while (x < modules && qr.isDark(y, x)) x++;
        runs.push(<View key={start} style={{ position: "absolute", left: start * 4, width: (x - start) * 4, height: 4, backgroundColor: "#000" }} />);
      }
      return <View key={y} style={{ width: modules * 4, height: 4 }}>{runs}</View>;
    })}
  </View>;
}

export function ShareInvitation({ kind, code, dark, settings = false }: {
  kind: InviteKind; code: string; dark: boolean; settings?: boolean;
}) {
  const [feedback, report] = useState("");
  const [visible, show] = useState(false);
  const [manual, setManual] = useState("");
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const link = invitationLink(kind, code);
  const message = invitationMessage(kind, code);
  const web = Platform.OS === "web";
  const canShare = !web || (typeof navigator !== "undefined" && !!navigator.share);
  async function send(text: string, copy = false) {
    report("");
    setManual("");
    try {
      if (!web) await Share.share({ message: text });
      else if (!copy && navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        report(text === code ? "Code copied." : text === link ? "Private link copied." : "Invitation copied. Paste it into a private message.");
      }
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      setManual(text);
      report("Select the text below to copy it manually.");
    }
  }
  return <View style={{ gap: 10 }}>
    <AppButton label={canShare ? "Share invitation" : "Copy invitation"} variant={settings ? "secondary" : "primary"} onPress={() => send(message)} />
    <View style={s.row}>
      {!settings && <AppButton style={s.action} variant="secondary" label={web ? "Copy code" : "Share code only"} onPress={() => send(code, true)} />}
      {link && <AppButton style={s.action} variant="secondary" label={web ? "Copy link" : "Share link"} onPress={() => send(link, true)} />}
      {web && canShare && <AppButton style={s.action} variant="secondary" label="Copy invitation" onPress={() => send(message, true)} />}
    </View>
    {!!feedback && <Text accessibilityLiveRegion="polite" style={{ color: palette.muted }}>{feedback}</Text>}
    {!!manual && <Text selectable style={{ color: palette.ink }}>{manual}</Text>}
    {link && <>
      <Pressable accessibilityRole="button" aria-expanded={visible} onPress={() => show(!visible)} style={[s.row, { minHeight: 44, justifyContent: "center" }]}>
        <Ionicons name="qr-code-outline" size={19} color={accent} />
        <Text style={{ fontWeight: "700", color: accent }}>{visible ? "Hide QR code" : "Show QR code"}</Text>
      </Pressable>
      {visible && <>
        <InviteQr link={link} />
        <Text style={{ color: palette.muted, textAlign: "center", lineHeight: 20 }}>Scan with a phone camera, then sign in and review the invitation.</Text>
      </>}
    </>}
  </View>;
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 },
  action: { flexBasis: 125, flexGrow: 1, flexShrink: 1 }
});
