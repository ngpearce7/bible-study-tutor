import { JournalDeviceError } from "./journalDeviceError";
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
  if (!credential || bytesToHex(new Uint8Array(credential.rawId)) !== id) throw new JournalDeviceError("different");
  return verifiedSecret(credential, (credential.response as AuthenticatorAssertionResponse).authenticatorData);
}

function verifiedSecret(credential: PublicKeyCredential, data: ArrayBuffer) {
  const flags = new Uint8Array(data)[32];
  const secret = credential.getClientExtensionResults().prf?.results?.first;
  if ((flags & 5) !== 5) throw new JournalDeviceError("unverified");
  if (!secret || secret.byteLength !== 32) throw new JournalDeviceError("unsupported");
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
  if (prf?.enabled === false) throw new JournalDeviceError("unsupported");
  // Use an explicit assertion for enrolment, even when create() returns
  // PRF output. Only get() exercises the same path as future unlocks.
  return { id, salt };
}

export async function confirmDevice(profile: string, code: string, { id, salt }: PendingPasskey) {
  store(profile, code, id, salt, await derive(id, salt));
}

function store(profile: string, code: string, id: string, salt: string, secret: string) {
  const wrapped = seal(secret, context(profile, id), code);
  if (open(secret, context(profile, id), wrapped) !== code) throw Error("Verification failed");
  try {
    const record = JSON.stringify({ id, salt, wrapped });
    localStorage.setItem(alias(profile), record);
    if (localStorage.getItem(alias(profile)) !== record) throw new JournalDeviceError("storage");
  } catch { throw new JournalDeviceError("storage"); }
}

function savedDevice(profile: string): Saved {
  try {
    const value = JSON.parse(localStorage.getItem(alias(profile)) || "null");
    if (typeof value?.id === "string" && /^(?:[a-f0-9]{2})+$/.test(value.id) &&
        typeof value.salt === "string" && /^[a-f0-9]{64}$/.test(value.salt) &&
        typeof value.wrapped === "string") return value;
  } catch { /* The browser may have cleared or restricted site storage. */ }
  throw new JournalDeviceError("missing");
}

// Only available from an unlocked journal. Reuse the registered credential,
// replacing just this browser's wrapped copy after successful verification.
export async function repairDevice(profile: string, code: string) {
  const { id } = savedDevice(profile);
  await confirmDevice(profile, code, { id, salt: bytesToHex(randomBytes(32)) });
}

export async function loadDevice(profile: string) {
  const { id, salt, wrapped } = savedDevice(profile);
  const secret = await derive(id, salt);
  try {
    const code = open(secret, context(profile, id), wrapped);
    if (typeof code !== "string") throw new JournalDeviceError("mismatch");
    verifier(code, profile);
    return code;
  } catch { throw new JournalDeviceError("mismatch"); }
}
