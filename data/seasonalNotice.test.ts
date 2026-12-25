// @vitest-environment jsdom
import { act, createElement as el, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, test, vi } from "vitest";
import { SeasonalNotice } from "../components/SeasonalNotice";
import { seasonalPlanIds } from "./seasons";

vi.mock("react-native", () => vi.importActual("react-native-web"));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("a single visible notice survives its own profile update and opens only on request", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.setSystemTime(new Date(2026, 11, 20, 12));
  const host = document.createElement("div");
  const root = createRoot(host);
  const onPlan = vi.fn();
  const claim = vi.fn().mockResolvedValue(true);
  const render = (seen = {}, canPresent = true) => act(async () => root.render(el(StrictMode, null,
    el(SeasonalNotice, { canPresent, seen, claim: (start, offset) => claim(start, offset), dark: false, onPlan }))));
  try {
    await render({}, false);
    expect(claim).not.toHaveBeenCalled();
    await render();
    await render({ seasonalNoticeSeen_advent: "2026-11-29" });
    expect(claim).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain("Advent");
    expect(onPlan).not.toHaveBeenCalled();
    await act(async () => host.querySelector<HTMLElement>('[aria-label="View 7-day Advent reading plan"]')!.click());
    expect(onPlan).toHaveBeenCalledWith(seasonalPlanIds.advent);
    await render();
    expect(host.textContent).toBe("");
  } finally {
    await act(async () => root.unmount());
  }
});

test("skip hidden, off-season, previously seen and losing sessions, then allow dismissal", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  vi.setSystemTime(new Date(2026, 3, 2, 12));
  const host = document.createElement("div");
  const root = createRoot(host);
  const onPlan = vi.fn();
  const claim = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
  async function change(value: boolean) {
    hidden.mockReturnValue(value);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
  }
  try {
    await act(async () => root.render(el(SeasonalNotice, {
      canPresent: true, seen: { seasonalNoticeSeen_easter: "2026-04-05" }, claim, dark: true, onPlan
    })));
    expect(claim).not.toHaveBeenCalled();
    await change(false);
    expect(claim).toHaveBeenCalledTimes(1);
    expect(host.textContent).toBe("");
    for (const month of [3, 6, 11]) {
      await change(true);
      vi.setSystemTime(new Date(2026, month, 26, 12));
      await change(false);
    }
    expect(claim).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain("Christmas");
    await act(async () => host.querySelector<HTMLElement>('[aria-label="Dismiss Christmas notice"]')!.click());
    expect(host.textContent).toBe("");
    expect(onPlan).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
  }
});
