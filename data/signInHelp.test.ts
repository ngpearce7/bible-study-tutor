// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { SignInHelp } from "../components/SignInHelp";
import { PasswordRecovery } from "../components/PasswordRecovery";
import { RecoveryCode } from "../components/RecoveryCode";

vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
const request = vi.fn();
vi.mock("convex/react", () => ({ useAction: () => request }));
vi.mock("@convex-dev/auth/react", () => ({
  useAuthActions: () => ({ signIn: request }),
}));

test.each([false, true])(
  "sign-in recovery stays collapsed until requested and opens both forms (dark %s)",
  async (dark) => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const root = createRoot(host);
    const click = async (label: string) => {
      const target = Array.from(
        host.querySelectorAll<HTMLElement>('[role="button"],button'),
      ).find((button) => button.textContent === label);
      expect(target, label).toBeDefined();
      await act(async () => target!.click());
    };
    const help = "Need help signing in?";
    const email = "Reset password by email";
    const code = "Use a saved recovery code";
    try {
      await act(async () =>
        root.render(
          el(SignInHelp, {
            dark,
            children: [
              el(PasswordRecovery, {
                key: "email",
                enabled: true,
                darkMode: dark,
              }),
              el(RecoveryCode, { key: "code", darkMode: dark }),
            ],
          }),
        ),
      );
      const toggle = host.querySelector("[aria-expanded]")!;
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(host.textContent).toBe(help);
      await click(help);
      expect(toggle.getAttribute("aria-expanded")).toBe("true");
      expect(host.textContent).toContain(code);
      await click(email);
      expect(host.querySelector('[aria-label="Recovery email"]')).toBeTruthy();
      await click(code);
      expect(
        host.querySelector('[aria-label="Saved recovery code"]'),
      ).toBeTruthy();
      await click(help);
      expect(host.textContent).toBe(help);
      expect(host.querySelector("input")).toBeNull();
      expect(request).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.unmount());
      vi.unstubAllGlobals();
    }
  },
);
