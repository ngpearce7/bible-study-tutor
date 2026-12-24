// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { AdminDashboard, type AdminStats } from "../components/AdminDashboard";
import { SeasonalSettings } from "../components/SeasonalSettings";
import { seasonalDefaults } from "./seasons";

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
    await click("Seasonal notifications");
    expect(save).toHaveBeenCalledWith("seasonalNotifications", true);
    expect(host.textContent).toContain("Couldn’t save");
    await click("Seasonal themes");
    expect(save).toHaveBeenLastCalledWith("seasonalThemes", false);
    expect(host.textContent).not.toContain("Couldn’t save");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
