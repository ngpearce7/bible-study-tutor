import { xchacha20poly1305 } from "@noble/ciphers/chacha";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex, hexToBytes, concatBytes, utf8ToBytes } from "@noble/hashes/utils";
import { fromByteArray, toByteArray } from "base64-js";
import { randomBytes } from "./randomBytes";

export const newKey = () => bytesToHex(randomBytes(32));
export const normalizeKey = (s: string) => s.replace(/[\s-]/g, "").toLowerCase();
export function verifier(code: string, profile: string) {
  if (!/^[a-f0-9]{64}$/.test(code)) throw Error("Invalid recovery key");
  return bytesToHex(sha256(concatBytes(utf8ToBytes("bst:verify:1:" + profile), hexToBytes(code))));
}
// JSON escaping also preserves lone surrogates on mobile runtimes.
export function seal(code: string, context: string, value: unknown) {
  const nonce = randomBytes(24);
  const cipher = xchacha20poly1305(hexToBytes(code), nonce, utf8ToBytes("bst:1:" + context));
  return "bst1." + fromByteArray(concatBytes(nonce, cipher.encrypt(utf8ToBytes(JSON.stringify(value)))));
}
export function open(code: string, context: string, value: string) {
  if (!value.startsWith("bst1.")) throw Error("Unknown encrypted format");
  const bytes = toByteArray(value.slice(5));
  const cipher = xchacha20poly1305(hexToBytes(code), bytes.slice(0, 24), utf8ToBytes("bst:1:" + context));
  const plain = cipher.decrypt(bytes.subarray(24));
  return JSON.parse(new TextDecoder().decode(plain));
}
