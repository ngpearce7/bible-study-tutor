import { createSecureDeviceKey } from "./secureRandom";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const key = "bible-study-tutor-client-key";

let cachedDeviceKey: string | undefined;
export const getCachedDeviceKey = () => cachedDeviceKey;

let loadingDeviceKey: Promise<string> | undefined;
export async function getDeviceKey() {
  if (cachedDeviceKey) return cachedDeviceKey;
  if (!loadingDeviceKey) loadingDeviceKey = loadDeviceKey().then(value => {
    cachedDeviceKey = value;
    return value;
  }).catch(error => { loadingDeviceKey = undefined; throw error; });
  return loadingDeviceKey;
}

// Browsing on a new device needs neither a credential nor a profile.
export async function existingDeviceKey() {
  if (cachedDeviceKey) return cachedDeviceKey;
  if (loadingDeviceKey) return loadingDeviceKey;
  if (Platform.OS === "web") {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  return SecureStore.getItemAsync(key);
}

async function loadDeviceKey() {
  const existing = await existingDeviceKey();
  if (existing) return existing;
  if (Platform.OS === "web") {
    const created = createKey();
    try { localStorage.setItem(key, created); } catch { /* Keep the in-memory key. */ }
    return created;
  }

  const created = createKey();
  await SecureStore.setItemAsync(key, created);
  return created;
}

function createKey() { return createSecureDeviceKey(); }
