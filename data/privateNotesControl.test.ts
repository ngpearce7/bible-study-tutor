// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { PrivateNotesControl } from "../components/PrivateNotesControl";

vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: ({ name }: { name: string }) => h("span", { "data-icon": name }) }));

test("the padlock opens unlock directly and requires confirmation to lock", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const onUnlock = vi.fn();
  const onLock = vi.fn();
  const render = async (locked: boolean, enabled = true) => {
    await act(async () => root.render(h(PrivateNotesControl, {
      dark: !locked, locked, onUnlock, onLock: enabled ? onLock : undefined,
    })));
  };
  const click = async (label: string) => {
    const button = Array.from(document.querySelectorAll<HTMLElement>("button,[role=button]"))
      .find(el => el.getAttribute("aria-label") === label || el.textContent === label);
    expect(button, label).toBeDefined();
    await act(async () => button!.click());
  };
  try {
    await render(false, false);
    expect(host.innerHTML).toBe("");
    await render(true, false);
    expect(host.querySelector('[data-icon="lock-closed-outline"]')).toBeTruthy();
    await click("Private notes locked. Unlock private notes");
    expect(onUnlock).toHaveBeenCalledOnce();
    await render(false);
    expect(host.querySelector('[data-icon="lock-open-outline"]')).toBeTruthy();
    await click("Private notes unlocked. Lock private notes");
    await click("Cancel");
    expect(onLock).not.toHaveBeenCalled();
    await click("Private notes unlocked. Lock private notes");
    await click("Lock now");
    expect(onLock).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
