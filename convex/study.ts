import { requireWritingConsent, requireWriteVersion, privateNote, validateStudy } from "./privateFields";
import { authorizeProfileAccess } from "./profileAccess";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { assertProfileCanWrite, enforceRecentLimit } from "./security";
import { journalDay, recordJournalChange, adjustStudyTotals, recordStudyActivity } from "./statisticsModel";
import { ConvexError, v } from "convex/values";
import { paginationOptsValidator, paginationResultValidator } from "convex/server";
import { assertStudySize } from "../data/journalFormat";
import { draftRevision } from "../data/draftRevision";

// Accept old request shapes only to return an actionable update error.
function checkDraft(expected: string | undefined, draft: Doc<"drafts"> | null) {
  if (!expected) throw new ConvexError("Update the app before saving. Keep this tab open and copy your writing first.");
  if (expected !== draftRevision(draft)) throw new ConvexError("DRAFT_CONFLICT");
}

function checkStudySize(row: Record<string, unknown>) {
  try { assertStudySize(row); }
  catch { throw new ConvexError("STUDY_TOO_LARGE"); }
}

const passageMarkup = v.object({
  key: v.string(),
  kind: v.union(v.literal("notice"), v.literal("question"), v.literal("truth"), v.literal("apply")),
  label: v.string(),
  note: v.optional(v.string()),
  reference: v.string(),
  verse: v.number()
});
const studyMethodState = v.object({
  focusText: v.optional(v.string()),
  focusVerseKeys: v.optional(v.array(v.string())),
  evidenceVerseKeys: v.optional(v.array(v.string())),
  reviewReadActionTomorrow: v.optional(v.boolean())
});
const reviewPreset = v.union(v.literal("tomorrow"), v.literal("three-days"), v.literal("next-week"), v.literal("next-month"));
const USERNAME_AUTH_DOMAIN = "username.biblestudytutor.local";
const LOCAL_LAST_SEEN_WRITE_INTERVAL_MS = 24 * 60 * 60 * 1000;

function usernameFromCredential(value?: string) {
  const email = (value || "").trim().toLowerCase();
  if (!email.endsWith(`@${USERNAME_AUTH_DOMAIN}`)) return "";
  return email.slice(0, -1 * (`@${USERNAME_AUTH_DOMAIN}`).length);
}

function isUsernameCredential(value?: string) {
  return !!usernameFromCredential(value);
}

async function deviceProfile(ctx: MutationCtx, key: string) {
  const lookup = (value: string) => ctx.db.query("profiles")
    .withIndex("by_client_key", q => q.eq("clientKey", value)).first();
  // Older devices used the raw credential.
  return (await lookup(`local:${key}`)) ?? await lookup(key);
}

async function touchGuest(ctx: MutationCtx, profile: Doc<"profiles">, now: number) {
  if (!profile.lastSeenAt || now - profile.lastSeenAt >= LOCAL_LAST_SEEN_WRITE_INTERVAL_MS) {
    await ctx.db.patch(profile._id, { lastSeenAt: now });
  }
  return profile._id;
}

export const restoreGuest = mutation({
  args: { clientKey: v.string() },
  returns: v.union(v.id("profiles"), v.null()),
  handler: async (ctx, args) => {
    const key = clampText(args.clientKey, 200);
    if (!key || await getAuthUserId(ctx)) return null;
    const profile = await deviceProfile(ctx, key);
    return !profile || profile.authUserId ? null : touchGuest(ctx, profile, Date.now());
  }
});

export const ensureProfile = mutation({
  args: {
    // Older clients omit intent. New clients must explicitly request a first guest save.
    intent: v.optional(v.union(v.literal("account"), v.literal("createGuest"))),
    clientKey: v.optional(v.string()),
    displayName: v.optional(v.string())
  },
  returns: v.id("profiles"),
  handler: async (ctx, args) => {
    const authUserId = await getAuthUserId(ctx);
    if (args.intent === "account" && !authUserId) throw new Error("Sign in again to access this account.");
    if (authUserId && args.intent === "createGuest") throw new Error("Session changed during guest save.");
    const now = Date.now();

    const authUser = authUserId ? await ctx.db.get(authUserId) : null;
    const authAccounts = authUserId
      ? await ctx.db
          .query("authAccounts")
          .withIndex("userIdAndProvider", (q) => q.eq("userId", authUserId).eq("provider", "password"))
          .collect()
      : [];
    const passwordCredential = authAccounts[0]?.providerAccountId;
    const authUsername = usernameFromCredential(passwordCredential || authUser?.email);
    const authLoginKind = authUsername ? "username" : authUserId ? (authAccounts[0] ? "email" : "oauth") : undefined;
    // Existing email accounts start their grace period on their first authenticated
    // visit after this rollout. New email accounts verify before signing in.
    if (authUserId && authUser && authLoginKind === "email" &&
        !authAccounts[0]?.emailVerified && !authUser.emailVerificationTime &&
        !authUser.emailVerificationRequiredAt && !authUser.emailVerificationGraceStartedAt) {
      await ctx.db.patch(authUserId, { emailVerificationGraceStartedAt: now });
    }
    const authProfileName = clampText(authUser?.name || authUser?.email || "", 80);
    const profileName = clampText(args.displayName || authProfileName, 80) || "Bible student";

    if (authUserId) {
      const authenticatedProfile = await ctx.db
        .query("profiles")
        .withIndex("by_auth_user_id", (q) => q.eq("authUserId", authUserId))
        .first();

      if (authenticatedProfile) {
        const profilePatch: {
          displayName?: string;
          username?: string;
          normalizedUsername?: string;
          accountLoginKind?: "email" | "username" | "oauth";
          updatedAt?: number;
        } = {};
        if (profileName && profileName !== "Bible student" && authenticatedProfile.displayName === "Bible student") {
          profilePatch.displayName = profileName;
        }
        if (authUsername && !authenticatedProfile.normalizedUsername) {
          profilePatch.username = authUsername;
          profilePatch.normalizedUsername = authUsername;
        }
        if (authLoginKind && !authenticatedProfile.accountLoginKind) profilePatch.accountLoginKind = authLoginKind;
        if (Object.keys(profilePatch).length > 0) {
          profilePatch.updatedAt = now;
          await ctx.db.patch(authenticatedProfile._id, profilePatch);
        }

        return authenticatedProfile._id;
      }
    }

    const clientKey = clampText(args.clientKey || "", 200);
    if (!authUserId && !clientKey) throw new Error("Device credential required");
    const localClientKey = clientKey ? `local:${clientKey}` : "";
    const existingDeviceProfile = clientKey ? await deviceProfile(ctx, clientKey) : null;
    if (existingDeviceProfile) {
      if (authUserId) {
        if (!existingDeviceProfile.authUserId) {
          const profilePatch: {
            authUserId: Id<"users">;
            recommendJournalSetup: true;
            journalSignupDay: string;
            clientKey: string;
            updatedAt: number;
            displayName?: string;
            username?: string;
            normalizedUsername?: string;
            accountLoginKind?: "email" | "username" | "oauth";
          } = {
            authUserId,
            recommendJournalSetup: true,
            journalSignupDay: journalDay(now),
            clientKey: `auth:${authUserId}`,
            updatedAt: now
          };
          if (authProfileName && existingDeviceProfile.displayName === "Bible student") {
            profilePatch.displayName = authProfileName;
          }
          if (authUsername) {
            profilePatch.username = authUsername;
            profilePatch.normalizedUsername = authUsername;
          }
          if (authLoginKind) profilePatch.accountLoginKind = authLoginKind;
          await ctx.db.patch(existingDeviceProfile._id, profilePatch);
          await recordJournalChange(ctx, "signup");
          await maybeNotifyFirstNonAdminRegistration(ctx, {
            profileId: existingDeviceProfile._id,
            email: authUser?.email,
            name: profilePatch.displayName || existingDeviceProfile.displayName,
            now
          });
          return existingDeviceProfile._id;
        }

        if (existingDeviceProfile.authUserId === authUserId) return existingDeviceProfile._id;
      } else if (!existingDeviceProfile.authUserId) {
        return touchGuest(ctx, existingDeviceProfile, now);
      }
    }

    if (authUserId) await recordJournalChange(ctx, "signup");
    const profileId = await ctx.db.insert("profiles", {
      journalSignupDay: authUserId ? journalDay(now) : undefined,
      authUserId: authUserId || undefined,
      recommendJournalSetup: authUserId ? true : undefined,
      clientKey: authUserId ? `auth:${authUserId}` : localClientKey || clientKey || `guest:${now}`,
      displayName: profileName,
      username: authUsername || undefined,
      normalizedUsername: authUsername || undefined,
      accountLoginKind: authLoginKind,
      createdAt: now,
      updatedAt: now,
      lastSeenAt: authUserId ? undefined : now
    });
    await maybeNotifyFirstNonAdminRegistration(ctx, {
      profileId,
      email: authUser?.email,
      name: profileName,
      now
    });
    return profileId;
  }
});

export const saveSession = mutation({
  args: {
    expectedDraft: v.optional(v.string()),
    journalVersion: v.optional(v.literal(1)),
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    passage: v.string(),
    methodId: v.string(),
    methodName: v.string(),
    shareNote: v.optional(v.string()),
    skippedStepTitles: v.optional(v.array(v.string())),
    skippedStepIds: v.optional(v.array(v.string())),
    methodState: v.optional(studyMethodState),
    passageMarkups: v.optional(v.array(passageMarkup)),
    minutes: v.number(),
    localDayKey: v.optional(v.string()),
    coachingMoments: v.optional(
      v.array(
        v.object({
          stepTitle: v.string(),
          encouragement: v.string(),
          textGrounding: v.string(),
          nextRevision: v.string()
        })
      )
    ),
    sealedStudy: v.optional(v.string()),
    answers: v.array(
      v.object({
        stepId: v.optional(v.string()),
        stepTitle: v.string(),
        answer: v.string()
      })
    )
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    requireWriteVersion(profile, args.journalVersion);
    requireWritingConsent(profile);
    assertProfileCanWrite(profile);
    if (profile.journalCheck) await ctx.db.patch(profile._id, { journalCheck: undefined });
    const recentSessions = await ctx.db
      .query("sessions")
      .withIndex("by_profile_completed", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(30);
    await enforceRecentLimit(ctx, args.profileId, recentSessions, "completedAt", { max: 30, windowMs: 60 * 60 * 1000, label: "Completed study" });
    const cleaned = {
      profileId: args.profileId,
      passage: clampText(args.passage, 160),
      methodId: clampText(args.methodId, 80),
      methodName: clampText(args.methodName, 120),
      shareNote: clampOptionalText(args.shareNote, 1200),
      skippedStepTitles: cleanStepTitles(args.skippedStepTitles),
      skippedStepIds: cleanStepIds(args.skippedStepIds),
      methodState: cleanStudyMethodState(args.methodState),
      passageMarkups: cleanPassageMarkups(args.passageMarkups),
      minutes: clampNumber(args.minutes, 0, 600),
      coachingMoments: cleanCoachingMoments(args.coachingMoments),
      sealedStudy: validateStudy(!!profile.journalVerifier, args),
      privateVersion: profile.journalVerifier ? 1 as const : undefined,
      answers: cleanAnswers(args.answers)
    };
    checkStudySize(cleaned);
    // In encrypted mode validateStudy checks the envelope. Only the device
    // can verify that the original contains a written response.
    if (!profile.journalVerifier) {
      if (!cleaned.answers.some((item) => item.answer.trim().length > 0)) {
        throw new Error("Complete at least one written response before saving this study.");
      }
    }

    const completedAt = Date.now();
    const sessionId = await ctx.db.insert("sessions", {
      ...cleaned,
      completedAt
    });
    await recordStudyActivity(ctx, {
      profileId: args.profileId,
      timestamp: completedAt,
      localDayKey: args.localDayKey,
      increments: { studiesCompleted: 1 },
      sessionDelta: 1,
      minuteDelta: cleaned.minutes
    });

    const draft = await ctx.db
      .query("drafts")
      .withIndex("by_profile_passage_method", (q) =>
        q.eq("profileId", args.profileId).eq("passage", cleaned.passage).eq("methodId", cleaned.methodId)
      )
      .first();

    checkDraft(args.expectedDraft, draft);
    if (draft) await ctx.db.delete(draft._id);

    return sessionId;
  }
});

export const saveDraft = mutation({
  args: {
    expectedDraft: v.optional(v.string()),
    journalVersion: v.optional(v.literal(1)),
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    passage: v.string(),
    passageReference: v.optional(v.string()),
    passageText: v.optional(v.string()),
    translationName: v.optional(v.string()),
    passageMarkups: v.optional(v.array(passageMarkup)),
    methodId: v.string(),
    methodName: v.string(),
    shareNote: v.optional(v.string()),
    skippedStepTitles: v.optional(v.array(v.string())),
    skippedStepIds: v.optional(v.array(v.string())),
    methodState: v.optional(studyMethodState),
    stepIndex: v.number(),
    sealedStudy: v.optional(v.string()),
    answers: v.array(
      v.object({
        stepId: v.optional(v.string()),
        stepTitle: v.string(),
        answer: v.string()
      })
    )
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    requireWriteVersion(profile, args.journalVersion);
    requireWritingConsent(profile);
    assertProfileCanWrite(profile);
    if (profile.journalCheck) await ctx.db.patch(profile._id, { journalCheck: undefined });
    const recentDrafts = await ctx.db
      .query("drafts")
      .withIndex("by_profile_updated", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(180);
    await enforceRecentLimit(ctx, args.profileId, recentDrafts, "updatedAt", { max: 180, windowMs: 60 * 60 * 1000, label: "Draft save" });
    const cleaned = {
      profileId: args.profileId,
      passage: clampText(args.passage, 160),
      passageReference: clampOptionalText(args.passageReference, 160),
      passageText: clampOptionalText(args.passageText, 30000),
      translationName: clampOptionalText(args.translationName, 120),
      passageMarkups: cleanPassageMarkups(args.passageMarkups),
      methodId: clampText(args.methodId, 80),
      methodName: clampText(args.methodName, 120),
      shareNote: clampOptionalText(args.shareNote, 1200),
      skippedStepTitles: cleanStepTitles(args.skippedStepTitles),
      skippedStepIds: cleanStepIds(args.skippedStepIds),
      methodState: cleanStudyMethodState(args.methodState),
      stepIndex: clampNumber(args.stepIndex, 0, 20),
      sealedStudy: validateStudy(!!profile.journalVerifier, args),
      privateVersion: profile.journalVerifier ? 1 as const : undefined,
      answers: cleanAnswers(args.answers)
    };

    const existing = await ctx.db
      .query("drafts")
      .withIndex("by_profile_passage_method", (q) =>
        q.eq("profileId", args.profileId).eq("passage", cleaned.passage).eq("methodId", cleaned.methodId)
      )
      .first();
    checkDraft(args.expectedDraft, existing);
    checkStudySize(cleaned);
    const now = Math.max(Date.now(), (existing?.updatedAt ?? 0) + 1);
    const result = (id: Id<"drafts">) => ({ id, revision: draftRevision({ _id: id, updatedAt: now }) });

    if (existing) {
      await ctx.db.patch(existing._id, {
        passageReference: cleaned.passageReference,
        passageText: cleaned.passageText,
        translationName: cleaned.translationName,
        passageMarkups: cleaned.passageMarkups,
        methodName: cleaned.methodName,
        shareNote: cleaned.shareNote,
        skippedStepTitles: cleaned.skippedStepTitles,
        skippedStepIds: cleaned.skippedStepIds,
        methodState: cleaned.methodState,
        stepIndex: cleaned.stepIndex,
        sealedStudy: cleaned.sealedStudy,
        privateVersion: cleaned.privateVersion,
        answers: cleaned.answers,
        updatedAt: now
      });
      return result(existing._id);
    }

    return result(await ctx.db.insert("drafts", {
      ...cleaned,
      createdAt: now,
      updatedAt: now
    }));
  }
});

export const draftForPassage = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    passage: v.string(),
    methodId: v.string()
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    return await ctx.db
      .query("drafts")
      .withIndex("by_profile_passage_method", (q) =>
        q.eq("profileId", args.profileId).eq("passage", args.passage).eq("methodId", args.methodId)
      )
      .first();
  }
});

export const recentDrafts = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    limit: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const limit = clampNumber(args.limit ?? 12, 1, 50);

    return await ctx.db
      .query("drafts")
      .withIndex("by_profile_updated", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(limit);
  }
});

export const deleteDraft = mutation({
  args: {
    expectedDraft: v.optional(v.string()),
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    draftId: v.id("drafts")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    const draft = await ctx.db.get(args.draftId);
    if (!draft || draft.profileId !== args.profileId) return false;

    checkDraft(args.expectedDraft, draft);
    await ctx.db.delete(args.draftId);
    return true;
  }
});

export const deleteSession = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    sessionId: v.id("sessions")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.profileId !== args.profileId) return false;

    await ctx.db.delete(args.sessionId);
    await adjustStudyTotals(ctx, args.profileId, { sessionDelta: -1, minuteDelta: -session.minutes });
    return true;
  }
});

export const scheduleStudyReview = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    sessionId: v.id("sessions"),
    preset: v.optional(reviewPreset),
    customDays: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.profileId !== args.profileId) throw new Error("Study not found");

    const reviewAt = args.customDays ? customReviewTimestamp(args.customDays) : reviewTimestamp(args.preset || "next-week");
    await ctx.db.patch(args.sessionId, {
      reviewStatus: "scheduled",
      reviewAt,
      reviewedAt: undefined,
      reviewNote: undefined
    });
    return reviewAt;
  }
});

export const removeStudyReview = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    sessionId: v.id("sessions")
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.profileId !== args.profileId) throw new Error("Study not found");

    await ctx.db.patch(args.sessionId, {
      reviewStatus: undefined,
      reviewAt: undefined,
      reviewedAt: undefined,
      reviewNote: undefined
    });
    return true;
  }
});

export const completeStudyReview = mutation({
  args: {
    journalVersion: v.optional(v.literal(1)),
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    sessionId: v.id("sessions"),
    reviewNote: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    requireWriteVersion(profile, args.journalVersion);
    if (args.reviewNote) requireWritingConsent(profile);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.profileId !== args.profileId) throw new Error("Study not found");

    await ctx.db.patch(args.sessionId, {
      reviewStatus: "reviewed",
      reviewedAt: Date.now(),
      reviewNote: privateNote(!!profile.journalVerifier, args.reviewNote, 2000)
    });
    return true;
  }
});

export const recentSessions = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    limit: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const limit = clampNumber(args.limit ?? 20, 1, 50);

    return await ctx.db
      .query("sessions")
      .withIndex("by_profile_completed", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(limit);
  }
});

export const dueStudyReviews = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    now: v.optional(v.number()),
    limit: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const limit = clampNumber(args.limit ?? 10, 1, 50);

    return await ctx.db
      .query("sessions")
      .withIndex("by_profile_review_status_and_review_at", (q) =>
        q.eq("profileId", args.profileId).eq("reviewStatus", "scheduled").lte("reviewAt", args.now ?? 0)
      )
      .order("asc")
      .take(limit);
  }
});

export const stats = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    now: v.optional(v.number()),
    timezoneOffsetMinutes: v.optional(v.number())
  },
  returns: v.object({
    sessionCount: v.number(),
    minutes: v.number(),
    currentStreak: v.number(),
    bestStreak: v.number(),
    migrationStatus: v.union(v.literal("pending"), v.literal("backfilling"), v.literal("ready")),
    weeklyRhythm: v.object({
      activeDays: v.number(),
      planReadingsCompleted: v.number(),
      chaptersRead: v.number(),
      studiesCompleted: v.number(),
      memoryReviews: v.number(),
      memoryMeditations: v.number(),
      memorySaved: v.number(),
      worksheetsPrinted: v.number(),
      memoryCardsPrinted: v.number(),
      encouragementsShared: v.number(),
      bookmarksSaved: v.number(),
      strongestArea: v.string()
    }),
    rhythmGrace: v.union(v.null(), v.object({
      missedDate: v.string(),
      latestActivityDate: v.string(),
      graceDates: v.array(v.string())
    }))
  }),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const [aggregate, dailyRows] = await Promise.all([
      ctx.db.query("studyStats").withIndex("by_profile", (q) => q.eq("profileId", args.profileId)).unique(),
      ctx.db.query("studyDailyStats").withIndex("by_profile_and_day_key", (q) => q.eq("profileId", args.profileId)).order("desc").take(400)
    ]);
    const dates = dailyRows.map((row) => row.dayKey).sort();
    const rhythm = currentStreak(dates, args.timezoneOffsetMinutes ?? 0, args.now ?? 0);
    // The daily query is intentionally bounded. When every returned day belongs
    // to the current run, the aggregate preserves the part before that window.
    const currentRhythm = dailyRows.length === 400 && rhythm.current === 400 && aggregate?.lastActiveDayKey === rhythm.latestActivityDate
      ? Math.max(rhythm.current, aggregate?.currentStreak ?? 0)
      : rhythm.current;
    const weeklyRhythm = buildIncrementalWeeklyRhythmSummary(dailyRows, args.timezoneOffsetMinutes ?? 0, args.now ?? 0);

    return {
      sessionCount: aggregate?.sessionCount ?? 0,
      minutes: aggregate?.minutes ?? 0,
      currentStreak: currentRhythm,
      bestStreak: Math.max(aggregate?.bestStreak ?? 0, bestStreak(dates), currentRhythm),
      migrationStatus: aggregate?.migrationStatus ?? "pending",
      weeklyRhythm,
      rhythmGrace: rhythm.graceUsed
        ? {
            missedDate: rhythm.missedDate,
            latestActivityDate: rhythm.latestActivityDate,
            graceDates: rhythm.graceDates
          }
        : null
    };
  }
});

function buildIncrementalWeeklyRhythmSummary(
  rows: Array<{
    dayKey: string;
    studiesCompleted: number;
    planReadingsCompleted: number;
    planReadingsOpened: number;
    chaptersRead: number;
    bibleSearches: number;
    memoryReviews: number;
    memoryMeditations: number;
    memorySaved: number;
    worksheetsPrinted: number;
    memoryCardsPrinted: number;
    encouragementsShared: number;
    bookmarksSaved: number;
  }>,
  timezoneOffsetMinutes: number,
  now: number
) {
  const today = dayKey(now, timezoneOffsetMinutes);
  const weekStart = addDaysToDateKey(today, -6);
  const week = rows.filter((row) => row.dayKey >= weekStart && row.dayKey <= today);
  const total = (key: Exclude<keyof (typeof rows)[number], "dayKey">) => week.reduce((sum, row) => sum + row[key], 0);
  const planReadingsCompleted = total("planReadingsCompleted");
  const chaptersRead = total("chaptersRead");
  const studiesCompleted = total("studiesCompleted");
  const memoryReviews = total("memoryReviews");
  const memoryMeditations = total("memoryMeditations");
  const memorySaved = total("memorySaved");
  const worksheetsPrinted = total("worksheetsPrinted");
  const memoryCardsPrinted = total("memoryCardsPrinted");
  const encouragementsShared = total("encouragementsShared");
  const bookmarksSaved = total("bookmarksSaved");
  const areaScores = [
    { area: "Bible reading", score: planReadingsCompleted + total("planReadingsOpened") + chaptersRead + total("bibleSearches") },
    { area: "Memory", score: memoryReviews + memoryMeditations + memorySaved + memoryCardsPrinted },
    { area: "Guided study", score: studiesCompleted + worksheetsPrinted },
    { area: "Encouragement", score: encouragementsShared + bookmarksSaved }
  ].sort((left, right) => right.score - left.score);
  return {
    activeDays: week.length,
    planReadingsCompleted,
    chaptersRead,
    studiesCompleted,
    memoryReviews,
    memoryMeditations,
    memorySaved,
    worksheetsPrinted,
    memoryCardsPrinted,
    encouragementsShared,
    bookmarksSaved,
    strongestArea: areaScores[0]?.score ? areaScores[0].area : ""
  };
}



async function maybeNotifyFirstNonAdminRegistration(
  ctx: MutationCtx,
  args: { profileId: Id<"profiles">; email?: string; name?: string; now: number }
) {
  if (!args.email || isUsernameCredential(args.email) || isAdminEmail(args.email)) return;

  const notificationKey = "first-non-admin-registration";
  const existingNotification = await ctx.db
    .query("adminNotificationState")
    .withIndex("by_key", (q) => q.eq("key", notificationKey))
    .first();
  if (existingNotification) return;

  const profiles = await ctx.db.query("profiles").collect();
  let nonAdminSignedInCount = 0;

  for (const profile of profiles) {
    if (!profile.authUserId) continue;
    const user = await ctx.db.get(profile.authUserId);
    if (user?.email && !isUsernameCredential(user.email) && !isAdminEmail(user.email)) nonAdminSignedInCount += 1;
  }

  if (nonAdminSignedInCount !== 1) return;

  await ctx.db.insert("adminNotificationState", {
    key: notificationKey,
    profileId: args.profileId,
    email: args.email,
    name: args.name,
    triggeredAt: args.now
  });

  await ctx.scheduler.runAfter(0, internal.adminNotifications.sendFirstUserRegisteredEmail, {
    email: args.email,
    name: args.name,
    profileId: args.profileId,
    registeredAt: args.now
  });
}

function isAdminEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}

function clampText(value: string | undefined, maxLength: number) {
  return (value || "").trim().slice(0, maxLength);
}

function clampOptionalText(value: string | undefined, maxLength: number) {
  const cleaned = clampText(value, maxLength);
  return cleaned || undefined;
}

function clampNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function cleanAnswers(answers: { stepId?: string; stepTitle: string; answer: string }[]) {
  if (answers.length > 20) throw new ConvexError("STUDY_TOO_LARGE");
  return answers.map((item) => ({
    stepId: clampOptionalText(item.stepId, 80),
    stepTitle: clampText(item.stepTitle, 120),
    answer: item.answer
  }));
}

function cleanStepIds(stepIds: string[] | undefined) {
  if (!stepIds?.length) return undefined;
  const cleaned = Array.from(new Set(stepIds.map((id) => clampText(id, 80)).filter(Boolean))).slice(0, 20);
  return cleaned.length ? cleaned : undefined;
}

function cleanStepTitles(stepTitles: string[] | undefined) {
  if (!stepTitles?.length) return undefined;
  const cleaned = Array.from(new Set(stepTitles.map((title) => clampText(title, 120)).filter(Boolean))).slice(0, 20);
  return cleaned.length ? cleaned : undefined;
}

function cleanStudyMethodState(state: {
  focusText?: string;
  focusVerseKeys?: string[];
  evidenceVerseKeys?: string[];
  reviewReadActionTomorrow?: boolean;
} | undefined) {
  if (!state) return undefined;
  const focusText = clampOptionalText(state.focusText, 1200);
  const cleanVerseKeys = (keys: string[] | undefined) => {
    const cleaned = Array.from(new Set((keys || []).map((key) => clampText(key, 120)).filter(Boolean))).slice(0, 40);
    return cleaned.length ? cleaned : undefined;
  };
  const focusVerseKeys = cleanVerseKeys(state.focusVerseKeys);
  const evidenceVerseKeys = cleanVerseKeys(state.evidenceVerseKeys);
  const reviewReadActionTomorrow = state.reviewReadActionTomorrow || undefined;
  if (!focusText && !focusVerseKeys && !evidenceVerseKeys && !reviewReadActionTomorrow) return undefined;
  return { focusText, focusVerseKeys, evidenceVerseKeys, reviewReadActionTomorrow };
}

function cleanCoachingMoments(
  moments: { stepTitle: string; encouragement: string; textGrounding: string; nextRevision: string }[] | undefined
) {
  return moments?.slice(0, 20).map((item) => ({
    stepTitle: clampText(item.stepTitle, 120),
    encouragement: clampText(item.encouragement, 500),
    textGrounding: clampText(item.textGrounding, 500),
    nextRevision: clampText(item.nextRevision, 500)
  }));
}

function cleanPassageMarkups(markups: { key: string; kind: "notice" | "question" | "truth" | "apply"; label: string; note?: string; reference: string; verse: number }[] | undefined) {
  return markups?.slice(0, 300).map((item) => ({
    key: clampText(item.key, 120),
    kind: item.kind,
    label: clampText(item.label, 80),
    note: clampOptionalText(item.note, 1000),
    reference: clampText(item.reference, 160),
    verse: clampNumber(item.verse, 0, 200)
  }));
}

function dayKey(value: number, timezoneOffsetMinutes = 0) {
  return new Date(value - timezoneOffsetMinutes * 60 * 1000).toISOString().slice(0, 10);
}

function reviewTimestamp(preset: "tomorrow" | "three-days" | "next-week" | "next-month") {
  const days =
    preset === "tomorrow"
      ? 1
      : preset === "three-days"
        ? 3
        : preset === "next-week"
          ? 7
          : 30;
  return Date.now() + days * 24 * 60 * 60 * 1000;
}

function customReviewTimestamp(daysFromNow: number) {
  const days = Math.floor(daysFromNow);
  if (!Number.isFinite(days) || days < 1 || days > 365) throw new Error("Choose 1 to 365 days");
  return Date.now() + days * 24 * 60 * 60 * 1000;
}

function currentStreak(dates: string[], timezoneOffsetMinutes = 0, now = 0) {
  const minimumDaysBetweenGrace = 14;
  const today = dayKey(now, timezoneOffsetMinutes);
  const activeDays = [...new Set(dates.filter((date) => date <= today))].sort();
  const latestActiveDay = activeDays[activeDays.length - 1];
  if (!latestActiveDay) return { current: 0, graceUsed: false, missedDate: "", latestActivityDate: "", graceDates: [] as string[] };

  const daysSinceLatestActivity = daysBetweenDateKeys(latestActiveDay, today);
  if (daysSinceLatestActivity > 2) return { current: 0, graceUsed: false, missedDate: "", latestActivityDate: latestActiveDay, graceDates: [] as string[] };

  let count = 1;
  let lastGraceDate = "";
  let graceDates: string[] = [];
  // Allocate grace days from oldest to newest. A recent grace day cannot be
  // replaced by a newer one simply because the newer day is closer to today.
  for (let index = 1; index < activeDays.length; index += 1) {
    const previousActiveDay = activeDays[index - 1];
    const activeDay = activeDays[index];
    const gap = daysBetweenDateKeys(previousActiveDay, activeDay);
    if (gap === 1) {
      count += 1;
    } else if (gap === 2 &&
      (!lastGraceDate || daysBetweenDateKeys(lastGraceDate, addDaysToDateKey(previousActiveDay, 1)) >= minimumDaysBetweenGrace)) {
      const graceDate = addDaysToDateKey(previousActiveDay, 1);
      lastGraceDate = graceDate;
      graceDates.unshift(graceDate);
      count += 1;
    } else {
      count = 1;
      graceDates = [];
    }
  }

  if (daysSinceLatestActivity === 2) {
    const missedDay = addDaysToDateKey(latestActiveDay, 1);
    if (lastGraceDate && daysBetweenDateKeys(lastGraceDate, missedDay) < minimumDaysBetweenGrace) {
      count = 0;
      graceDates = [];
    } else {
      graceDates.unshift(missedDay);
    }
  }

  return {
    current: count,
    graceUsed: graceDates.length > 0,
    missedDate: graceDates[0] ?? "",
    latestActivityDate: latestActiveDay,
    graceDates
  };
}

function addDaysToDateKey(dateKeyValue: string, days: number) {
  const date = new Date(`${dateKeyValue}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysBetweenDateKeys(startDateKey: string, endDateKey: string) {
  const start = Date.parse(`${startDateKey}T00:00:00.000Z`);
  const end = Date.parse(`${endDateKey}T00:00:00.000Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return Number.POSITIVE_INFINITY;
  return Math.round((end - start) / 86400000);
}

function bestStreak(dates: string[]) {
  if (dates.length === 0) return 0;
  let best = 1;
  let active = 1;

  for (let index = 1; index < dates.length; index += 1) {
    const previous = new Date(dates[index - 1]);
    previous.setDate(previous.getDate() + 1);

    if (dayKey(previous.getTime()) === dates[index]) {
      active += 1;
      best = Math.max(best, active);
    } else {
      active = 1;
    }
  }

  return best;
}

function countsTowardScriptureRhythm(eventType: string) {
  return [
    "bible_reading_plan_day_completed",
    "bible_reading_plan_opened",
    "bible_reading_plan_studied",
    "bible_search",
    "bookmark_saved",
    "chapter_read",
    "checkin_saved",
    "memory_cards_doc_downloaded",
    "memory_cards_printed",
    "memory_saved",
    "study_completed",
    "study_insight_posted",
    "worksheet_printed"
  ].includes(eventType);
}

type RhythmSession = { completedAt: number };
type RhythmCheckin = { createdAt: number };
type RhythmMemoryVerse = { createdAt: number; lastReviewedAt?: number };
type RhythmMemoryHistoryEvent = { event: string; createdAt: number };
type RhythmUsageEvent = { eventType: string; createdAt: number };

function buildWeeklyRhythmSummary(args: {
  sessions: RhythmSession[];
  checkins: RhythmCheckin[];
  memoryVerses: RhythmMemoryVerse[];
  memoryHistory: RhythmMemoryHistoryEvent[];
  usageEvents: RhythmUsageEvent[];
  activeDates: string[];
  timezoneOffsetMinutes: number;
}) {
  const today = dayKey(Date.now(), args.timezoneOffsetMinutes);
  const weekStart = addDaysToDateKey(today, -6);
  const inCurrentWeek = (timestamp: number) => {
    const date = dayKey(timestamp, args.timezoneOffsetMinutes);
    return date >= weekStart && date <= today;
  };
  const activeDays = args.activeDates.filter((date) => date >= weekStart && date <= today).length;
  const eventCount = (...eventTypes: string[]) =>
    args.usageEvents.filter((event) => eventTypes.includes(event.eventType) && inCurrentWeek(event.createdAt)).length;
  const memoryReviewsFromHistory = args.memoryHistory.filter((event) => event.event === "reviewed" && inCurrentWeek(event.createdAt)).length;
  const memoryReviews =
    memoryReviewsFromHistory ||
    args.memoryVerses.filter((verse) => isNumber(verse.lastReviewedAt) && inCurrentWeek(verse.lastReviewedAt)).length;
  const memoryMeditations = args.memoryHistory.filter((event) => event.event === "meditated" && inCurrentWeek(event.createdAt)).length;
  const memorySavedFromHistory = args.memoryHistory.filter((event) => event.event === "added" && inCurrentWeek(event.createdAt)).length;
  const memorySaved = memorySavedFromHistory || eventCount("memory_saved");
  const planReadingsCompleted = eventCount("bible_reading_plan_day_completed");
  const planReadingsOpened = eventCount("bible_reading_plan_opened");
  const chaptersRead = eventCount("chapter_read");
  const bibleSearches = eventCount("bible_search");
  const studiesCompleted = args.sessions.filter((session) => inCurrentWeek(session.completedAt)).length;
  const worksheetsPrinted = eventCount("worksheet_printed");
  const memoryCardsPrinted = eventCount("memory_cards_printed", "memory_cards_doc_downloaded");
  const encouragementsShared = args.checkins.filter((checkin) => inCurrentWeek(checkin.createdAt)).length + eventCount("study_insight_posted");
  const bookmarksSaved = eventCount("bookmark_saved");
  const areaScores = [
    { area: "Bible reading", score: planReadingsCompleted + planReadingsOpened + chaptersRead + bibleSearches },
    { area: "Memory", score: memoryReviews + memoryMeditations + memorySaved + memoryCardsPrinted },
    { area: "Guided study", score: studiesCompleted + worksheetsPrinted },
    { area: "Encouragement", score: encouragementsShared + bookmarksSaved }
  ].sort((left, right) => right.score - left.score);
  const strongestArea = areaScores[0]?.score ? areaScores[0].area : "";

  return {
    activeDays,
    planReadingsCompleted,
    chaptersRead,
    studiesCompleted,
    memoryReviews,
    memoryMeditations,
    memorySaved,
    worksheetsPrinted,
    memoryCardsPrinted,
    encouragementsShared,
    bookmarksSaved,
    strongestArea
  };
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// Keep archive state separate from revision timestamps, study totals and review dates.
// Missing flags are active, including every record created before Journal archiving.
export const setJournalArchived = mutation({
  args: {
    profileId: v.id("profiles"),
    clientKey: v.optional(v.string()),
    entryId: v.union(v.id("sessions"), v.id("drafts"), v.id("checkins"), v.id("personalEntries"), v.id("communityPosts")),
    archived: v.boolean()
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const row = await ctx.db.get(args.entryId);
    if (!row || row.profileId !== args.profileId || ("checkinId" in row && row.checkinId)) {
      throw new ConvexError("Journal entry unavailable.");
    }
    if (!!row.journalArchived !== args.archived) {
      await ctx.db.patch(args.entryId, { journalArchived: args.archived ? true : undefined });
    }
    return null;
  }
});

export const journalPage = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    source: v.union(v.literal("sessions"), v.literal("drafts"), v.literal("checkins"), v.literal("personalEntries"), v.literal("communityPosts")),
    archived: v.boolean(),
    paginationOpts: paginationOptsValidator
  },
  returns: paginationResultValidator(v.any()),
  handler: async (ctx, { profileId, clientKey, archived, source, paginationOpts }) => {
    const profile = await authorizeProfileAccess(ctx, profileId, clientKey);
    const flag = archived ? true : undefined;
    if (source === "sessions") {
      return ctx.db.query("sessions").withIndex("by_profileId_and_journalArchived_and_completedAt",
        q => q.eq("profileId", profileId).eq("journalArchived", flag)).order("desc").paginate(paginationOpts);
    }
    if (source === "drafts") {
      return ctx.db.query("drafts").withIndex("by_profileId_and_journalArchived_and_updatedAt",
        q => q.eq("profileId", profileId).eq("journalArchived", flag)).order("desc").paginate(paginationOpts);
    }
    assertProfileCanWrite(profile);
    if (source === "personalEntries") {
      return ctx.db.query("personalEntries").withIndex("by_profileId_and_journalArchived_and_createdAt",
        q => q.eq("profileId", profileId).eq("journalArchived", flag)).order("desc").paginate(paginationOpts);
    }
    if (source === "checkins") {
      return ctx.db.query("checkins").withIndex("by_profileId_and_journalArchived_and_createdAt",
        q => q.eq("profileId", profileId).eq("journalArchived", flag)).order("desc").paginate(paginationOpts);
    }
    // Shared copies of check-ins are represented by the private original.
    const posts = await ctx.db.query("communityPosts").withIndex("by_profileId_and_journalArchived_and_checkinId_and_createdAt",
      q => q.eq("profileId", profileId).eq("journalArchived", flag).eq("checkinId", undefined)).order("desc").paginate(paginationOpts);
    return { ...posts, page: posts.page.map(post => ({
      _id: post._id, itemType: "communityPost", note: post.note, createdAt: post.createdAt,
      sentAt: post.createdAt, passageReference: post.passageReference, journalArchived: post.journalArchived,
      mood: post.source === "studyInsight" ? "study insight" : "shared post"
    })) };
  }
});
