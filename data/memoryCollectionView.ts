import { bibleBooks } from "./bibleBooks";
import { isMemoryVerseDue, isMemoryVerseMemorized, memoryVersesForCollectionFilters, parseMemoryReference } from "./memory";

export function collectionProgress(verses: (Pick<Verse, "status" | "reviewCount"> & { collections?: string[]; archivedAt?: number })[], collection: string) {
  const active = memoryVersesForCollectionFilters(verses, collection, "all");
  const total = active.length;
  const memorised = active.filter(isMemoryVerseMemorized).length;
  const percent = total ? (100 * memorised) / total : 0;
  // Reserve 0% and 100% for the actual endpoints, even in large collections.
  const rounded = Math.round(percent);
  const label = rounded === 100 && memorised < total ? ">99%" :
    rounded === 0 && memorised > 0 ? "<1%" : rounded + "%";
  return { total, memorised, percent, label };
}

export const collectionOrders = ["Review date", "Biblical order", "Recently added", "Least memorised"] as const;
export type CollectionOrder = typeof collectionOrders[number];

type Verse = {
  reference: string;
  status: string;
  reviewCount?: number;
  practiceLevel?: number;
  createdAt?: number;
  _creationTime?: number;
  nextReviewAt?: number;
};

const bookOrder = new Map<string, number>(bibleBooks.map((book, index) => [book, index]));
function bookIndex(book: string) {
  return bookOrder.get(book === "Psalm" ? "Psalms" : book) ?? bibleBooks.length;
}

export function orderCollection<T extends Verse>(verses: T[], order: CollectionOrder) {
  // The parent has already applied the two saved review-date directions.
  if (order === "Review date") return verses;
  return [...verses].sort((a, b) => {
    if (order === "Recently added") return (b.createdAt ?? b._creationTime ?? 0) - (a.createdAt ?? a._creationTime ?? 0);
    if (order === "Least memorised") {
      return Number(isMemoryVerseMemorized(a)) - Number(isMemoryVerseMemorized(b)) ||
        (a.reviewCount ?? 0) - (b.reviewCount ?? 0) || (a.practiceLevel ?? 1) - (b.practiceLevel ?? 1);
    }
    const x = parseMemoryReference(a.reference);
    const y = parseMemoryReference(b.reference);
    return bookIndex(x.book) - bookIndex(y.book) || x.chapter - y.chapter || x.verse - y.verse || x.endVerse - y.endVerse;
  });
}

function dayNumber(time: number) {
  const date = new Date(time);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function collectionReviewLabel(verse: Pick<Verse, "nextReviewAt">) {
  if (!verse.nextReviewAt) return "Due now";
  const days = dayNumber(verse.nextReviewAt) - dayNumber(Date.now());
  if (days < 0) return days === -1 ? "1 day overdue" : -days + " days overdue";
  if (isMemoryVerseDue(verse)) return "Due today";
  return days === 1 ? "Due tomorrow" : "Due in " + days + " days";
}
