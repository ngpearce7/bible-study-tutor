// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import prophet from "../assets/plans/prophet.png";
import shepherd from "../assets/plans/shepherd.png";
import { PlanCover, planArtwork, planGrid } from "../components/PlanGallery";
import { builtInBibleReadingPlans } from "./bibleReadingPlans";
import { DEFAULT_OPEN_BIBLE_PLAN_SECTIONS, restoreBiblePlanSections } from "./biblePlanSections";
import { seasonalPlanIds } from "./seasons";

vi.mock("react-native", () => vi.importActual("react-native-web"));

test("each current reading plan has distinct artwork", () => {
  const catalogue = builtInBibleReadingPlans.filter(plan => !plan.retired);
  const covers = new Map(catalogue.map(plan => [plan.id, planArtwork(plan).image]));
  expect(covers.size).toBe(51);
  expect(new Set(covers.values()).size).toBe(catalogue.length);
  expect(covers.get("life-of-david")).toBe(shepherd);
  expect(covers.get("major-prophets-overview")).toBe(prophet);
});

test("cards fit the available space including gaps", () => {
  expect(planGrid(1052, false)).toEqual({ width: 342, compact: false });
  expect(planGrid(700, false).width).toBe(344);
  expect(planGrid(330, false)).toEqual({ width: "100%", compact: true });
  expect(planGrid(1052, true).width).toBe(254);
  expect(planGrid(330, true).width).toBe(159);
  expect(planGrid(240, true).width).toBe("100%");
});

test("seasonal plans open by default and respect saved section choices", () => {
  expect(DEFAULT_OPEN_BIBLE_PLAN_SECTIONS.seasonal).toBe(true);
  expect(restoreBiblePlanSections(["start"]).seasonal).toBe(false);
});

test("season tiles open details before offering the follow action", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const onDetails = vi.fn();
  const render = (expanded: boolean) => act(async () => root.render(el(PlanCover, {
    group: "seasonal", grid: planGrid(330, true), expanded, dark: false, onDetails,
    plan: { source: "built-in", id: seasonalPlanIds.christmas, title: "Christmas · Witnesses to His coming",
      description: "Read the Christmas accounts.", days: [] },
    time: "About 5 minutes", children: el("button", {}, "Follow")
  })));
  try {
    await render(false);
    expect(host.textContent).not.toContain("Follow");
    await act(async () => host.querySelector<HTMLElement>('[role="button"]')!.click());
    expect(onDetails).toHaveBeenCalledOnce();
    await render(true);
    expect(host.textContent).toContain("Read the Christmas accounts.");
    expect(host.textContent).toContain("Follow");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
