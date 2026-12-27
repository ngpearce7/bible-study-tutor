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
  function Harness({ initial = "guided-study" }: { initial?: string }) {
    const [category, setCategory] = useState("suggestion");
    const [message, setMessage] = useState("");
    const [linked, setLinked] = useState<string | undefined>(initial);
    return el(HelpTab, {
      linkedHelpId: linked, clearLinkedHelp: () => setLinked(undefined), styles: {}, phoneLayout: true,
      ResumeButtonComponent: () => null, setExpandedHelpGuideTitle: vi.fn(),
      feedbackCategory: category, setFeedbackCategory: setCategory, feedbackMessage: message, setFeedbackMessage: setMessage, setFeedbackStatus: vi.fn(), submitUserFeedback: send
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
    await act(async () => root.render(el(Harness, {})));
    await click("Still stuck? Send feedback");
    const title = "How do I finish and save a guided study?";
    const include = "Include article title “" + title + "”";
    await click(include);
    await type("Feedback message", " 1234567 ");
    expect(button("Send feedback").disabled).toBe(true);
    await type("Feedback message", "x".repeat(1999));
    expect(button("Send feedback").disabled).toBe(true);
    await click(include);
    expect(button("Send feedback").disabled).toBe(false);
    await type("Feedback message", "x".repeat(2001));
    expect(button("Send feedback").disabled).toBe(true);
    await type("Feedback message", "12345678");
    await click(include);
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
    expect(send).toHaveBeenCalledWith("12345678", "suggestion", "");
    await act(async () => root.render(el(Harness, { key: "error", initial: "study-save-error" })));
    await click("Still stuck? Send feedback");
    await type("Feedback message", "Study will not save");
    const trouble = "Why won’t my study save to Journal?";
    await click("Include article title “" + trouble + "”");
    await click("Send feedback");
    expect(send).toHaveBeenLastCalledWith("Study will not save", "bug", "\n\nHelp article — " + trouble);
  } finally {
    await act(async () => root.unmount());
  }
});
