import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import { open, seal, verifier } from "./journalCrypto";
import { randomBytes } from "./randomBytes";

type Saved = { id: string; salt: string; wrapped: string };
const alias = (profile: string) => "bst.journal.passkey.v1." + profile;
const context = (profile: string, id: string) => "device-wrap:" + profile + ":" + id;

export async function deviceAvailable() {
  if (typeof window === "undefined" || !window.isSecureContext || !window.PublicKeyCredential ||
      !navigator.credentials?.create || !navigator.credentials.get || window.top !== window) return false;
  try {
    const caps = await PublicKeyCredential.getClientCapabilities?.();
    return caps?.["extension:prf"] !== false && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch { return false; }
}

export function hasDevice(profile: string) {
  try { return !!localStorage.getItem(alias(profile)); } catch { return false; }
}
export async function forgetDevice(profile: string) { localStorage.removeItem(alias(profile)); }

async function derive(id: string, salt: string) {
  const credential = await navigator.credentials.get({ publicKey: {
    challenge: randomBytes(32), userVerification: "required", timeout: 60000,
    allowCredentials: [{ type: "public-key", id: new Uint8Array(hexToBytes(id)) }],
    extensions: { prf: { eval: { first: new Uint8Array(hexToBytes(salt)) } } }
  } }) as PublicKeyCredential | null;
  if (!credential || bytesToHex(new Uint8Array(credential.rawId)) !== id) throw Error("Incorrect passkey");
  return verifiedSecret(credential, (credential.response as AuthenticatorAssertionResponse).authenticatorData);
}

function verifiedSecret(credential: PublicKeyCredential, data: ArrayBuffer) {
  const flags = new Uint8Array(data)[32];
  const secret = credential.getClientExtensionResults().prf?.results?.first;
  if ((flags & 5) !== 5 || !secret || secret.byteLength !== 32) throw Error("Verified passkey required");
  return bytesToHex(ArrayBuffer.isView(secret) ? new Uint8Array(secret.buffer, secret.byteOffset, secret.byteLength) : new Uint8Array(secret));
}

export type PendingPasskey = { id: string; salt: string };
export async function rememberDevice(profile: string, code: string): Promise<PendingPasskey | undefined> {
  const salt = bytesToHex(randomBytes(32));
  const credential = await navigator.credentials.create({ publicKey: {
    rp: { name: "Bible Study Tutor" },
    user: { id: randomBytes(32), name: "Journal " + salt.slice(0, 6), displayName: "Bible Study Tutor journal" },
    challenge: randomBytes(32), timeout: 60000,
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "required", userVerification: "required" },
    extensions: { prf: { eval: { first: new Uint8Array(hexToBytes(salt)) } } }
  } }) as PublicKeyCredential | null;
  if (!credential) throw Error("Passkey creation cancelled");
  const id = bytesToHex(new Uint8Array(credential.rawId));
  const prf = credential.getClientExtensionResults().prf;
  if (prf?.enabled === false) throw Error("Passkey encryption unavailable");
  const response = credential.response as AuthenticatorAttestationResponse;
  // Some providers return the secret only on a separate, user-initiated assertion.
  if (!prf?.results?.first || !response.getAuthenticatorData) return { id, salt };
  store(profile, code, id, salt, verifiedSecret(credential, response.getAuthenticatorData()));
}

export async function confirmDevice(profile: string, code: string, { id, salt }: PendingPasskey) {
  store(profile, code, id, salt, await derive(id, salt));
}

function store(profile: string, code: string, id: string, salt: string, secret: string) {
  const wrapped = seal(secret, context(profile, id), code);
  if (open(secret, context(profile, id), wrapped) !== code) throw Error("Verification failed");
  localStorage.setItem(alias(profile), JSON.stringify({ id, salt, wrapped }));
}

export async function loadDevice(profile: string) {
  const { id, salt, wrapped }: Saved = JSON.parse(localStorage.getItem(alias(profile)) || "null");
  const secret = await derive(id, salt);
  const code = open(secret, context(profile, id), wrapped);
  if (typeof code !== "string") throw Error("Invalid key");
  verifier(code, profile);
  return code;
}
