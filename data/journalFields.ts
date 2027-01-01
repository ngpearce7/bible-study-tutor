import { studyFields, studyContent, maxStudyEnvelope } from "./journalFormat";
import { open, seal, verifier } from "./journalCrypto";

export type JournalKey = { profile: string; code: string };
type Row = Record<string, any>;
const context = (key: JournalKey, kind: string) => key.profile + ":" + kind;
function study(key: JournalKey, kind: string, row: Row) {
  const content = studyContent(row);
  const result = seal(key.code, context(key, kind), content);
  if (result.length > maxStudyEnvelope) throw Error("Study too large to encrypt");
  return result;
}
function note(key: JournalKey, kind: string, value?: string) {
  return value ? seal(key.code, context(key, kind), value) : "";
}
function readNote(key: JournalKey, kind: string, value?: string) {
  return value ? open(key.code, context(key, kind), value) : value;
}
export function encryptWrite(key: JournalKey | null, name: string, row: Row): Row {
  if (!key) return row;
  const check = () => { if (row.profileId !== key.profile) throw Error("Journal profile changed"); };
  switch (name) {
    case "study:saveSession":
    case "study:saveDraft": {
      check();
      if (name === "study:saveSession" && !row.answers?.some((item: { answer: string }) => item.answer.trim())) {
        throw Error("Complete at least one written response before saving this study.");
      }
      const result = { ...row };
      for (const field of studyFields) delete result[field];
      return { ...result, journalVersion: 1, answers: [], sealedStudy: study(key, name === "study:saveSession" ? "sessions" : "drafts", row) };
    }
    case "study:completeStudyReview":
      check();
      return { ...row, journalVersion: 1, reviewNote: note(key, "review", row.reviewNote) };
    case "journal:savePersonalEntry":
      check();
      return { ...row, journalVersion: 1, note: note(key, "personalEntries", row.note) };
    case "accountability:saveCheckin":
    case "accountability:updateCheckin":
    case "memory:saveVerse":
      check();
      return { ...row, journalVersion: 1, note: note(key, name === "memory:saveVerse" ? "memoryVerses" : "checkins", row.note) };
    case "accountability:saveBibleReaderState":
      check();
      if (!row.state.bookmarks) return { ...row, journalVersion: 1 };
      return { ...row, journalVersion: 1, state: { ...row.state, bookmarks: row.state.bookmarks.map((b: Row) =>
        ({ ...b, note: note(key, "bibleBookmarks", b.note) })) } };
    default: return row;
  }
}

export function decryptRead(key: JournalKey | null, name: string, value: any): any {
  if (!key || !value) return value;
  const decode = (row: Row) => {
    if (name === "accountability:recentCheckins" && row.itemType === "communityPost") return row;
    if (row.profileId !== key.profile || row.privateVersion !== 1) throw Error("Journal update required");
    if (name === "journal:personalEntries") return { ...row, note: readNote(key, "personalEntries", row.note) };
    if (name === "accountability:recentCheckins" || name === "memory:list") {
      return { ...row, note: readNote(key, name === "memory:list" ? "memoryVerses" : "checkins", row.note) };
    }
    const kind = name === "study:recentDrafts" || name === "study:draftForPassage" ? "drafts" : "sessions";
    const content = open(key.code, context(key, kind), row.sealedStudy);
    return { ...row, ...content, reviewNote: readNote(key, "review", row.reviewNote) };
  };
  switch (name) {
    case "study:draftForPassage": return decode(value);
    case "study:recentSessions":
    case "study:dueStudyReviews":
    case "study:recentDrafts":
    case "journal:personalEntries":
    case "memory:list":
    case "accountability:recentCheckins": return value.map(decode);
    case "accountability:bibleReaderState":
      return value.bookmarks ? { ...value, bookmarks: value.bookmarks.map((b: Row) =>
        ({ ...b, note: readNote(key, "bibleBookmarks", b.note) })) } : value;
    default: return value;
  }
}
export function migrationWrite(key: JournalKey, item: any, expected: string) {
  if (verifier(key.code, key.profile) !== expected) throw Error("Journal key mismatch");
  if (!item) return { revision: "" };
  const { kind, row, revision } = item;
  // Do not submit a destructive replacement until this device has verified
  // that it can decrypt the exact bytes it is about to send.
  function checkedNote(type: string, value?: string) {
    const encrypted = note(key, type, value);
    if (value && readNote(key, type, encrypted) !== value) throw Error("Note verification failed");
    return encrypted;
  }
  if (kind === "legacy") return { revision, notes: row.map((b: Row) => checkedNote("bibleBookmarks", b.note)) as string[] };
  if (row.profileId !== key.profile) throw Error("Journal profile changed");
  if (kind === "sessions" || kind === "drafts") {
    const body = study(key, kind, row);
    if (JSON.stringify(open(key.code, context(key, kind), body)) !== JSON.stringify(studyContent(row))) {
      throw Error("Study verification failed");
    }
    return { revision, body, review: checkedNote("review", row.reviewNote) };
  }
  return { revision, body: checkedNote(kind, row.note) };
}

export function restoreWriting(key: JournalKey, expected: string, snapshot: {
  revision: string; legacy: string[]; entries: { kind: string; body: string; review: string }[];
}) {
  if (verifier(key.code, key.profile) !== expected) throw Error("Journal key mismatch");
  const restoreNote = (kind: string, value: string): string => {
    const plain = readNote(key, kind, value);
    if (typeof plain !== "string") throw Error("Invalid note");
    return plain;
  };
  const restored = snapshot.entries.map(({ kind, body, review }) => ({
    body: kind === "sessions" || kind === "drafts"
      ? JSON.stringify(open(key.code, context(key, kind), body)) : restoreNote(kind, body),
    review: restoreNote("review", review)
  }));
  return { verifier: expected, revision: snapshot.revision, restored,
    legacy: snapshot.legacy.map(value => restoreNote("bibleBookmarks", value)) };
}
