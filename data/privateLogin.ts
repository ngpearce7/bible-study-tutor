// Browser client. Only the requests, registration record and sealed envelope cross the wire.
import { client, ready } from "@serenity-kit/opaque";
import { hkdf } from "@noble/hashes/hkdf";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";
import { toByteArray } from "base64-js";
import { newKey, normalizeKey, open, seal, verifier } from "./journalCrypto";
import type { JournalKey } from "./journalFields";

export type Enrollment = { registrationRecord: string; envelope: string; verifier: string };
export type LoginResponse = { loginResponse: string; challenge: string; profile: string };
export type LoginTransport = {
  start: (request: string) => Promise<LoginResponse>;
  finish: (challenge: string, proof: string) => Promise<{ envelope: string; verifier: string }>;
};
const purpose = (profile: string) => "bst:opaque:journal:v1:" + profile;
function wrappingKey(exportKey: string, profile: string) {
  const bytes = toByteArray(exportKey.replace(/-/g, "+").replace(/_/g, "/").padEnd(88, "="));
  if (bytes.length !== 64) throw Error("Invalid export key");
  return bytesToHex(hkdf(sha256, bytes, undefined, utf8ToBytes(purpose(profile)), 32));
}

export function recoverJournal(profile: string, expected: string, input: string): JournalKey {
  const code = normalizeKey(input);
  if (verifier(code, profile) !== expected) throw Error("Wrong journal recovery key");
  return { profile, code };
}

// Rewrap the same data key on password change or recovery. Never regenerate it for an encrypted journal.
export async function prepareEnrollment(
  profile: string, password: string, respond: (request: string) => Promise<string>,
  existing?: { verifier: string; code: string }
) {
  if (!profile || password.length < (existing ? 8 : 12) || password.length > 200) throw Error("Invalid password length");
  const journal = existing ? recoverJournal(profile, existing.verifier, existing.code) : { profile, code: newKey() };
  await ready;
  const { clientRegistrationState, registrationRequest } = client.startRegistration({ password });
  const registrationResponse = await respond(registrationRequest);
  const { registrationRecord, exportKey } = client.finishRegistration({
    clientRegistrationState, registrationResponse, password, identifiers: { client: profile }
  });
  const secret = wrappingKey(exportKey, profile);
  const envelope = seal(secret, purpose(profile), journal.code);
  if (open(secret, purpose(profile), envelope) !== journal.code) throw Error("Could not verify the saved key");
  return { journal, record: { registrationRecord, envelope, verifier: verifier(journal.code, profile) } };
}

export async function privateLogin(password: string, transport: LoginTransport): Promise<JournalKey> {
  await ready;
  const { clientLoginState, startLoginRequest } = client.startLogin({ password });
  const { profile, challenge, loginResponse } = await transport.start(startLoginRequest);
  const result = client.finishLogin({ clientLoginState, loginResponse, password, identifiers: { client: profile } });
  if (!result) throw Error("Sign-in failed");
  const { envelope, verifier: expected } = await transport.finish(challenge, result.finishLoginRequest);
  const code = open(wrappingKey(result.exportKey, profile), purpose(profile), envelope);
  if (typeof code !== "string") throw Error("Invalid journal key");
  return recoverJournal(profile, expected, code);
}
