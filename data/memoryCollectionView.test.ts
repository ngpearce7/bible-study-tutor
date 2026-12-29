import { afterEach, expect, test, vi } from "vitest";
import { collectionProgress, collectionReviewLabel, orderCollection } from "./memoryCollectionView";

const rows = [
  { reference: "John 10:1", status: "learning", reviewCount: 2, practiceLevel: 2, createdAt: 100 },
  { reference: "Psalm 23:1", status: "memorized", reviewCount: 2, createdAt: 200 },
  { reference: "John 2:10", status: "learning", reviewCount: 0, createdAt: 400 },
  { reference: "John 2:2", status: "learning", reviewCount: 2, practiceLevel: 1, createdAt: 300 },
  { reference: "Matthew 4:4", status: "learning", reviewCount: 1, _creationTime: 500 }
];

test("biblical order uses book position, singular Psalm and numeric verses", () => {
  expect(orderCollection(rows, "Biblical order").map(v => v.reference)).toEqual([
    "Psalm 23:1", "Matthew 4:4", "John 2:2", "John 2:10", "John 10:1"
  ]);
});

test("alternate orders leave the saved schedule order and practice data untouched", () => {
  const original = structuredClone(rows);
  expect(orderCollection(rows, "Least memorised")).toEqual([rows[2], rows[4], rows[3], rows[0], rows[1]]);
  expect(orderCollection(rows, "Recently added")).toEqual([rows[4], rows[2], rows[3], rows[1], rows[0]]);
  expect(orderCollection(rows, "Review date")).toEqual(original);
});

afterEach(() => vi.useRealTimers());
test("labels count local calendar days, including a single overdue day", () => {
  vi.useFakeTimers().setSystemTime(new Date(2026, 9, 5, 0, 5));
  const label = (day: number) => collectionReviewLabel({ nextReviewAt: +new Date(2026, 9, day, 23, 59) });
  expect(collectionReviewLabel({})).toBe("Due now");
  expect([3, 4, 5, 6, 7].map(label)).toEqual(["2 days overdue", "1 day overdue", "Due today", "Due tomorrow", "Due in 2 days"]);
});

test("progress follows the Memorised badge, independent of review dates and shared membership", () => {
  const verses = [
    { ...rows[1], collections: ["Trust", "Promises"], nextReviewAt: 1 },
    { ...rows[1], collections: ["Trust"], reviewCount: 1 },
    { ...rows[0], collections: ["Promises"], nextReviewAt: Date.now() + 86400000 },
    { ...rows[1], collections: ["Trust"], archivedAt: 1 },
    { ...rows[1], collections: [] }
  ];
  const original = structuredClone(verses);
  expect(collectionProgress(verses, "Trust")).toEqual({ total: 2, memorised: 1, percent: 50, label: "50%" });
  expect(collectionProgress(verses, "Promises").memorised).toBe(1);
  expect(collectionProgress(verses, "all")).toEqual({ total: 4, memorised: 2, percent: 50, label: "50%" });
  expect(verses).toEqual(original);
});

test("empty and partially completed collections never report false completion", () => {
  expect(collectionProgress([], "all")).toEqual({ total: 0, memorised: 0, percent: 0, label: "0%" });
  expect(collectionProgress([rows[0]], "all").label).toBe("0%");
  expect(collectionProgress([rows[1]], "all").label).toBe("100%");
  expect(collectionProgress([...Array(499).fill(rows[1]), rows[0]], "all").label).toBe(">99%");
  expect(collectionProgress([...Array(499).fill(rows[0]), rows[1]], "all").label).toBe("<1%");
});
