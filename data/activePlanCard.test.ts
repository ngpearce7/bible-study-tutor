// @vitest-environment jsdom
import { act, createElement as el } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { ActivePlanCard } from "../components/ActivePlanCard";
import type { BibleReadingPlan } from "./bibleReadingPlanTypes";

vi.mock("react-native", () => vi.importActual("react-native-web"));

const plan: BibleReadingPlan = {
  id: "john-21", title: "John", description: "", source: "built-in",
  days: [1, 2, 3].map(day => ({
    day, title: "John " + day, reference: "John " + day,
    readerBook: "John", readerChapter: day, studyReference: "John " + day
  }))
};

test("browsing completed and future readings keeps navigation separate from progress changes", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  const handlers = {
    onSelectDay: vi.fn(), onRead: vi.fn(), onStudy: vi.fn(), onComplete: vi.fn(),
    onUndo: vi.fn(), onStop: vi.fn(), onCatchUp: vi.fn()
  };
  const render = (day: number) => act(async () => root.render(el(ActivePlanCard, {
    plan, completed: 1, next: plan.days[1], nextLabel: "Overdue: Day 2",
    selected: plan.days[day - 1], date: "Dec 25", done: day === 1,
    dark: day === 3, phone: true, picker: null, guidance: "Reading guidance", ...handlers
  })));
  const click = (label: string) => act(async () => host.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click());
  try {
    await render(1);
    expect(host.textContent).toContain("1/3");
    expect(host.querySelector('[aria-label="Previous reading in John"]')).toBeNull();
    await click("Next reading in John");
    expect(handlers.onSelectDay).toHaveBeenCalledWith(2);
    await render(3);
    expect(host.querySelector('[aria-label="Next reading in John"]')).toBeNull();
    await click("Return to John 2 in John");
    expect(handlers.onSelectDay).toHaveBeenLastCalledWith(2);
    await render(2);
    await click("Previous reading in John");
    expect(handlers.onSelectDay).toHaveBeenLastCalledWith(1);
    expect(handlers.onComplete).not.toHaveBeenCalled();
    expect(handlers.onUndo).not.toHaveBeenCalled();
    await click("Open John 2 in Bible");
    await click("Study John 2");
    await click("Mark John 2 complete");
    await click("Catch up John dates to today");
    await render(1);
    await click("Mark John 1 incomplete");
    await click("Stop following John");
    for (const [key, action] of Object.entries(handlers)) {
      if (key !== "onSelectDay") expect(action).toHaveBeenCalledOnce();
    }
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
