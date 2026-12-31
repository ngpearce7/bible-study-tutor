// @vitest-environment jsdom
import { act, createElement as el, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useNotificationPreference } from "./useNotificationPreference";
import { NotificationCentre } from "../components/NotificationCentre";
import type { Id } from "../convex/_generated/dataModel";

const mock = vi.hoisted(() => ({
  connected: true, query: vi.fn(), manage: vi.fn(), community: vi.fn(), review: vi.fn(), retry: vi.fn()
}));
vi.mock("convex/react", () => ({
  useConvexConnectionState: () => ({ isWebSocketConnected: mock.connected, hasEverConnected: true, connectionRetries: 0 })
}));
vi.mock("react-native", () => vi.importActual("react-native-web"));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
vi.mock("./profileClient", () => ({ useQuery: mock.query, useMutation: () => mock.manage }));

vi.mock("../components/CommunityReplies", () => ({ CommunityReplies: () => null }));
vi.mock("../components/CommunityPrayers", () => ({ CommunityPrayers: () => null }));

let root: ReturnType<typeof createRoot>;
const host = document.createElement("div");
const render = (extra: Partial<ComponentProps<typeof NotificationCentre>> = {}) => act(async () => root.render(el(NotificationCentre, {
  previews: { visible: true, disabled: false, error: "", toggle: vi.fn() },
  badges: { visible: true, disabled: false, error: "", toggle: vi.fn() }, help: vi.fn(),
  profileId: "owner" as Id<"profiles">, dark: false, locked: false, communityEnabled: true, unread: false,
  checkingProfile: false, savingDraft: false, readerPending: false, storageWarning: false, profileFailed: false, draftFailed: false,
  retryStorage: mock.retry, retryProfile: mock.retry, retryDraft: mock.retry,
  community: mock.community, unlock: vi.fn(), review: mock.review, ...extra
})));
const bell = () => host.querySelector<HTMLElement>('[aria-label^="Notification Centre"]')!;
const click = (item: HTMLElement) => act(async () => item.click());
const button = (label: string) => Array.from(document.querySelectorAll<HTMLElement>('[role="button"]'))
  .find(node => node.textContent === label || node.getAttribute("aria-label")?.includes(label))!;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  mock.connected = true;
  mock.query.mockImplementation((_, args) => args === "skip" ? undefined : ({
    muted: [], recent: [{ id: 7, kind: "invite", read: false, createdAt: 123456 }]
  }));
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

test("locked recovery exposes no Community activity or private draft status", async () => {
  await render({ locked: true, unread: true, readerPending: true, draftFailed: true, dark: true });
  expect(bell().getAttribute("aria-label")).toBe("Notification Centre, Needs attention");
  await click(bell());
  expect(mock.query.mock.calls.every(([, args]) => args === "skip")).toBe(true);
  expect(document.body.textContent).not.toMatch(/friend invitation|Study draft/i);
  await click(button("Unlock to review"));
  expect(mock.review).toHaveBeenCalledOnce();
  expect(mock.manage).not.toHaveBeenCalled();
});

test("short disconnects stay quiet and a persistent issue clears on reconnect", async () => {
  vi.useFakeTimers();
  mock.connected = false;
  await render({ communityEnabled: false });
  await act(async () => { vi.advanceTimersByTime(11999); });
  expect(bell().getAttribute("aria-label")).toBe("Notification Centre");
  await act(async () => { vi.advanceTimersByTime(1); });
  expect(bell().getAttribute("aria-label")).toContain("Needs attention");
  mock.connected = true;
  await render({ communityEnabled: false });
  expect(bell().getAttribute("aria-label")).toBe("Notification Centre");
  await click(bell());
  expect(document.body.textContent).toContain("Connection restored");
});

test("opening an invitation marks just that alert read and routes to Friends", async () => {
  await render({ unread: true });
  expect(bell().getAttribute("aria-label")).toContain("1 unread");
  await click(bell());
  await act(async () => { await import("../components/CommunityNotifications"); });
  await click(button("New friend invitation"));
  expect(mock.manage).toHaveBeenCalledWith({ profileId: "owner", action: { kind: "read", id: 7 } });
  expect(mock.community).toHaveBeenCalledWith("friends");
});

test("device alerts remain independent of Community read and clear actions", async () => {
  await render({ storageWarning: true, communityEnabled: false });
  await click(bell());
  await click(button("Retry opening drafts"));
  expect(mock.retry).toHaveBeenCalledOnce();
  expect(mock.manage).not.toHaveBeenCalled();
  await render({ communityEnabled: false });
  expect(document.body.textContent).not.toContain("Check local drafts");
});

test("mark all and clear apply only to Community, even with a pending reader copy", async () => {
  await render({ unread: true, readerPending: true });
  await click(bell());
  await act(async () => { await import("../components/CommunityNotifications"); });
  await click(button("Mark all as read"));
  expect(mock.manage).toHaveBeenCalledWith({ profileId: "owner", action: { kind: "readAll", through: 7 } });
  await click(button("Clear Community notifications"));
  expect(mock.manage).toHaveBeenCalledTimes(1);
  await click(button("Confirm clear"));
  expect(mock.manage).toHaveBeenCalledWith({ profileId: "owner", action: { kind: "clear", through: 7 } });
  expect(button("Review changes")).toBeDefined();
  await click(button("Notification settings"));
  await click(button("Community preferences"));
  expect(mock.community).toHaveBeenCalledWith("preferences");
});

test("private previews require an explicit reveal on every opening and use a dot", async () => {
  await render({ unread: true, previews: { visible: false, disabled: false, error: "", toggle: vi.fn() } });
  expect(bell().getAttribute("aria-label")).toBe("Notification Centre, Unread Community alerts");
  await click(bell());
  expect(mock.query.mock.calls.every(([, args]) => args === "skip")).toBe(true);
  await click(button("Show alerts this time"));
  await act(async () => { await import("../components/CommunityNotifications"); });
  expect(button("New friend invitation")).toBeDefined();
  await click(button("Close Notification Centre"));
  await click(bell());
  expect(button("New friend invitation")).toBeUndefined();
  expect(mock.manage).not.toHaveBeenCalled();
});

test("quiet badges keep recovery visible and leave inbox items alone", async () => {
  const toggle = vi.fn();
  await render({ readerPending: true, unread: true, badges: { visible: false, disabled: false, error: "", toggle } });
  await click(bell());
  expect(bell().getAttribute("aria-label")).toBe("Notification Centre, Needs attention");
  expect(button("Review changes")).toBeDefined();
  await click(button("Notification settings"));
  await click(document.querySelector<HTMLElement>('[aria-label="Community badges"]')!);
  expect(toggle).toHaveBeenCalledOnce();
  expect(mock.manage).not.toHaveBeenCalled();
});

test("display choices persist separately per profile and reset safely while locked", async () => {
  const saved = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key)
  });
  function Settings({ owner }: { owner: string | null }) {
    const badges = useNotificationPreference(owner, "badges");
    const previews = useNotificationPreference(owner, "previews");
    return el("button", { onClick: previews.toggle }, [badges.visible, previews.visible].join(","));
  }
  const load = (owner: string | null) => act(async () => root.render(el(Settings, { owner })));
  await load("first");
  expect(host.textContent).toBe("true,true");
  await click(host.querySelector("button")!);
  expect(host.textContent).toBe("true,false");
  await load(null);
  expect(host.textContent).toBe("false,false");
  await load("second");
  expect(host.textContent).toBe("true,true");
  await load("first");
  expect(host.textContent).toBe("true,false");
  await click(host.querySelector("button")!);
  expect(host.textContent).toBe("true,true");
});

test("device offline overrides a stale socket and reconnect waits for the server and pending saves", async () => {
  vi.useFakeTimers();
  const guest = { communityEnabled: false };
  await render(guest);
  await click(bell());
  expect(document.querySelector('[aria-modal="true"]')?.getAttribute("aria-label")).toBe("Notification Centre");
  expect(document.body.textContent).toContain("all caught up");
  await act(async () => { window.dispatchEvent(new Event("offline")); });
  expect(document.body.textContent).toContain("Checking connection");
  await act(async () => { vi.advanceTimersByTime(12000); });
  expect(document.body.textContent).toContain("You’re offline");
  mock.connected = false;
  await render(guest);
  await act(async () => { window.dispatchEvent(new Event("online")); });
  expect(document.body.textContent).toContain("Reconnecting");
  mock.connected = true;
  await render({ ...guest, savingDraft: true });
  expect(document.body.textContent).toContain("Waiting for changes");
  expect(document.body.textContent).not.toContain("all caught up");
  await render(guest);
  expect(document.body.textContent).toContain("Connection restored");
  await act(async () => { vi.advanceTimersByTime(8000); });
  expect(document.body.textContent).toContain("all caught up");
  expect(mock.retry).not.toHaveBeenCalled();
  expect(mock.manage).not.toHaveBeenCalled();
});

test("read alerts stay collapsed and separate from new alerts without changing their status", async () => {
  mock.query.mockReturnValue({ muted: [], recent: [
    { id: 9, kind: "accepted", read: true, createdAt: 300 },
    { id: 8, kind: "invite", read: false, createdAt: 200 }
  ] });
  await render({ unread: true });
  await click(bell());
  await act(async () => { await import("../components/CommunityNotifications"); });
  expect(button("New friend invitation")).toBeDefined();
  expect(button("Friend invitation accepted")).toBeUndefined();
  expect(button("Earlier").getAttribute("aria-expanded")).toBe("false");
  await click(button("Earlier"));
  expect(button("Friend invitation accepted")).toBeDefined();
  expect(button("Earlier").getAttribute("aria-expanded")).toBe("true");
  expect(mock.manage).not.toHaveBeenCalled();
  await click(button("Mark all as read"));
  expect(mock.manage).toHaveBeenCalledWith({ profileId: "owner", action: { kind: "readAll", through: 9 } });
});

test("a loading, concealed or locked inbox never reports all caught up", async () => {
  mock.query.mockReturnValue(undefined);
  await render();
  await click(bell());
  expect(document.body.textContent).not.toContain("all caught up");
  await render({ locked: true });
  expect(document.body.textContent).not.toContain("all caught up");
  await render({ previews: { visible: false, disabled: false, error: "", toggle: vi.fn() } });
  expect(document.body.textContent).not.toContain("all caught up");
  mock.query.mockReturnValue({ muted: [], recent: [] });
  await render();
  expect(document.body.textContent).toContain("all caught up");
});
