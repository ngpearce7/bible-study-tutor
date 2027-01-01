import { communityReferences } from "./communityScripture";

export function localJournalDay(timestamp: number) {
  const d = new Date(timestamp);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export type CalendarItem = {
  dateKey: string;
  timestamp: number;
  status: string;
};
export function journalMonth(
  start: number,
  items: CalendarItem[],
  now = Date.now(),
) {
  const today = localJournalDay(now);
  const first = new Date(start);
  const year = first.getFullYear(),
    month = first.getMonth();
  const offset = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const dates = new Map<string, Map<string, number>>();
  const months = new Set<number>();
  for (const value of [now, start]) {
    const date = new Date(value);
    months.add(+new Date(date.getFullYear(), date.getMonth(), 1));
  }
  for (const item of items) {
    const d = new Date(item.timestamp);
    months.add(+new Date(d.getFullYear(), d.getMonth(), 1));
    const counts = dates.get(item.dateKey) ?? new Map<string, number>();
    const kind = item.status || "Entry";
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    dates.set(item.dateKey, counts);
  }
  const types = new Set<string>();
  let total = 0;
  const weeks = Array.from(
    { length: Math.ceil((days + offset) / 7) },
    (_, week) =>
      Array.from({ length: 7 }, (_, day) => {
        const date = new Date(year, month, week * 7 + day + 1 - offset);
        const dateKey = localJournalDay(+date);
        const counts = dates.get(dateKey);
        const kinds = Array.from(counts?.keys() ?? []);
        const count = Array.from(counts?.values() ?? []).reduce(
          (n, x) => n + x,
          0,
        );
        const inMonth = date.getMonth() === month;
        if (inMonth) {
          total += count;
          kinds.forEach((k) => types.add(k));
        }
        return {
          dateKey,
          day: date.getDate(),
          inMonth,
          count,
          kinds,
          today: today === dateKey,
          monthStart: +new Date(date.getFullYear(), date.getMonth(), 1),
        };
      }),
  );
  return {
    weeks,
    total,
    types: [...types],
    months: [...months].sort((a, b) => b - a),
  };
}

export type BookSection = {
  title: string;
  books: {
    book: string;
    chapters: { chapter: number; entryCount: number; verseCount: number }[];
  }[];
};
export function findJournalBooks(sections: BookSection[], input: string) {
  const term = input.trim().toLowerCase().replace(/\s+/g, " ");
  if (!term) return sections;
  const ref = communityReferences(term).find((m) => m.label === term)?.passage;
  return sections
    .map((s) => ({
      ...s,
      books: s.books.flatMap((b) => {
        if (!ref) return b.book.toLowerCase().includes(term) ? [b] : [];
        if (ref.book !== b.book) return [];
        const chapters = b.chapters.filter((ch) => ch.chapter === ref.chapter);
        return chapters.length ? [{ ...b, chapters }] : [];
      }),
    }))
    .filter((s) => s.books.length);
}
