import { afterEach, expect, test, vi } from "vitest";
import { collectionReviewLabel, orderCollection } from "./memoryCollectionView";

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
