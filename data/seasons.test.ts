import { expect, test } from "vitest";
import { seasonCalendar, seasonalDefaults, seasonalPreferences, seasonForDay } from "./seasons";

test.each([
  ["2022-11-26", undefined], ["2022-11-27", "Advent"],
  ["2023-12-02", undefined], ["2023-12-03", "Advent"],
  ["2026-12-24", "Advent"], ["2026-12-25", "Christmas"],
  ["2026-12-31", "Christmas"], ["2027-01-01", undefined],
  ["2026-03-28", undefined], ["2026-03-29", "Holy Week"],
  ["2026-04-04", "Holy Week"], ["2026-04-05", "Easter"],
  ["2026-05-24", "Easter"], ["2026-05-25", undefined]
])("local day %s belongs to %s", (day, label) => {
  expect(seasonForDay(day, seasonalDefaults).season?.label).toBe(label);
});

test.each(["2024-03-31", "2025-04-20", "2027-03-28", "2038-04-25", "2100-03-28"])("Western Easter %s", date => {
  expect(seasonCalendar(Number(date.slice(0, 4))).easter.start).toBe(date);
});

test("profile settings use boolean values only and never accept a preview override", () => {
  const prefs = seasonalPreferences({ seasonalNotifications: "true", seasonalThemes: false, seasonalReadingSuggestions: false });
  expect(seasonForDay("2026-12-25", prefs)).toMatchObject({
    theme: "Standard", reading: false, memory: true, notifications: false
  });
  expect(seasonForDay("2026-12-25", seasonalPreferences({}))).toMatchObject({
    theme: "Christmas", reading: true, memory: true, notifications: false
  });
  const optedIn = seasonalPreferences({ seasonalNotifications: true, seasonalMemorySuggestions: false });
  expect(seasonForDay("2026-12-25", optedIn)).toMatchObject({ notifications: true, memory: false });
  expect(seasonForDay("2026-07-01", optedIn)).toEqual({
    season: undefined, theme: "Standard", reading: false, memory: false, notifications: false
  });
});
