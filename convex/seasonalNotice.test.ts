/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { guestFunctions } from "../data/guestFunctions";

const modules = import.meta.glob("./**/*.ts");
afterEach(() => vi.useRealTimers());

async function setup() {
  const t = convexTest(schema, modules);
  const clientKey = "seasonal-notice-device";
  const profileId = await t.mutation(api.study.ensureProfile, { clientKey });
  const enable = (value: boolean) => t.mutation(api.accountability.saveUiPreference, {
    clientKey, profileId, key: "seasonalNotifications", value
  });
  const claim = (start: string, utcOffsetMinutes = 0) => t.mutation(api.accountability.claimSeasonalNotice, {
    clientKey, profileId, start, utcOffsetMinutes
  });
  return { t, profileId, claim, enable };
}

test("a notice requires owner access and explicit consent, then only one session wins", async () => {
  const { t, profileId, enable, claim } = await setup();
  vi.setSystemTime(new Date("2026-12-10T12:00Z"));
  const advent = "2026-11-29";
  expect(guestFunctions.has("accountability:claimSeasonalNotice")).toBe(true);
  expect(await claim(advent)).toBe(false);
  await enable(true);
  await expect(t.mutation(api.accountability.claimSeasonalNotice, {
    profileId, clientKey: "other-device", start: advent, utcOffsetMinutes: 0
  })).rejects.toThrow("Unauthorized");
  expect(await claim("2026-12-25")).toBe(false);
  expect(await claim(advent, 841)).toBe(false);
  expect(await claim(advent, NaN)).toBe(false);
  expect((await Promise.all([claim(advent), claim(advent)])).sort()).toEqual([false, true]);
  await enable(false);
  await enable(true);
  expect(await claim(advent)).toBe(false);
  vi.setSystemTime(new Date("2027-12-10T12:00Z"));
  expect(await claim("2027-11-28")).toBe(true);
});

test("local dates separate seasons and travelling back cannot repeat a notice", async () => {
  const { claim, enable } = await setup();
  await enable(true);
  vi.setSystemTime(new Date("2026-04-04T14:30Z"));
  expect(await claim("2026-03-29")).toBe(true);
  expect(await claim("2026-04-05", 600)).toBe(true);
  expect(await claim("2026-03-29", -480)).toBe(false);
  vi.setSystemTime(new Date("2026-07-01T12:00Z"));
  expect(await claim("2026-04-05")).toBe(false);
  vi.setSystemTime(new Date("2026-12-24T14:30Z"));
  expect(await claim("2026-11-29")).toBe(true);
  await enable(false);
  expect(await claim("2026-12-25", 600)).toBe(false);
  await enable(true);
  expect(await claim("2026-12-25", 600)).toBe(true);
});
