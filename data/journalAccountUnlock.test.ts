// @vitest-environment jsdom
import React, { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import JournalPrivacy from "../components/JournalPrivacy";
import { PilotServicesContext } from "./journalContext";
import { verifier } from "./journalCrypto";
import type { Id } from "../convex/_generated/dataModel";

const profile = "test-profile" as Id<"profiles">;
const code = "a".repeat(64);
const state = { profile, primaryPassword: false, ready: true, verifier: verifier(code, profile) };
vi.mock("convex/react", () => ({ useQuery: () => state, useMutation: vi.fn(), useConvex: vi.fn() }));
vi.mock("@convex-dev/auth/react", () => ({ useAuthActions: () => ({}) }));
vi.mock("../components/WritingConsent", () => ({ useWritingConsent: vi.fn() }));
vi.mock("../components/EncryptionBadge", () => ({ EncryptionBadge: () => null }));
vi.mock("../components/LockedBrowse", () => ({ BrowseSettings: () => el("div", null, "Browse settings") }));
vi.mock("./deviceStorage", () => ({ default: { getItem: async () => null } }));
vi.mock("./journalDevice", () => ({ hasDevice: () => false, deviceAvailable: async () => false }));
vi.mock("./journalPassword", () => ({ hasPasswordUnlock: () => true }));
vi.mock("react-native", () => ({
  Platform: { OS: "web" }, StyleSheet: { create: (styles: unknown) => styles },
  View: ({ children }: any) => el("div", null, children),
  Text: ({ children }: any) => el("span", null, children),
  Pressable: ({ children, onPress, disabled }: any) => el("button", { onClick: onPress, disabled }, children),
  TextInput: ({ value, onChangeText, placeholder }: any) =>
    el("input", { value, placeholder, onInput: (e: any) => onChangeText(e.target.value) })
}));

function Account() {
  return React.useContext(PilotServicesContext)!.settings({});
}

test.each([false, true])("Account explains encryption before and after unlock (linked password %s)", async linked => {
  state.primaryPassword = linked;
  vi.stubEnv("EXPO_PUBLIC_PRIVATE_LOGIN_PILOT", "disabled");
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const render = (open: boolean) => act(async () => root.render(el(JournalPrivacy, { state }, open && el(Account))));
  const click = (label: string) => act(async () => {
    Array.from(host.querySelectorAll("button")).find(button => button.textContent === label)!.click();
  });
  const enter = (value: string) => act(async () => {
    const input = host.querySelector("input")!;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const checkHelp = async () => {
    await click("How to turn off journal encryption +");
    expect(host.textContent).toContain("Make sure writing sync is on");
    expect(host.textContent?.includes("Need help signing in?")).toBe(linked);
    await click("How to turn off journal encryption −");
    expect(host.textContent).not.toContain("Make sure writing sync is on");
  };
  try {
    await render(true);
    await checkHelp();
    expect(host.querySelector("input")?.placeholder).toBe("Journal password");
    await enter("unfinished");
    await render(false);
    await render(true);
    expect(host.querySelector("input")?.value).toBe("");
    await click("Use recovery key");
    await enter("b".repeat(64));
    await click("Unlock journal");
    expect(host.textContent).toContain("Check your journal recovery key");
    expect(host.textContent).not.toContain("Lock now");
    expect(host.textContent).not.toContain("Browse settings");
    await enter(code);
    await click("Unlock journal");
    expect(host.textContent).toContain("Browse settings");
    await checkHelp();
    expect(Array.from(host.querySelectorAll("button")).some(button => button.textContent === "Turn off journal encryption")).toBe(!linked);
    await click("Lock now");
    expect(host.textContent).toContain("Unlock journal");
    expect(host.querySelector("input")?.value).toBe("");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllEnvs();
  }
});
