import { fromByteArray, toByteArray } from "base64-js";

// A non-exportable browser key protects storage copies, not scripts running on this origin.
async function load() {
  const candidate = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  return new Promise<CryptoKey>((resolve, reject) => {
    const request = indexedDB.open("bst-local-keys", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("keys");
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error("Storage busy"));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("keys", "readwrite");
      const store = tx.objectStore("keys");
      const read = store.get("v1");
      read.onsuccess = () => { if (!read.result) store.add(candidate, "v1"); };
      tx.oncomplete = () => { db.close(); resolve(read.result || candidate); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
let pending: Promise<CryptoKey> | undefined;
const key = () => pending ??= load().catch(error => { pending = undefined; throw error; });
export async function protect(id: string, text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(id) },
    await key(), new TextEncoder().encode(text));
  return "bst1." + fromByteArray(iv) + fromByteArray(new Uint8Array(bytes));
}
export async function reveal(id: string, text: string) {
  const iv = new Uint8Array(toByteArray(text.slice(5, 21)));
  const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(id) },
    await key(), new Uint8Array(toByteArray(text.slice(21))));
  return new TextDecoder().decode(bytes);
}
