// Native readers can open the introductions without a network connection.
import type { BookIntroduction } from "./bookIntroductions";

export async function loadBookIntroduction(book: string, _signal: AbortSignal): Promise<BookIntroduction> {
  return require("../public/bible-introductions.json")[book];
}
