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
const state: React.ComponentProps<typeof JournalPrivacy>["state"] = { profile, primaryPassword: false, ready: true, verifier: verifier(code, profile) };
const db = { query: vi.fn(), action: vi.fn(), mutation: vi.fn() };
const verifyPassword = vi.fn();
vi.mock("convex/react", () => ({ useQuery: () => state, useMutation: () => db.mutation, useConvex: () => db }));
vi.mock("../components/PrivateLogin", () => ({
  confirmJournalPassword: verifyPassword,
  RecoveryKeyControl: () => el("span", null, "Confirm your account password")
}));
vi.mock("@convex-dev/auth/react", () => ({ useAuthActions: () => ({}) }));
vi.mock("../components/WritingConsent", () => ({ useWritingConsent: vi.fn() }));
vi.mock("../components/EncryptionBadge", () => ({ EncryptionBadge: () => null }));
vi.mock("../components/HelpTab", async () => ({
  InlineArticle: (await import("../components/HelpArticle")).default
}));
vi.mock("../components/appStyles", () => ({ styles: {} }));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
vi.mock("../components/LockedBrowse", () => ({ BrowseSettings: () => el("div", null, "Browse settings") }));
vi.mock("./deviceStorage", () => ({ default: { getItem: async () => null } }));
const passkey = vi.hoisted(() => ({ hasDevice: vi.fn(() => false), loadDevice: vi.fn() }));
vi.mock("./journalDevice", () => ({ ...passkey, deviceAvailable: async () => false }));
vi.mock("./journalPassword", () => ({ hasPasswordUnlock: () => true }));
vi.mock("react-native", () => ({
  Platform: { OS: "web" }, StyleSheet: { create: (styles: unknown) => styles },
  ScrollView: ({ children }: any) => el("div", null, children),
  View: ({ children }: any) => el("div", null, children),
  Text: ({ children }: any) => el("span", null, children),
  Pressable: ({ children, onPress, disabled, accessibilityState, accessibilityLabel }: any) =>
    el("button", { onClick: onPress, disabled, "aria-label": accessibilityLabel, "aria-expanded": accessibilityState?.expanded }, children),
  TextInput: ({ value, onChangeText, placeholder }: any) =>
    el("input", { value, placeholder, onInput: (e: any) => onChangeText(e.target.value) })
}));

function Account() {
  return React.useContext(PilotServicesContext)!.settings({});
}

test.each([false, true])("Account explains encryption before and after unlock (linked password %s)", async linked => {
  state.primaryPassword = linked;
  vi.clearAllMocks();
  vi.stubEnv("EXPO_PUBLIC_PRIVATE_LOGIN_PILOT", linked ? "enabled" : "disabled");
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const render = (open: boolean) => act(async () => root.render(el(JournalPrivacy, { state }, open && el(Account))));
  const click = (label: string) => act(async () => {
    Array.from(host.querySelectorAll("button")).find(button => (button.getAttribute("aria-label") ?? button.textContent) === label)!.click();
  });
  const enter = (value: string, field = 0) => act(async () => {
    const input = host.querySelectorAll("input")[field];
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const checkHelp = async () => {
    await click("How to turn off journal encryption");
    expect(host.textContent).toContain("Make sure writing sync is on");
    expect(host.textContent?.includes("Your password stays the same")).toBe(linked);
    expect(host.textContent).not.toContain("reset your password");
    await click("How to turn off journal encryption");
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
    expect(host.textContent).not.toContain("Lock after 15 minutes");
    expect(host.textContent).not.toContain("Quick unlock is unavailable");
    expect(host.textContent).not.toContain("Make sure writing sync is on");
    await click("Auto-lock, 15 minutes");
    expect(host.textContent).toContain("Lock after 15 minutes");
    await click("Quick unlock on this device, Unavailable");
    expect(host.textContent).not.toContain("Lock after 15 minutes");
    expect(host.textContent).toContain("Quick unlock is unavailable");
    if (linked) {
      await click("Show recovery key");
      expect(host.textContent).toContain("Confirm your account password");
    }
    await checkHelp();
    expect(host.textContent).not.toContain("Confirm your account password");
    expect(host.querySelectorAll('[aria-expanded="true"]')).toHaveLength(0);
    await click("How to turn off journal encryption");
    await click("Turn off journal encryption");
    const submit = "Decrypt writing and turn off encryption";
    const disabled = () => Array.from(host.querySelectorAll("button")).find(b => b.textContent === submit)!.disabled;
    expect(disabled()).toBe(true);
    if (linked) {
      expect(host.querySelector("input")?.placeholder).toBe("Current account password");
      await enter(code, 1);
      expect(disabled()).toBe(true);
      await enter("wrong password");
      await enter("b".repeat(64), 1);
      expect(disabled()).toBe(true);
      await enter(code, 1);
      verifyPassword.mockRejectedValueOnce(Error("incorrect"));
      await click(submit);
      expect(host.textContent).toContain("Couldn’t verify your account password");
      expect(db.query).not.toHaveBeenCalled();
      expect(db.action).not.toHaveBeenCalled();
      expect(disabled()).toBe(true);
      await enter("existing password");
      await enter(code, 1);
      await click("Auto-lock, 15 minutes");
      await click("How to turn off journal encryption");
      await click("Turn off journal encryption");
      expect(Array.from(host.querySelectorAll("input"), input => input.value)).toEqual(["", ""]);
      await click("Cancel");
      await click("Turn off journal encryption");
      expect(host.querySelector("input")?.value).toBe("");
      await enter("existing password");
      verifyPassword.mockResolvedValueOnce({ profile, code });
    }
    await enter(code, linked ? 1 : 0);
    expect(disabled()).toBe(false);
    db.query.mockResolvedValueOnce({ entries: [], legacy: [], revision: "snapshot" });
    // Leave the journal unlocked so we can exercise re-locking after a failed write.
    db.action.mockRejectedValueOnce(Error("stale"));
    db.mutation.mockRejectedValueOnce(Error("stale"));
    await click(submit);
    const writing = { restored: [], legacy: [], verifier: state.verifier, revision: "snapshot" };
    if (linked) {
      expect(db.action).toHaveBeenCalledWith(expect.anything(), { currentPassword: "existing password", writing });
      expect(db.mutation).not.toHaveBeenCalled();
    } else {
      expect(db.mutation).toHaveBeenCalledWith(expect.anything(), writing);
      expect(db.action).not.toHaveBeenCalled();
    }
    expect(host.textContent).toContain("Could not confirm the change");
    await click("Lock now");
    expect(host.textContent).toContain("Unlock journal");
    expect(host.querySelector("input")?.value).toBe("");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllEnvs();
  }
});

test.each(["Bible", "Memory"])("%s keeps its selection across cancel and journal unlock", async tab => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  function TabProbe() {
    const services = React.useContext(PilotServicesContext)!;
    const [selected, select] = React.useState("");
    const [open, setOpen] = React.useState(false);
    return el("div", null,
      el("button", { onClick: () => select("John 3:16") }, "Select"),
      el("span", null, selected),
      services.unlockScreen
        ? el("button", { onClick: () => setOpen(true) }, "Note")
        : el("span", null, "Unlocked"),
      open && services.unlockScreen?.(() => setOpen(false), "Back to " + tab));
  }
  const click = (label: string) => act(async () => {
    Array.from(host.querySelectorAll("button")).find(button => button.textContent === label)!.click();
  });
  const enter = (value: string) => act(async () => {
    const input = host.querySelector("input")!;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  try {
    await act(async () => root.render(el(JournalPrivacy, { state }, el(TabProbe))));
    await click("Select");
    await click("Note");
    await enter("unfinished");
    await click("Help unlocking your journal");
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(host.textContent).toContain("How do I unlock my journal?");
    expect(host.textContent).toContain("Visual walkthrough");
    await click("Hide guide");
    expect(host.querySelector("input")?.value).toBe("unfinished");
    await click("Back to " + tab);
    expect(host.textContent).toContain("John 3:16");
    await click("Note");
    expect(host.querySelector("input")?.value).toBe("");
    await click("Use recovery key");
    await enter(code);
    await click("Unlock journal");
    expect(host.textContent).toContain("Unlocked");
    expect(host.textContent).toContain("John 3:16");
  } finally { await act(async () => root.unmount()); }
});

test("signup recommends encryption, requires key confirmation and lets the owner skip", async () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const previous = { ...state };
  Object.assign(state, { verifier: "", ready: false, recommendSetup: true, privateSignIn: false, primaryPassword: false });
  vi.stubEnv("EXPO_PUBLIC_PRIVATE_LOGIN_PILOT", "enabled");
  db.mutation.mockReset();
  const button = (text: string) => Array.from(host.querySelectorAll("button")).find(b => b.textContent === text)!;
  const click = (text: string) => act(async () => button(text).click());
  try {
    await act(async () => root.render(el(JournalPrivacy, { state }, el("span", null, "App content"))));
    expect(host.textContent).toContain("Protect your journal");
    expect(host.textContent).not.toContain("App content");
    await click("Set up journal encryption");
    expect(button("Encrypt existing and future writing").disabled).toBe(true);
    expect(host.querySelectorAll("input")[1]?.placeholder).toBe("Current account password");
    await click("Cancel");
    expect(db.mutation).not.toHaveBeenCalled();
    await click("Skip for now");
    expect(db.mutation).toHaveBeenCalledExactlyOnceWith({ profile });
    delete state.recommendSetup;
    await act(async () => root.render(el(JournalPrivacy, { state }, el("span", null, "App content"))));
    expect(host.textContent).toBe("App content");
  } finally {
    await act(async () => root.unmount());
    delete state.privateSignIn;
    delete state.recommendSetup;
    Object.assign(state, previous);
    vi.unstubAllEnvs();
  }
});

test.each(["retry", "lock"])("Study can recover after a render failure following passkey unlock (%s)", async action => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host, { onCaughtError: () => {} });
  passkey.hasDevice.mockReturnValue(true);
  passkey.loadDevice.mockReset().mockResolvedValue(code);
  let fail = true;
  function Study() {
    const services = React.useContext(PilotServicesContext)!;
    if (services.unlockScreen) return services.unlockScreen(() => {});
    if (fail) throw Error("private error detail");
    return el("div", null, "Study loaded");
  }
  const click = (label: string) => act(async () => {
    Array.from(host.querySelectorAll("button")).find(button => button.textContent === label)!.click();
  });
  try {
    await act(async () => root.render(el(JournalPrivacy, { state }, el(Study))));
    await click("Unlock with passkey");
    expect(host.textContent).toContain("Your journal is unlocked");
    expect(host.textContent).not.toContain("private error detail");
    fail = false;
    if (action === "lock") {
      await click("Lock journal");
      expect(host.textContent).toContain("Unlock with passkey");
      expect(host.textContent).not.toContain("Study loaded");
      await click("Unlock with passkey");
    } else {
      await click("Try again");
    }
    expect(host.textContent).toContain("Study loaded");
    expect(passkey.loadDevice).toHaveBeenCalledTimes(action === "lock" ? 2 : 1);
  } finally {
    await act(async () => root.unmount());
    passkey.hasDevice.mockReturnValue(false);
    passkey.loadDevice.mockReset();
  }
});
