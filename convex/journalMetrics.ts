import { v } from "convex/values";

export const journalCounts = v.object({
  accounts: v.number(), enabled: v.number(), pending: v.number(),
  passwordLinked: v.number(), writingSync: v.number()
});

export const journalDaily = v.object({
  day: v.string(), signups: v.number(), signupActivations: v.number(),
  activations: v.number(), deactivations: v.number(),
  snapshot: v.optional(journalCounts), capturedAt: v.optional(v.number())
});
