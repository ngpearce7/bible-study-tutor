// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { CompletedPlanCard, PlanOverview } from "../components/PlanDetails";
import { getBibleReadingPlanDetails } from "./bibleReadingPlanDetails";
import type { BibleReadingPlan } from "./bibleReadingPlanTypes";

vi.mock("react-native", () => vi.importActual("react-native-web"));

const plan: BibleReadingPlan = {
  id: "custom-1", title: "A Psalm of Trust", description: "Read Psalm 23.", source: "custom",
  days: [{ day: 1, title: "Psalm 23", reference: "Psalm 23", readerBook: "Psalms", readerChapter: 23, studyReference: "Psalm 23" }]
};

test("overview keeps the care note and lists a short plan's sample passage once", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    const details = getBibleReadingPlanDetails({ ...plan, careNote: "Take a break if needed." });
    await act(async () => root.render(el(PlanOverview, { details, description: plan.description, dark: true })));
    expect(host.textContent).toContain(details.careNote);
    expect(host.textContent).toContain(details.estimatedTime);
    expect(host.textContent?.split("Sample readings").at(-1)).toBe("Day 1Psalm 23");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

test("completed cards show history and keep review independent of restart", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const onReview = vi.fn();
  const onRestart = vi.fn();
  try {
    await act(async () => root.render(el(CompletedPlanCard, {
      plan, dark: false, compact: true, lastCompleted: "26 Dec 2026", countLabel: "Completed twice", onReview, onRestart
    })));
    expect(host.textContent).toContain("Completed twice");
    expect(host.textContent).toContain("1 reading complete");
    expect(host.textContent).toContain("26 Dec 2026");
    await act(async () => host.querySelector<HTMLElement>('[aria-label="Review A Psalm of Trust from the first reading"]')!.click());
    expect(onReview).toHaveBeenCalledOnce();
    expect(onRestart).not.toHaveBeenCalled();
    await act(async () => host.querySelector<HTMLElement>('[aria-label="Restart A Psalm of Trust"]')!.click());
    expect(onRestart).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

test("compact details keep the care note visible while the reading schedule is collapsed", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    const details = getBibleReadingPlanDetails({ ...plan, careNote: "Take a break if needed." });
    await act(async () => root.render(el(PlanOverview, { details, description: plan.description, dark: false, compact: true })));
    expect(host.textContent).toContain(details.careNote);
    expect(host.textContent).not.toContain(details.rhythm);
    await act(async () => host.querySelector<HTMLElement>('[aria-expanded="false"]')!.click());
    expect(host.textContent).toContain(details.rhythm);
    expect(host.textContent).toContain(details.estimatedTime);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
