// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { AdminDashboard, type AdminStats } from "../components/AdminDashboard";
import { SeasonalSettings } from "../components/SeasonalSettings";
import { seasonalDefaults, seasonalPlanIds } from "./seasons";

vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
vi.mock("../components/AdminInbox", () => ({ AdminInbox: () => null }));
vi.mock("../components/AdminUsers", () => ({ AdminUsers: () => null }));
vi.mock("../components/AdminSystem", () => ({ AdminSystem: () => null }));
vi.mock("../components/AdminInsights", () => ({ AdminInsights: () => null }));

test("only admins can simulate a season and leaving System clears the preview", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const today = "2026-12-20";
  const render = (adminStats: AdminStats | null) => act(async () => root.render(el(AdminDashboard, {
    adminStats, today, seasonPrefs: seasonalDefaults, loading: false, selectedProfileId: null,
    onSelectProfile: vi.fn(), onOpenAccount: vi.fn(), readScroll: () => 0, restoreScroll: vi.fn(),
    now: Date.now(), compactLayout: true, phoneLayout: true, darkMode: true, MetricComponent: () => null
  })));
  const click = async (label: string) => {
    const button = Array.from(host.querySelectorAll<HTMLElement>('[role="button"],[role="tab"],[role="switch"]'))
      .find(item => item.textContent === label || item.getAttribute("aria-label") === label);
    expect(button, label).toBeDefined();
    await act(async () => button!.click());
  };
  try {
    await render(null);
    expect(host.textContent).not.toContain("System");
    await render({} as AdminStats);
    await click("System");
    expect(host.textContent).toContain("Theme · Advent");
    expect(host.querySelector('[aria-label="View 7-day Advent plan"]')?.getAttribute("aria-disabled")).toBe("true");
    expect(host.querySelector('[aria-label="Open the Advent Bible study guide"]')?.hasAttribute("href")).toBe(false);
    await click("Holy Week");
    expect(host.textContent).toContain("Theme · Holy Week");
    await click("Outside a season");
    expect(host.textContent).toContain("Theme · Standard");
    await click("Today");
    expect(host.textContent).toContain("Theme · Advent");
    await click("Easter");
    await click("Inbox");
    await click("System");
    expect(host.textContent).toContain("Theme · Advent");
    await render(null);
    expect(host.textContent).not.toContain("Seasonal preview");

    const save = vi.fn().mockRejectedValueOnce(Error("offline"));
    await act(async () => root.render(el(SeasonalSettings, { today, preferences: seasonalDefaults, dark: false, save })));
    await click("Seasonal preferences");
    expect(Array.from(host.querySelectorAll('[role="switch"]'), item => item.getAttribute("aria-checked")))
      .toEqual(["true", "true", "true", "true", "false"]);
    await click("Seasonal notifications");
    expect(save).toHaveBeenCalledWith("seasonalNotifications", true);
    expect(host.textContent).toContain("Couldn’t save");
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    await act(async () => { host.querySelector('[aria-label="Seasonal themes"]')!.dispatchEvent(space); });
    expect(space.defaultPrevented).toBe(true);
    expect(save).toHaveBeenLastCalledWith("seasonalThemes", false);
    expect(host.textContent).not.toContain("Couldn’t save");
    await act(async () => root.render(el(SeasonalSettings, { today, preferences: { ...seasonalDefaults, seasonalMemoryPanel: false }, dark: true, save })));
    await click("Seasonal memory collections");
    expect(save).toHaveBeenLastCalledWith("seasonalMemoryPanel", true);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

test("Home applies reading and theme choices independently, including in dark mode", async () => {
  const { homeSeason, SeasonalFeature } = await import("../components/SeasonalHome");
  const { buildReaderLoadRequest } = await import("./biblePlanReader");
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const onRead = vi.fn();
  const onPlan = vi.fn();
  const onMemory = vi.fn();
  const render = async (day: string, settings = seasonalDefaults, dark = false) => {
    const current = homeSeason(day, settings, dark);
    await act(async () => root.render(el(SeasonalFeature, { current, onRead, onPlan, onMemory })));
    return current;
  };
  try {
    for (const [date, reference, planId] of [
      ["2026-12-01", "Luke 1:26-38", seasonalPlanIds.advent], ["2026-12-25", "Luke 2:1-20", seasonalPlanIds.christmas],
      ["2026-04-03", "Mark 15:21-41", seasonalPlanIds.holyWeek], ["2026-04-05", "John 20:1-18", seasonalPlanIds.easter]
    ]) {
      const light = await render(date);
      const dark = await render(date, seasonalDefaults, true);
      const slug = light!.label.toLowerCase().replace(" ", "-");
      const guide = host.querySelector(`[aria-label="Open the ${light!.label} Bible study guide"]`);
      expect(guide?.getAttribute("href")).toBe(`/${slug}-bible-study`);
      expect(guide?.getAttribute("target")).toBe("_blank");
      expect(light?.palette?.paper).not.toEqual(dark?.palette?.paper);
      const button = host.querySelector<HTMLElement>('[role="button"]')!;
      expect(button.textContent).toContain(reference.replace("-", "–"));
      await act(async () => button.click());
      expect(onRead).toHaveBeenLastCalledWith(reference);
      const planButton = host.querySelector<HTMLElement>('[aria-label^="View 7-day"]')!;
      await act(async () => planButton.click());
      expect(onPlan).toHaveBeenLastCalledWith(planId);
      const chapter = reference.split(":")[0];
      expect(buildReaderLoadRequest(false, null, chapter, reference)).toEqual({ mode: "related", reference });
      expect(buildReaderLoadRequest(false, null, chapter, reference, true)).toEqual({ mode: "chapter", reference: chapter });
    }
    const standard = await render("2026-12-25", { ...seasonalDefaults, seasonalThemes: false });
    expect(standard?.palette).toBeNull();
    expect(host.textContent).toContain("Read Luke");
    const themed = await render("2026-12-25", { ...seasonalDefaults, seasonalReadingSuggestions: false });
    expect(themed?.palette).toBeTruthy();
    expect(host.textContent).not.toContain("Read Luke");
    const memory = host.querySelector<HTMLElement>('[aria-label="View Christmas memory verses"]')!;
    await act(async () => memory.click());
    expect(onMemory).toHaveBeenCalledWith("christmas");
    await render("2026-12-25", { ...seasonalDefaults, seasonalMemorySuggestions: false });
    expect(host.textContent).toContain("Read Luke");
    expect(host.textContent).not.toContain("Memory verses");
    await render("2026-12-25", { ...seasonalDefaults, seasonalReadingSuggestions: false, seasonalMemorySuggestions: false });
    expect(host.textContent).toBe("");
    expect(await render("2026-07-01")).toBeNull();
    expect(host.textContent).toBe("");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
