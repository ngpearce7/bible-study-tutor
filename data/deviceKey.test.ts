import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("react-native", () => ({ Platform: { OS: "web" } }));
vi.mock("expo-secure-store", () => ({}));
vi.mock("./secureRandom", () => ({ createSecureDeviceKey: () => "first-save-key" }));

const storageKey = "bible-study-tutor-client-key";
beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value)
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test("checking for a guest leaves a fresh browser anonymous until the first save", async () => {
  const device = await import("./deviceKey");
  expect(await device.existingDeviceKey()).toBeNull();
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(device.getCachedDeviceKey()).toBeUndefined();
  expect(await Promise.all([device.getDeviceKey(), device.getDeviceKey()])).toEqual(["first-save-key", "first-save-key"]);
  expect(localStorage.getItem(storageKey)).toBe("first-save-key");
});

test("a returning browser reuses its existing device credential", async () => {
  localStorage.setItem(storageKey, "returning");
  const device = await import("./deviceKey");
  expect(await device.existingDeviceKey()).toBe("returning");
  expect(await device.getDeviceKey()).toBe("returning");
  expect(device.getCachedDeviceKey()).toBe("returning");
});
