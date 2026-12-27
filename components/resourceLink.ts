import { Alert, Linking, Platform } from "react-native";

export function resourceLinkProps(path: string) {
  if (Platform.OS === "web" && typeof window !== "undefined" && /^https?:$/.test(window.location.protocol)) {
    return { href: path, hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } };
  }
  const url = path.startsWith("https://") ? path : "https://biblestudytutor.org" + path;
  return { onPress: () => Linking.openURL(url).catch(() => Alert.alert("Couldn’t open resource", url)) };
}
