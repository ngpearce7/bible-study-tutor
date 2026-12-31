import { fetchWithTimeout } from "./network";
import type { RedLetterIndex } from "./redLetterRanges";

let cached: RedLetterIndex | undefined;

export async function loadRedLetterIndex(signal: AbortSignal): Promise<RedLetterIndex> {
  if (cached) return cached;
  // A single static file for every edition. No passage or profile in the URL.
  const response = await fetchWithTimeout("/bible-red-letters.json", { signal });
  if (!response.ok) throw new Error("Red lettering unavailable");
  const data: RedLetterIndex = await response.json();
  for (const id of ["bsb", "web", "kjv"]) {
    if (!Array.isArray(data[id]?.JHN1)) throw new Error("Incomplete speech markings");
  }
  cached = data;
  return data;
}
