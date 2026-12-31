import editions from "../public/bible-red-letters.json";
import type { RedLetterIndex } from "./redLetterRanges";

export async function loadRedLetterIndex(_signal: AbortSignal): Promise<RedLetterIndex> {
  return editions;
}
