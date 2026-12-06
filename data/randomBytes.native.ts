import { getRandomValues } from "expo-crypto";
export const randomBytes = (size: number) => getRandomValues(new Uint8Array(size));
