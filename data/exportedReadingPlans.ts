import type { BibleReadingPlan, BibleReadingPlanDay } from "./bibleReadingPlanTypes";
export { getBibleReadingPlanDetails } from "./bibleReadingPlanDetails";

type Reading = Pick<BibleReadingPlanDay, "day" | "title" | "reference" | "readerBook" | "readerChapter" | "studyReference">;
type Library = {
  library: (Omit<BibleReadingPlan, "days"> & { days: [number, string, string, string, number, string, number][] })[];
  guidance: Omit<BibleReadingPlanDay, keyof Reading>[];
};

export function unpackPlans({ library, guidance }: Library): BibleReadingPlan[] {
  return library.map(({ days, ...metadata }) => ({
    ...metadata,
    days: days.map(([day, title, reference, readerBook, readerChapter, studyReference, guidanceId]) => ({
      day, title, reference, readerBook, readerChapter, studyReference, ...guidance[guidanceId]
    }))
  }));
}

export async function loadPlans() {
  const url: string = require("../web-export-assets/readingPlanAsset.json");
  const response = await fetch(url);
  if (!response.ok) throw Error("Reading-plan library could not be loaded");
  return unpackPlans(await response.json());
}
