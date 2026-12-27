// @vitest-environment jsdom
import React, { act, createElement as el, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { HelpTab } from "../components/HelpTab";

vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
vi.mock("../components/HelpCategories", () => ({ HelpCategories: () => null }));
vi.mock("../components/HelpArticle", () => ({ HelpArticle: () => null, default: () => null }));
vi.mock("@/components/ui", () => ({
  colors: {}, Card: ({ children }: any) => el("div", null, children), Eyebrow: "span",
  AppButton: ({ label, onPress, disabled }: any) => el("button", { onClick: onPress, disabled }, label)
}));
vi.mock("react-native", () => ({
  StyleSheet: { create: (styles: unknown) => styles }, Image: () => null,
  View: ({ children }: any) => el("div", null, children),
  Text: ({ children }: any) => el("span", null, children),
  Pressable: ({ children, onPress }: any) => el("button", { onClick: onPress }, children),
  TextInput: ({ value, onChangeText, accessibilityLabel }: any) => el("textarea", {
    "aria-label": accessibilityLabel, value, onInput: (event: any) => onChangeText(event.target.value)
  })
}));

test("feedback opens in place, preserves drafts across entry points and sends only on request", async () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const send = vi.fn();
  function Harness() {
    const [message, setMessage] = useState("");
    const [linked, setLinked] = useState<string | undefined>("guided-study");
    return el(HelpTab, {
      linkedHelpId: linked, clearLinkedHelp: () => setLinked(undefined), styles: {}, phoneLayout: true,
      ResumeButtonComponent: () => null, setExpandedHelpGuideTitle: vi.fn(),
      feedbackMessage: message, setFeedbackMessage: setMessage, setFeedbackStatus: vi.fn(), submitUserFeedback: send
    });
  }
  const button = (text: string) => Array.from(host.querySelectorAll("button")).find(b => b.textContent === text)!;
  const click = (text: string) => act(async () => { button(text).click(); });
  const input = (name: string) => host.querySelector<HTMLTextAreaElement>(`[aria-label="${name}"]`)!;
  const type = (name: string, text: string) => act(async () => {
    input(name).value = text;
    input(name).dispatchEvent(new Event("input", { bubbles: true }));
  });
  try {
    await act(async () => root.render(el(Harness)));
    await click("Still stuck? Send feedback");
    await type("Feedback message", " 1234567 ");
    expect(button("Send feedback").disabled).toBe(true);
    await type("Feedback message", "x".repeat(2001));
    expect(button("Send feedback").disabled).toBe(true);
    await type("Feedback message", "12345678");
    await click("Close feedback");
    await type("Search all help topics", "unmatchedquery");
    await click("Can’t find an answer? Send feedback");
    expect(input("Feedback message").value).toBe("12345678");
    await click("Feedback");
    expect(host.querySelectorAll('[aria-label="Feedback message"]')).toHaveLength(1);
    expect(input("Feedback message").value).toBe("12345678");
    expect(send).not.toHaveBeenCalled();
    await click("Send feedback");
    expect(send).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
  }
});
