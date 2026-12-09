import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import { protect, reveal } from "./deviceCipher";
import { open, seal, newKey, verifier } from "./journalCrypto";
import { passwordMaterial, signInPrefix } from "./journalSignIn";
import type { JournalKey } from "./journalFields";

const id = (profile: string) => signInPrefix + profile;
export function hasPasswordUnlock(profile: string) {
  try { return !!localStorage.getItem(id(profile)); } catch { return false; }
}
export function forgetPasswordUnlock(profile: string) { localStorage.removeItem(id(profile)); }

async function derive(material: CryptoKey, salt: string) {
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(hexToBytes(salt)), iterations: 600000
  }, material, 256);
  return bytesToHex(new Uint8Array(bits));
}

export async function enablePasswordUnlock(key: JournalKey, password: string) {
  if (password.length < 8) throw Error("Password too short");
  const name = id(key.profile);
  const salt = newKey();
  const secret = await derive(await passwordMaterial(password), salt);
  const wrapped = seal(secret, name, key.code);
  // The password alone cannot open a copied browser storage record.
  const value = await protect(name, JSON.stringify({ salt, wrapped }));
  const copy = JSON.parse(await reveal(name, value));
  if (open(secret, name, copy.wrapped) !== key.code) throw Error("Verification failed");
  localStorage.setItem(name, value);
}
export async function unlockPassword(profile: string, expected: string, material: CryptoKey) {
  const name = id(profile);
  const value = localStorage.getItem(name);
  if (!value) throw Error("Device not linked");
  const { salt, wrapped } = JSON.parse(await reveal(name, value));
  const code = open(await derive(material, salt), name, wrapped);
  if (typeof code !== "string" || verifier(code, profile) !== expected || localStorage.getItem(name) !== value)
    throw Error("Journal has changed");
  return code;
}
