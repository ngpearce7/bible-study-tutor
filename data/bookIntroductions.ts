import { fetchWithTimeout } from "./network";

export type BookIntroduction = {
  genre: string;
  setting: string;
  outline: string[];
  reference: string;
  question: string;
};

let books: Record<string, BookIntroduction> | undefined;

export async function loadBookIntroduction(book: string, signal: AbortSignal) {
  if (!books) {
    const response = await fetchWithTimeout("/bible-introductions.json", { signal });
    if (!response.ok) throw new Error("Book introductions unavailable");
    const data = await response.json();
    if (!data?.[book]?.outline?.length) throw new Error("Missing introduction");
    books = data;
  }
  return books![book];
}
