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
