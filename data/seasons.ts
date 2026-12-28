export const seasonalDefaults = {
  seasonalThemes: true,
  seasonalReadingSuggestions: true,
  seasonalMemorySuggestions: true,
  seasonalMemoryPanel: true,
  seasonalNotifications: false
};

export type SeasonalPreferences = typeof seasonalDefaults;
export type SeasonalKey = keyof SeasonalPreferences;
export const seasonalKeys = Object.keys(seasonalDefaults) as SeasonalKey[];

export function seasonalPreferences(source: Partial<Record<SeasonalKey, unknown>>): SeasonalPreferences {
  const result = { ...seasonalDefaults };
  for (const key of seasonalKeys) {
    const value = source[key];
    if (typeof value === "boolean") result[key] = value;
  }
  return result;
}

// Gregorian Easter (Meeus/Jones/Butcher). UTC is only used for civil
// arithmetic. The caller supplies the device's local YYYY-MM-DD.
function easterSunday(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  return Date.UTC(year, 2, 22 + h + l - 7 * m);
}

function dayKey(time: number, offset = 0) {
  return new Date(time + offset * 86400000).toISOString().slice(0, 10);
}

export function seasonCalendar(year: number) {
  const easter = easterSunday(year);
  const christmas = Date.UTC(year, 11, 25);
  const daysSinceSunday = new Date(christmas).getUTCDay() || 7;
  return {
    advent: { id: "advent" as const, label: "Advent", start: dayKey(christmas, -21 - daysSinceSunday), end: dayKey(christmas, -1) },
    christmas: { id: "christmas" as const, label: "Christmas", start: dayKey(christmas), end: dayKey(christmas, 6) },
    holyWeek: { id: "holyWeek" as const, label: "Holy Week", start: dayKey(easter, -7), end: dayKey(easter, -1) },
    easter: { id: "easter" as const, label: "Easter", start: dayKey(easter), end: dayKey(easter, 49) }
  };
}

export type Season = keyof ReturnType<typeof seasonCalendar>;

export function seasonForDay(day: string, preferences: SeasonalPreferences) {
  const calendar = seasonCalendar(Number(day.slice(0, 4)));
  const season = Object.values(calendar).find(({ start, end }) => start <= day && day <= end);
  return {
    season,
    theme: season && preferences.seasonalThemes ? season.label : "Standard",
    reading: !!season && preferences.seasonalReadingSuggestions,
    memory: !!season && preferences.seasonalMemorySuggestions && preferences.seasonalMemoryPanel,
    notifications: !!season && preferences.seasonalNotifications
  };
}

export const seasonalPlanIds = {
  advent: "advent-david-and-luke",
  christmas: "christmas-witnesses",
  holyWeek: "holy-week-mark",
  easter: "easter-witnesses-and-hope"
} as const satisfies Record<Season, string>;

// Keep one date per season so crossing a time zone boundary cannot reset a previous notice.
export function seasonalNoticeKey(id: Season) {
  return "seasonalNoticeSeen_" + id;
}
