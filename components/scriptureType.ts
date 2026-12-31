import { Platform } from "react-native";

export const serif = Platform.select({ ios: "Georgia", android: "serif", default: "Georgia, serif" });

export const scriptureType = { fontFamily: serif, fontWeight: "400" } as const;
