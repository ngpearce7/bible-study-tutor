import type { StoredBibleBookmark } from "./feedbackPreferences";

// A chapter, a range and a single verse can overlap without being the same bookmark.
export function savedBookmark(items: StoredBibleBookmark[], reference: string) {
  return items.find(item => item.reference === reference && item.bookmarked !== false);
}

export function withoutBookmark(items: StoredBibleBookmark[], id: string, editingId: string) {
  return items.flatMap(item => {
    if (item.id !== id) return [item];
    return item.note?.trim() || id === editingId ? [{ ...item, bookmarked: false }] : [];
  });
}

// Cancelled, empty note editors should not use one of the stored reader slots.
export function readerEntries(items: StoredBibleBookmark[], editingId: string) {
  return items.filter(item => item.bookmarked !== false || item.note?.trim() || item.id === editingId);
}

export function canAddReaderEntry(items: StoredBibleBookmark[], reference: string) {
  return items.length < 30 || items.some(item => item.reference === reference);
}
