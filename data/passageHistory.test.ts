// @vitest-environment jsdom
import { act, createElement as h, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { getFunctionName } from "convex/server";
import { PassageHistory } from "../components/PassageHistory";
import { theme } from "../components/theme";
import type { Reading } from "../components/ReaderPanels";
import type { Id } from "../convex/_generated/dataModel";
import { historyScope } from "./passageHistory";

vi.mock("react-native", () => vi.importActual("react-native-web"));
const query = vi.hoisted(() => vi.fn());
vi.mock("./profileClient", () => ({ useQuery: query }));

test("matches chapter references and overlaps without filling selection gaps", () => {
  const { matches, label } = historyScope("Psalms", 23, [6, 2, 1]);
  expect(label).toBe("Psalm 23:1–2, 6");
  for (const ref of ["Psalm 23", "Ps 23:2–3", "Psalms 23:5-6", "John 1; Psalm 23:1"])
    expect(matches(ref), ref).toBe(true);
  for (const ref of ["Psalm 23:3-5", "Psalm 2:3", "Psalm 23:7", "Mark 1:1", ""])
    expect(matches(ref), ref).toBe(false);
  expect(matches("Psalm 22:20–23:1")).toBe(true);
  expect(matches("Psalm 23:8–24:2")).toBe(false);
  expect(matches("Psalm 1-999999999")).toBe(false);
  expect(historyScope("John", 1, []).matches("1 John 1:1")).toBe(false);
  expect(historyScope("1 John", 1, []).matches("1 John 1:2")).toBe(true);
});

test("history is private, read-only, scoped to the passage and cleared on lock", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const profileId = "me" as Id<"profiles">;
  const unlock = vi.fn();
  const session = {
    profileId,
    passage: "John 3:16-18",
    methodName: "OIA",
    completedAt: 20,
    answers: [{ stepTitle: "Observe", answer: "Private answer" }],
  };
  const rows: Record<string, unknown[]> = {
    "study:recentSessions": [
      { ...session, _id: "1" },
      { ...session, _id: "2", methodId: "memory-meditation" },
      { ...session, _id: "3", profileId: "other", methodName: "Foreign" },
    ],
    "study:recentDrafts": [
      { ...session, _id: "4", stepIndex: 1, updatedAt: 33 },
      { ...session, _id: "5", passage: "John 3:1", methodName: "Unrelated" },
    ],
    "accountability:recentCheckins": [
      {
        profileId,
        _id: "6",
        createdAt: 15,
        mood: "Highlight reflection",
        note: "Passage: John 3:17\n\nKey insight: Reflection",
      },
      { itemType: "communityPost", note: "Public text" },
    ],
    "memory:listHistory": [
      { profileId, _id: "7", reference: "John 3:17", createdAt: 30, event: "reviewed", practiceLevel: 2 },
    ],
  };
  query.mockImplementation((ref, args) => (args === "skip" ? undefined : rows[getFunctionName(ref)]));
  const render = (locked: boolean, ready = true) =>
    act(async () => {
      root.render(
        h(PassageHistory, {
          ready,
          anonymous: false,
          unlock,
          book: "John",
          chapter: 3,
          verses: [17],
          plain: (s) => s,
          memory: [],
          activity: {
            profile: { profileId },
            Boundary: ({ children }) => h(Fragment, null, children),
            locked,
            count: 0,
            bookmarks: [],
          },
          reading: { palette: theme.light } as Reading,
          button: (text, fn) => h("button", { onClick: fn }, text),
          segments: (labels, _, select) =>
            labels.map((s, i) => h("button", { key: s, onClick: () => select(i) }, s)),
        }),
      );
    });
  const click = async (label: string) => {
    const el = Array.from(host.querySelectorAll<HTMLElement>("button,[role=button]")).find((b) =>
      b.textContent?.includes(label),
    );
    expect(el, label).toBeDefined();
    await act(async () => el!.click());
  };
  try {
    await render(false, false);
    await render(true);
    expect(query).not.toHaveBeenCalled();
    await click("Unlock private notes");
    expect(unlock).toHaveBeenCalledOnce();
    await render(false);
    expect(host.textContent).toContain("Meditation");
    expect(host.textContent).toContain("Highlight reflection");
    expect(host.textContent).not.toContain("Private answer");
    await click("Study");
    expect(host.textContent).toContain("Draft · OIA");
    expect(host.textContent).not.toMatch(/Foreign|Unrelated|Meditation/);
    await click("Completed · OIA");
    expect(host.textContent).toContain("Private answer");
    await render(true);
    expect(host.textContent).not.toContain("Private answer");
    await render(false);
    await click("Memory");
    expect(host.textContent).toContain("Reviewed Step 2");
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
