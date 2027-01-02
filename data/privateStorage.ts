import { createSecureDeviceKey } from "./secureRandom";
import AsyncStorage from "./deviceStorage";
import { protect, reveal } from "./deviceCipher";

// Synchronous cache supports immediate recovery reads; disk writes are serialized.
const encryptedProfiles = new Set<string>();
const cache = new Map<string, string>();
// A pre-upgrade tab can still reuse an old fixed key. Track the exact bytes
// we hydrated so retiring that legacy key cannot erase a later replacement.
const legacyVersions = new Map<string, string>();
let writes: Promise<void> = Promise.resolve();
let generation = 0;
export function clearRecoveryCache() { generation++; cache.clear(); studies.clear(); legacyVersions.clear(); }

// Check for unsynced reader changes without decrypting any cached writing.
export async function prepareLockedStorage(profile: string) {
  encryptedProfiles.add(profile);
  await writes.catch(() => undefined);
  return (await AsyncStorage.getAllKeys()).includes("bible-study-tutor-study-recovery-reader-" + profile);
}
export async function hydratePrivateStorage(profile: string, pilot = false) {
  const current = generation;
  if (pilot) encryptedProfiles.add(profile);
  await writes.catch(() => undefined);
  const prefix = "bible-study-tutor-study-recovery-";
  const keys = (await AsyncStorage.getAllKeys()).filter(key =>
    key.startsWith(prefix + profile + "-") || key === prefix + "reader-" + profile);
  let failed = false;
  for (const [key, value] of await AsyncStorage.multiGet(keys)) {
    if (current !== generation) return false;
    if (value === null || cache.has(key)) continue;
    if (Array.from(studies.values()).some(copy => copy.durable === key)) continue;
    const legacy = !key.includes(":edit:") && key.startsWith(prefix + profile + "-");
    try {
      if (value.startsWith("bst1.")) {
        const result = await reveal(key, value);
        if (current !== generation) return false;
        if (!cache.has(key)) cache.set(key, result);
      } else if (pilot && !legacy) {
        await writeRecoveryValue(key, value);
      } else if (pilot) {
        const sealed = await protect(key, value);
        if (current !== generation || cache.has(key)) continue;
        if (AsyncStorage.matchesSnapshot?.(key, value) === false) continue;
        await AsyncStorage.setItem(key, sealed);
        if (current !== generation) return false;
        if (legacy) legacyVersions.set(key, sealed);
        cache.set(key, value);
        continue;
      } else cache.set(key, value);
      if (legacy) legacyVersions.set(key, value);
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
function persist(key: string, value: string) {
  const encrypt = [...encryptedProfiles].some(profile => key.startsWith("bible-study-tutor-study-recovery-" + profile + "-") ||
    key === "bible-study-tutor-study-recovery-reader-" + profile);
  return async () => AsyncStorage.setItem(key, encrypt ? await protect(key, value) : value);
}
export function writeRecoveryValue(key: string, value: string) {
  cache.set(key, value);
  const next = writes.catch(() => undefined).then(persist(key, value));
  writes = next;
  return next;
}
export function removeRecoveryValue(key: string) {
  cache.delete(key);
  writes = writes.catch(() => undefined).then(() => AsyncStorage.removeItem(key));
  void writes.catch(() => undefined);
}

// Every edit has a distinct disk key. A tab can retire only the exact snapshot
// it read or wrote, never another tab's subsequent edit to the same study.
type StudyCopy = { value: string; durable?: string; legacy?: string };

async function retire(slot: string, legacy?: string) {
  if (legacy !== undefined && AsyncStorage.matchesSnapshot?.(slot, legacy) === false) return;
  await AsyncStorage.removeItem(slot);
}

const studies = new Map<string, StudyCopy>();

export function pendingStudyCopies(key: string) {
  const copies: { slot: string; value: string; updatedAt: number }[] = [];
  for (const [slot, value] of cache) {
    if (slot !== key && !slot.startsWith(key + ":edit:")) continue;
    try {
      // Another tab may have already saved or superseded this snapshot.
      if (AsyncStorage.matchesSnapshot?.(slot, legacyVersions.get(slot)) === false) continue;
      const { updatedAt } = JSON.parse(value);
      if (Number.isFinite(updatedAt)) copies.push({ slot, value, updatedAt });
    } catch { /* Keep unreadable records untouched. */ }
  }
  return copies.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function selectStudyCopy(key: string, slot: string) {
  const value = cache.get(slot);
  if (!value || studies.has(key) || (slot !== key && !slot.startsWith(key + ":edit:"))) return;
  cache.delete(slot);
  studies.set(key, { value, durable: slot, legacy: legacyVersions.get(slot) });
  legacyVersions.delete(slot);
}

export function currentStudyCopy(key: string) {
  return studies.get(key)?.value;
}

export async function writeStudyCopy(key: string, value: string) {
  const copy = studies.get(key) ?? { value };
  copy.value = value;
  studies.set(key, copy);
  const slot = key + ":edit:" + createSecureDeviceKey();
  const save = persist(slot, value);
  // Serialize the replacement and cleanup together. A quota or encryption
  // failure must leave the last successful recovery copy on disk.
  writes = writes.catch(() => undefined).then(async () => {
    await save();
    const previous = copy.durable;
    const legacy = copy.legacy;
    copy.durable = slot;
    copy.legacy = undefined;
    if (previous) await retire(previous, legacy);
  });
  return writes;
}

export function clearStudyCopy(key: string) {
  const copy = studies.get(key);
  if (!copy) return;
  studies.delete(key);
  writes = writes.catch(() => undefined).then(async () => {
    if (copy.durable) await retire(copy.durable, copy.legacy);
  });
  void writes.catch(() => undefined);
}
