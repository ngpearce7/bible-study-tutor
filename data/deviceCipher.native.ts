import * as SecureStore from "expo-secure-store";
import { newKey, open, seal } from "./journalCrypto";
const alias = "bst.local.v1";
let pending: Promise<string> | undefined;
async function load() {
  const existing = await SecureStore.getItemAsync(alias);
  if (existing) return existing;
  const key = newKey();
  await SecureStore.setItemAsync(alias, key, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  return key;
}
function deviceKey() {
  return pending ??= load().catch(error => { pending = undefined; throw error; });
}
export async function protect(id: string, text: string) {
  return seal(await deviceKey(), "local:" + id, text);
}
export async function reveal(id: string, text: string): Promise<string> {
  return open(await deviceKey(), "local:" + id, text);
}
