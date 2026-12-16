import { v } from "convex/values";
import { maxStudyEnvelope } from "../data/journalFormat";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { isAdminUserId } from "./profileAccess";
import type { Doc } from "./_generated/dataModel";

// A pilot change must never lock an existing owner out of encrypted data.
export function journalPilot(profile: Doc<"profiles">) {
  const id = profile.authUserId;
  return !!id && (!!profile.journalVerifier ||
    (process.env.JOURNAL_PILOT_USER_ID === id && isAdminUserId(id)));
}

export function requireWritingConsent(profile: Doc<"profiles">) {
  if (!journalPilot(profile)) return;
  if (!profile.writingConsent?.allowed || profile.writingConsent.version !== WRITING_CONSENT_VERSION) {
    throw Error("Writing sync is off. Review writing preferences in Account.");
  }
}

// This is a protocol check. Authentication and ownership are verified separately.
export function requireWriteVersion(profile: { journalVerifier?: string; journalReady?: boolean }, version?: number) {
  if (profile.journalVerifier ? (!profile.journalReady || version !== 1) : version !== undefined) {
    throw Error("Update the app and finish unlocking your journal before saving.");
  }
}

export function ciphertext(value: string, max = maxStudyEnvelope) {
  if (value.length < 61 || value.length > max || !/^bst1\.[a-zA-Z0-9+/]+={0,2}$/.test(value)) {
    throw Error("Encrypted data required. Update the app and unlock your journal.");
  }
  return value;
}
export function privateNote(enabled: boolean, text: string | undefined, limit: number) {
  if (!enabled) return text?.trim().slice(0, limit) || undefined;
  return text ? ciphertext(text, limit * 8 + 128) : undefined;
}
export function validateStudy(enabled: boolean, args: {
  sealedStudy?: string; answers: unknown[]; shareNote?: string; methodState?: unknown;
  coachingMoments?: unknown; passageMarkups?: unknown; passageText?: string;
}) {
  if (!enabled) {
    if (args.sealedStudy !== undefined) throw Error("Encryption is not enabled");
    return;
  }
  if (args.answers.length || args.shareNote || args.methodState || args.coachingMoments || args.passageMarkups || args.passageText) {
    throw Error("Update the app and unlock your journal.");
  }
  return ciphertext(args.sealedStudy || "");
}

export const restoredWriting = v.object({
  verifier: v.string(),
  revision: v.string(),
  legacy: v.array(v.string()),
  restored: v.array(v.object({ body: v.string(), review: v.string() }))
});
