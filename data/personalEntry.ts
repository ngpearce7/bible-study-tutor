export type PersonalWriting = {
  title: string;
  reference: string;
  body: string;
};
export const personalLimits = { title: 120, reference: 80, body: 6000 };
export const personalEnvelopeLimit = 40000;

// One payload keeps titles and references inside the same encryption boundary as the writing.
export function parsePersonalWriting(note: string): PersonalWriting {
  const parsed = JSON.parse(note);
  for (const field of ["title", "reference", "body"] as const) {
    if (
      typeof parsed?.[field] !== "string" ||
      parsed[field].length > personalLimits[field]
    ) {
      throw Error("Invalid personal entry");
    }
  }
  if (!parsed.body.trim()) throw Error("Write an entry before saving.");
  return {
    title: parsed.title,
    reference: parsed.reference,
    body: parsed.body,
  };
}

export function personalCard<T extends { note: string }>(row: T) {
  const { title, reference, body } = parsePersonalWriting(row.note);
  return {
    ...row,
    itemType: "personal" as const,
    title,
    passage: reference,
    note: body,
  };
}
