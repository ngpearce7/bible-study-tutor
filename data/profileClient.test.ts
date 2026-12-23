// @vitest-environment jsdom
import { createElement, act } from "react";
import { createRoot } from "react-dom/client";
import { makeFunctionReference } from "convex/server";
import { expect, test, vi } from "vitest";
const { mutate, query } = vi.hoisted(() => ({ mutate: vi.fn(async (_args: unknown) => "saved"), query: vi.fn() }));
vi.mock("convex/react", () => ({ useMutation: () => mutate, useQuery: query }));
vi.mock("./deviceKey", () => ({ getCachedDeviceKey: () => "device-secret" }));
import { useMutation, useQuery } from "./profileClient";

test("credential wrapper remains stable across new references to the same function", async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.createElement("div"));
  const callbacks: Array<(args: Record<string, unknown>) => Promise<unknown>> = [];
  function Probe() {
    callbacks.push(useMutation(makeFunctionReference<"mutation">("study:saveSession")));
    return null;
  }
  try {
    await act(async () => root.render(createElement(Probe)));
    await act(async () => root.render(createElement(Probe)));
    expect(callbacks[0]).toBe(callbacks[1]);
    await callbacks[0]({ profileId: "guest" });
    expect(mutate).toHaveBeenLastCalledWith({ profileId: "guest", clientKey: "device-secret" });
  } finally { await act(async () => root.unmount()); }
});


test("home memory summary sends the guest device credential", async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.createElement("div"));
  function Probe() {
    useQuery(makeFunctionReference<"query">("memory:homeSummary"), { profileId: "guest", dueThrough: 100 });
    return null;
  }
  try {
    await act(async () => root.render(createElement(Probe)));
    expect(query).toHaveBeenCalledWith(expect.anything(), { profileId: "guest", dueThrough: 100, clientKey: "device-secret" });
  } finally { await act(async () => root.unmount()); }
});

import { PilotServicesContext } from "./journalContext";
import { needsJournalUnlock } from "./journalAccess";

test("only tabs with protected writing prompt for a key", () => {
  for (const tab of ["home", "methods", "plans", "account", "admin", "resources", "help"]) expect(needsJournalUnlock(tab)).toBe(false);
  for (const tab of ["journal", "study", "memory", "accountability", "bible"]) expect(needsJournalUnlock(tab)).toBe(true);
});

test("locked sessions omit private queries and never send bookmark replacements", async () => {
  const root = createRoot(document.createElement("div"));
  const services = { unlockScreen: () => null } as unknown as React.ContextType<typeof PilotServicesContext>;
  const consent = vi.fn();
  const results: unknown[] = [];
  const callbacks: Array<(args: Record<string, unknown>) => Promise<unknown>> = [];
  query.mockReturnValue({ revision: 3, bookmarks: [{ id: "a", reference: "John 1", note: "secret" }, { bookmarked: false, note: "secret" }] });
  mutate.mockClear();
  function Probe() {
    for (const name of ["study:recentSessions", "study:recentDrafts", "study:draftForPassage", "study:dueStudyReviews",
      "accountability:recentCheckins", "memory:list", "accountability:bibleReaderState"]) {
      results.push(useQuery(makeFunctionReference<"query">(name), { profileId: "owner" }));
    }
    callbacks.push(useMutation(makeFunctionReference<"mutation">("accountability:saveBibleReaderState"), consent));
    callbacks.push(useMutation(makeFunctionReference<"mutation">("study:saveDraft"), consent));
    callbacks.push(useMutation(makeFunctionReference<"mutation">("memory:saveVerse"), consent));
    return null;
  }
  try {
    await act(async () => root.render(createElement(PilotServicesContext.Provider, { value: services }, createElement(Probe))));
    expect(results).toEqual([...Array(6).fill(undefined), { revision: 3, bookmarks: [{ id: "a", reference: "John 1", bookmarked: true }] }]);
    await expect(callbacks[0]({ state: { bookmarks: [] } })).rejects.toThrow("Unlock");
    await expect(callbacks[1]({ answers: ["private"] })).rejects.toThrow("Unlock");
    expect(mutate).not.toHaveBeenCalled();
    await expect(callbacks[2]({ note: "secret" })).rejects.toThrow("Unlock");
    await callbacks[2]({ reference: "John 1" });
    expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ preserveNote: true, journalVersion: 1 }));
    await callbacks[0]({ state: { translation: "web" } });
    expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ journalVersion: 1, state: { translation: "web" } }));
  } finally { query.mockReset(); await act(async () => root.unmount()); }
});
