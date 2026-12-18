import type { FunctionReturnType } from "convex/server";
import type { api } from "../convex/_generated/api";

type Daily = NonNullable<FunctionReturnType<typeof api.insights.journalAdoption>>["rows"][number];
export type JournalPeriod = "7" | "30" | "12m";

export function journalPercent(part: number, total: number) {
  return total ? Math.round(part / total * 1000) / 10 + "%" : "—";
}

// Rows arrive in UTC order. Monthly bars use the last complete snapshot
// available in each month, while changes and signups are summed.
export function journalTrends(rows: Daily[], now: number, period: JournalPeriod) {
  const date = new Date(now);
  const monthly = period === "12m";
  if (monthly) date.setUTCMonth(date.getUTCMonth() - 11, 1);
  else date.setUTCDate(date.getUTCDate() + 1 - Number(period));
  const start = date.toISOString().slice(0, 10);
  const points = new Map<string, Daily>();
  const totals = { activations: 0, deactivations: 0, signups: 0, signupActivations: 0 };
  for (const row of rows) {
    if (row.day < start) continue;
    totals.activations += row.activations;
    totals.deactivations += row.deactivations;
    totals.signups += row.signups;
    totals.signupActivations += row.signupActivations;
    if (row.snapshot) points.set(monthly ? row.day.slice(0, 7) : row.day, row);
  }
  return { points: [...points.values()], totals };
}
