// Shared by the Convex readiness check and the device serializer. The envelope
// contains a 24-byte nonce, a 16-byte tag and the five-character "bst1." prefix.
export const maxStudyEnvelope = 900000;
export const studyFields = ["answers", "shareNote", "methodState", "passageMarkups", "coachingMoments", "passageText"] as const;
export function studyContent(row: Record<string, unknown>) {
  return Object.fromEntries(studyFields.map(field => [field, row[field]]));
}
export function studyFits(row: Record<string, unknown>) {
  const bytes = new TextEncoder().encode(JSON.stringify(studyContent(row))).length;
  return 5 + 4 * Math.ceil((bytes + 40) / 3) <= maxStudyEnvelope;
}

// Keep the whole answer, including markup. Leave room for Convex document metadata.
export function assertStudySize(row: Record<string, unknown>) {
  if (new TextEncoder().encode(JSON.stringify(row)).length > maxStudyEnvelope) {
    throw new Error("STUDY_TOO_LARGE");
  }
}

export function studyTooLarge(error: unknown) {
  return /STUDY_TOO_LARGE|Study too large to encrypt/.test(String(error)) ||
    (error as { data?: unknown } | null)?.data === "STUDY_TOO_LARGE";
}
