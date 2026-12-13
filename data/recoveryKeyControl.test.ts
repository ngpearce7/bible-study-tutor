// @vitest-environment jsdom
import React, { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { RecoveryKeyControl } from "../components/PrivateLogin";
import { verifier } from "./journalCrypto";
import type { Id } from "../convex/_generated/dataModel";

const { check } = vi.hoisted(() => ({ check: vi.fn() }));
vi.mock("./privateLogin", () => ({ privateLogin: check }));
vi.mock("convex/react", () => ({ useConvex: () => ({ query: async () => ({ authPasswordAccountId: "test@example.invalid" }) }) }));
vi.mock("@convex-dev/auth/react", () => ({ useAuthActions: vi.fn() }));
vi.mock("../components/ui", () => ({
  AppButton: ({ label, onPress, disabled }: any) => el("button", { onClick: onPress, disabled }, label)
}));
vi.mock("react-native", () => ({
  View: "div", Text: "span",
  TextInput: ({ value, onChangeText }: any) => el("input", { value, onInput: (e: any) => onChangeText(e.target.value) })
}));

test("revealing requires fresh confirmation and late confirmations cannot reopen a cancelled reveal", async () => {
  vi.useFakeTimers();
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const code = "a".repeat(64);
  const profile = "test-profile" as Id<"profiles">;
  const shown = code.match(/.{8}/g)!.join("-");
  const click = async (label: string) => {
    const button = Array.from(host.querySelectorAll("button")).find(b => b.textContent === label);
    expect(button).toBeDefined();
    await act(async () => { button!.click(); });
  };
  const enter = async () => {
    await act(async () => {
      const input = host.querySelector("input")!;
      input.value = "synthetic password";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };
  try {
    await act(async () => root.render(el(RecoveryKeyControl, { profile, verifier: verifier(code, profile) })));
    await click("Show recovery key");
    check.mockRejectedValueOnce(Error("incorrect password"));
    await enter();
    await click("Confirm and show key");
    expect(host.textContent).toContain("Couldn’t confirm");
    expect(host.textContent).not.toContain(shown);
    let finish!: (value: unknown) => void;
    check.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    await enter();
    await click("Confirm and show key");
    await click("Cancel");
    await act(async () => { finish({ profile, code }); });
    expect(host.textContent).not.toContain(shown);
    await click("Show recovery key");
    await enter();
    check.mockResolvedValueOnce({ profile, code });
    await click("Confirm and show key");
    expect(host.textContent).toContain(shown);
    await act(async () => { vi.advanceTimersByTime(60000); });
    expect(host.textContent).toBe("Show recovery key");
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
  }
});
