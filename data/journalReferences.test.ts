import { test, expect } from "vitest";
import {
  journalReferences,
  connectedHistory,
  overlaps,
} from "./journalReferences";
const ref = (note: string) => journalReferences({ note })[0];

test("Journal extracts only canonical references and deduplicates mentions across fields", () => {
  const refs = journalReferences({
    title: "Private John 3:16",
    note: "My thoughts on John 3:16 and Psalm 23.",
    answers: [{ answer: '<b title="Luke 2">Romans</b>&nbsp;8:1–4' }],
    reviewNote: "John 3:16",
    passageMarkups: [{ reference: "Acts 2:1" }],
  });
  expect(refs.map((r) => r.reference)).toEqual([
    "John 3:16",
    "Psalm 23",
    "Romans 8:1-4",
    "Acts 2:1",
  ]);
  expect(JSON.stringify(refs)).not.toContain("Private");
  expect(
    journalReferences({ title: "John", note: "3:16 or John 99:1" }),
  ).toEqual([]);
});
test("whole chapters and overlapping verse ranges match without crossing books or chapters", () => {
  const target = ref("John 3:15-17");
  for (const text of ["John 3", "John 3:16", "John 3:17-20"])
    expect(overlaps(target, ref(text))).toBe(true);
  for (const text of ["John 3:18", "John 4", "1 John 3:16"])
    expect(overlaps(target, ref(text))).toBe(false);
});
test("history keeps entries distinct, ordered and within supplied pages", () => {
  const pages = {
    sessions: [
      {
        _id: "s",
        completedAt: 3,
        passage: "John 3",
        reviewStatus: "scheduled",
        passageMarkups: [
          { reference: "John 3:16" },
          { reference: "John 3:22" },
        ],
      },
    ],
    drafts: [{ _id: "d", updatedAt: 2, answers: [{ answer: "John 3:16" }] }],
    personalEntries: [
      { _id: "p", createdAt: 4, note: "John 3:16 and John 3:16" },
    ],
    checkins: [{ _id: "c", note: "John 3:20" }],
  };
  const rows = connectedHistory(ref("John 3:16"), pages);
  expect(rows.map((r) => r.row._id)).toEqual(["p", "s", "d"]);
  expect(rows[1].marks).toHaveLength(1);
  expect(connectedHistory(ref("Luke 3"), pages)).toEqual([]);
});
