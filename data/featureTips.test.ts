// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, test, vi } from "vitest";
import FeatureTips from "../components/FeatureTips";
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  saved.clear();
});

function mount() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const render = (scope: string, tab?: string, ready = true) => act(async () => {
    root.render(el(FeatureTips, { scope, tab, ready, key: scope + tab, dark: tab === "study" }));
  });
  const click = async (label: string) => {
    const node = Array.from(host.querySelectorAll<HTMLElement>('[role="button"],[role="switch"]'))
      .find(item => item.textContent === label || item.getAttribute("aria-label") === label);
    expect(node, label).toBeDefined();
    await act(async () => node!.click());
  };
  return { host, render, click, close: () => act(async () => root.unmount()) };
}

test("only eligible visits count and leaving a tip or dismissing it both prevent repeats", async () => {
  const { host, render, click, close } = mount();
  try {
    await render("guest", "study", false);
    expect(host.textContent).toBe("");
    expect(saved.size).toBe(0);
    await render("guest", "study");
    expect(host.textContent).toContain("Psalm 1:1");
    await click("Got it");
    expect(host.textContent).toBe("");
    await render("guest", "bible");
    expect(host.textContent).toContain("Select a passage");
    await render("guest", "study");
    expect(host.textContent).toBe("");
    await render("guest", "bible");
    expect(host.textContent).toBe("");
    await render("user", "study");
    expect(host.textContent).toContain("Psalm 1:1");
  } finally { await close(); }
});

test("opt-out persists across visits, enabling preserves history and reset replays tips", async () => {
  const first = mount();
  try {
    await first.render("user", "memory");
    await first.click("Turn off tips");
    expect(first.host.textContent).toBe("");
  } finally { await first.close(); }
  const { host, render, click, close } = mount();
  try {
    await render("user", "plans");
    expect(host.textContent).toBe("");
    await render("guest", "plans");
    expect(host.textContent).toContain("Mark complete");
    await render("user");
    expect(host.querySelector('[role="switch"]')?.getAttribute("aria-checked")).toBe("false");
    await click("First-time tips");
    await render("user", "memory");
    expect(host.textContent).toBe("");
    await render("user", "plans");
    expect(host.textContent).toContain("Mark complete");
    await render("user");
    await click("Reset tips");
    await render("user", "memory");
    expect(host.textContent).toContain("Practice");
    await render("user");
    await click("First-time tips");
    await render("user", "study");
    expect(host.textContent).toBe("");
  } finally { await close(); }
});

test("blocked device storage still honours opt-out for the session", async () => {
  vi.spyOn(storage, "getItem").mockRejectedValue(Error("blocked"));
  vi.spyOn(storage, "setItem").mockRejectedValue(Error("blocked"));
  const { host, render, click, close } = mount();
  try {
    await render("restricted", "journal");
    await click("Turn off tips");
    await render("restricted", "resources");
    expect(host.textContent).toBe("");
    await render("restricted");
    expect(host.querySelector('[role="switch"]')?.getAttribute("aria-checked")).toBe("false");
  } finally { await close(); }
});

test("Help explains how to disable and reset tips", () => {
  expect(findHelpGuides("All", "turn off tips")[0]?.id).toBe("feature-tips");
});

test("all nine tips are optional, with no automatic popups or tips on unrelated screens", async () => {
  const { host, render, close } = mount();
  try {
    for (const tab of ["home", "admin", "account"]) {
      await render("guest", tab);
      expect(host.textContent).toBe("");
    }
    for (const tab of ["bible", "study", "plans", "methods", "memory", "journal", "resources", "accountability", "help"]) {
      await render("guest", tab);
      expect(host.textContent, tab).toContain("Turn off tips");
      expect(host.textContent, tab).toContain("Got it");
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
