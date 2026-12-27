// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, test, vi } from "vitest";
import FeatureTips, { type Feature } from "../components/FeatureTips";
import storage from "./deviceStorage";
import { findHelpGuides } from "./helpGuides";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("./deviceStorage", () => ({ default: {
  getItem: async (key: string) => saved.get(key) ?? null,
  setItem: async (key: string, value: string) => { saved.set(key, value); }
} }));
vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  saved.clear();
});

function mount() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const render = (scope: string, feature?: Feature, phone = false) => act(async () => {
    root.render(el(FeatureTips, { scope, feature, phone, key: scope + feature, dark: feature === "insert" }));
  });
  const click = async (label: string) => {
    const node = Array.from(host.querySelectorAll<HTMLElement>('[role="button"],[role="switch"]'))
      .find(item => item.textContent === label || item.getAttribute("aria-label") === label);
    expect(node, label).toBeDefined();
    await act(async () => node!.click());
  };
  return { host, render, click, close: () => act(async () => root.unmount()) };
}

test("only viewed or dismissed tips stop appearing", async () => {
  vi.useFakeTimers();
  let report!: (ratio: number) => void;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { intersectionRatio: number }[]) => void) {
      report = ratio => callback([{ intersectionRatio: ratio }]);
    }
    observe() {}
    disconnect() {}
  });
  const { host, render, click, close } = mount();
  try {
    saved.set("bst.tips.v1.guest.study", "yes");
    await render("guest", "insert");
    expect(host.textContent).toContain("Psalm 1:1");
    await click("Got it");
    expect(host.textContent).toBe("");
    await render("guest", "range");
    expect(host.textContent).toContain("Select the last verse");
    report(0.1);
    await vi.advanceTimersByTimeAsync(600);
    await render("guest");
    await render("guest", "range");
    expect(host.textContent).toContain("Select the last verse");
    report(1);
    report(0);
    await vi.advanceTimersByTimeAsync(600);
    expect(saved.has("bst.tips.v1.guest.range")).toBe(false);
    report(1);
    await vi.advanceTimersByTimeAsync(600);
    await render("guest", "insert");
    expect(host.textContent).toBe("");
    await render("guest", "range");
    expect(host.textContent).toBe("");
    await render("user", "insert");
    expect(host.textContent).toContain("Psalm 1:1");
  } finally { await close(); }
});

test("opt-out persists across visits, enabling preserves history and reset replays tips", async () => {
  const first = mount();
  try {
    await first.render("user", "collection");
    await first.click("Turn off tips");
    expect(first.host.textContent).toBe("");
  } finally { await first.close(); }
  const { host, render, click, close } = mount();
  try {
    await render("user", "catchUp");
    expect(host.textContent).toBe("");
    await render("guest", "catchUp");
    expect(host.textContent).toContain("Catch me up");
    await render("user");
    expect(host.querySelector('[role="switch"]')?.getAttribute("aria-checked")).toBe("false");
    await click("First-time tips");
    await render("user", "collection");
    expect(host.textContent).toBe("");
    await render("user", "catchUp");
    expect(host.textContent).toContain("Catch me up");
    await render("user");
    await click("Reset tips");
    await render("user", "collection");
    expect(host.textContent).toContain("Collections");
    await render("user");
    await click("First-time tips");
    await render("user", "insert");
    expect(host.textContent).toBe("");
  } finally { await close(); }
});

test("blocked device storage still honours opt-out for the session", async () => {
  vi.spyOn(storage, "getItem").mockRejectedValue(Error("blocked"));
  vi.spyOn(storage, "setItem").mockRejectedValue(Error("blocked"));
  const { host, render, click, close } = mount();
  try {
    await render("restricted", "review");
    await click("Turn off tips");
    await render("restricted", "passkey");
    expect(host.textContent).toBe("");
    await render("restricted");
    expect(host.querySelector('[role="switch"]')?.getAttribute("aria-checked")).toBe("false");
  } finally { await close(); }
});

test("Help explains how to disable and reset tips", () => {
  expect(findHelpGuides("All", "turn off tips")[0]?.id).toBe("feature-tips");
});

test("all seven contextual tips are optional and the settings switch supports the keyboard", async () => {
  const { host, render, close } = mount();
  try {
    for (const feature of ["range", "insert", "highlight", "review", "collection", "catchUp", "passkey"] as const) {
      await render("guest", feature);
      expect(host.textContent, feature).toContain("Turn off tips");
      expect(host.textContent, feature).toContain("Got it");
      expect(host.querySelector('[role="dialog"]')).toBeNull();
    }
    await render("guest");
    const toggle = host.querySelector<HTMLElement>('[role="switch"]')!;
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    await act(async () => { toggle.dispatchEvent(space); });
    expect(space.defaultPrevented).toBe(true);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  } finally { await close(); }
});

test("10G opt-outs survive and highlight guidance matches the controls on each device", async () => {
  const { host, render, close } = mount();
  try {
    saved.set("bst.tips.v1.old", "off");
    await render("old", "range");
    expect(host.textContent).toBe("");
    expect(saved.has("bst.tips.v1.old.range")).toBe(false);
    await render("phone", "highlight", true);
    expect(host.textContent).toContain("colour swatch");
    await render("desktop", "highlight");
    expect(host.textContent).toContain("hold H");
  } finally { await close(); }
});

test("a new action replaces an earlier tip, and turning tips off updates an open preference", async () => {
  const prefs = mount(), earlier = mount(), latest = mount();
  try {
    await prefs.render("user");
    await earlier.render("user", "insert");
    await latest.render("user", "highlight");
    expect(earlier.host.textContent).toBe("");
    await latest.click("Turn off tips");
    expect(prefs.host.querySelector('[role="switch"]')?.getAttribute("aria-checked")).toBe("false");
    expect(latest.host.textContent).toBe("");
  } finally { await prefs.close(); await earlier.close(); await latest.close(); }
});

test("multiple overdue plans keep one catch-up tip in the first slot", async () => {
  const first = mount(), second = mount();
  try {
    await first.render("plans", "catchUp");
    await second.render("plans", "catchUp");
    expect(first.host.textContent).toContain("Catch me up");
    expect(second.host.textContent).toBe("");
    await first.click("Got it");
    expect(saved.get("bst.tips.v1.plans.catchUp")).toBe("yes");
  } finally { await first.close(); await second.close(); }
});
