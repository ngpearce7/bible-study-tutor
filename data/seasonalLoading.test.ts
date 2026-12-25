import { afterEach, expect, test, vi } from "vitest";
import { loadSeasonalMemory } from "./seasonalMemoryLoader";
import { forgetChapter } from "./biblePassage";

vi.mock("@/data/reliabilityMetrics", () => ({ trackReliabilityMetric: () => undefined }));

afterEach(() => {
  for (const edition of ["bsb", "web", "kjv"] as const) {
    for (const chapter of ["Mark 12", "Mark 14", "Mark 15", "Luke 1"]) forgetChapter(chapter, edition);
  }
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mark(chapter: number, omitted: number[], edition = "bsb") {
  const numbers = Array.from({ length: 42 }, (_, i) => i + 1).filter(n => chapter !== 15 || !omitted.includes(n));
  return Response.json(edition === "bsb" ? {
    book: { commonName: "Mark" },
    chapter: { number: chapter, content: numbers.map(number => ({ type: "verse", number, content: ["Verse" + number] })) }
  } : {
    translation_id: edition,
    verses: numbers.map(verse => ({ book_name: "Mark", chapter, verse, text: "Verse" + verse }))
  });
}

test("BSB keeps Mark 15:27 and 29 adjacent without manufacturing verse 28", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(mark(12, [])).mockResolvedValueOnce(mark(14, []))
    .mockResolvedValueOnce(mark(15, [28]));
  vi.stubGlobal("fetch", fetch);
  const signal = new AbortController().signal;
  const result = await loadSeasonalMemory("holyWeek", "bsb", signal);
  expect(result).toHaveLength(4);
  expect(result[3]).toMatchObject({ reference: "Mark 15:39", text: "Verse39" });
  expect(result[3].surrounding).toContain("27 Verse27 29 Verse29");
  expect(await loadSeasonalMemory("holyWeek", "bsb", signal)).toEqual(result);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test.each(["kjv", "web", "bsb"] as const)("reject gaps in %s and refresh only the invalid chapter", async edition => {
  const fetch = vi.fn().mockResolvedValueOnce(mark(12, [], edition)).mockResolvedValueOnce(mark(14, [], edition))
    .mockResolvedValueOnce(mark(15, edition === "bsb" ? [28, 30] : [28], edition))
    .mockResolvedValueOnce(mark(15, [39], edition)).mockResolvedValueOnce(mark(15, [], edition));
  vi.stubGlobal("fetch", fetch);
  const load = () => loadSeasonalMemory("holyWeek", edition, new AbortController().signal);
  await expect(load()).rejects.toThrow("Incomplete");
  await expect(load()).rejects.toThrow("Incomplete");
  expect((await load())[3].surrounding).toContain("28 Verse28");
  expect(fetch).toHaveBeenCalledTimes(5);
});

test("transient errors get one delayed retry, permanent errors get none", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"))
    .mockResolvedValueOnce(new Response("", { status: 503 }))
    .mockResolvedValueOnce(new Response("", { status: 404 }));
  vi.stubGlobal("fetch", fetch);
  const load = () => loadSeasonalMemory("advent", "kjv", new AbortController().signal);
  const result = expect(load()).rejects.toMatchObject({ status: 503 });
  await vi.advanceTimersByTimeAsync(1000);
  await result;
  expect(fetch).toHaveBeenCalledTimes(2);
  await expect(load()).rejects.toMatchObject({ status: 404 });
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("switching collections cancels the pending retry", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockResolvedValueOnce(new Response("", { status: 503 }));
  vi.stubGlobal("fetch", fetch);
  const controller = new AbortController();
  const result = expect(loadSeasonalMemory("advent", "web", controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  await vi.advanceTimersByTimeAsync(100);
  controller.abort();
  await result;
  await vi.advanceTimersByTimeAsync(1000);
  expect(fetch).toHaveBeenCalledTimes(1);
});
