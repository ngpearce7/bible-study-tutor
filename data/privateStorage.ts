import AsyncStorage from "./deviceStorage";
import { protect, reveal } from "./deviceCipher";

// Synchronous cache supports immediate recovery reads; disk writes are serialized.
const encryptedProfiles = new Set<string>();
const cache = new Map<string, string>();
let writes: Promise<void> = Promise.resolve();
export function clearRecoveryCache() { cache.clear(); }
export async function hydratePrivateStorage(profile: string, pilot = false) {
  if (pilot) encryptedProfiles.add(profile);
  await writes.catch(() => undefined);
  const prefix = "bible-study-tutor-study-recovery-";
  const keys = (await AsyncStorage.getAllKeys()).filter(key =>
    key.startsWith(prefix + profile + "-") || key === prefix + "reader-" + profile);
  let failed = false;
  for (const [key, value] of await AsyncStorage.multiGet(keys)) {
    if (value === null || cache.has(key)) continue;
    try {
      if (value.startsWith("bst1.")) {
        const result = await reveal(key, value);
        if (!cache.has(key)) cache.set(key, result);
      } else if (pilot) await writeRecoveryValue(key, value);
      else cache.set(key, value);
    } catch {
      // A damaged or inaccessible device copy must never block cloud recovery.
      failed = true;
    }
  }
  return !failed;
}
export function readRecoveryValue(key: string) {
  return cache.get(key) ?? null;
}
export function writeRecoveryValue(key: string, value: string) {
  cache.set(key, value);
  const encrypt = [...encryptedProfiles].some(profile => key.startsWith("bible-study-tutor-study-recovery-" + profile + "-") ||
    key === "bible-study-tutor-study-recovery-reader-" + profile);
  const next = writes.catch(() => undefined).then(async () => AsyncStorage.setItem(key, encrypt ? await protect(key, value) : value));
  writes = next;
  return next;
}
export function removeRecoveryValue(key: string) {
  cache.delete(key);
  writes = writes.catch(() => undefined).then(() => AsyncStorage.removeItem(key));
  void writes.catch(() => undefined);
}
