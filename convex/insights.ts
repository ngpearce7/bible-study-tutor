import { deletePrayer } from "./community";
import { validCountry } from "../data/country";
import { journalCounts, journalDaily } from "./journalMetrics";
import { journalCounters, journalDay } from "./statisticsModel";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { isAdminUserId } from "./profileAccess";
import { authorizeProfileAccess } from "./profileAccess";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { assertProfileCanWrite, enforceRecentLimit, logSecurityEvent } from "./security";
import { countsTowardStudyRhythm, recordStudyActivity, usageEventIncrements } from "./statisticsModel";
import { v } from "convex/values";
import { paginationOptsValidator, paginationResultValidator } from "convex/server";

const feedbackCategory = v.union(v.literal("bug"), v.literal("confusing"), v.literal("suggestion"), v.literal("encouragement"), v.literal("other"));
const publicAnalyticsEventType = v.union(
  v.literal("public_page_view"),
  v.literal("seo_cta_clicked"),
  v.literal("start_study_clicked"),
  v.literal("bible_reader_opened"),
  v.literal("plans_opened"),
  v.literal("memory_opened"),
  v.literal("method_selected"),
  v.literal("method_page_cta_clicked"),
  v.literal("worksheet_cta_clicked"),
  v.literal("account_creation_started"),
  v.literal("study_completed"),
  v.literal("app_shared")
);
const reliabilityKind = v.union(v.literal("client_error"), v.literal("provider_request"));
const reliabilityOutcome = v.union(v.literal("success"), v.literal("error"), v.literal("timeout"));
const reliabilityErrorCode = v.union(v.literal("network"), v.literal("http_4xx"), v.literal("http_5xx"), v.literal("timeout"), v.literal("unknown"));
const RAW_USAGE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const RAW_PUBLIC_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
const RAW_RELIABILITY_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
const EMPTY_LOCAL_RETENTION_MS = 60 * 24 * 60 * 60 * 1000;
const usageEventTypes = new Set([
  "app_shared", "bible_reading_plan_caught_up", "bible_reading_plan_created", "bible_reading_plan_day_completed",
  "bible_reading_plan_day_uncompleted", "bible_reading_plan_opened", "bible_reading_plan_restarted", "bible_reading_plan_selected",
  "bible_reading_plan_stopped", "bible_reading_plan_studied", "bible_search", "bookmark_saved", "chapter_read", "checkin_saved",
  "community_circle_created", "community_circle_joined", "community_friend_invited", "feedback_sent", "memory_cards_doc_downloaded",
  "memory_cards_printed", "memory_collection_created", "memory_saved", "rhythm_restored", "study_completed", "study_insight_posted",
  "worksheet_printed"
]);
const usageMethodIds = new Set(["oia", "soap", "inductive", "lectio", "read", "hear", "coma"]);
const usageTranslations = new Set(["bsb", "web", "kjv", "BSB", "WEB", "KJV", "Berean Standard Bible", "World English Bible", "King James Version"]);
const usageTabs = new Set(["home", "study", "bible", "plans", "methods", "memory", "accountability", "journal", "account", "help", "admin"]);
const usageBooks = new Set([
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings",
  "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalm", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon",
  "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk",
  "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians",
  "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon",
  "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"
]);
const publicAnalyticsSources = new Set(["seo_page", "seo_cta", "home_hero", "home_glance", "home_starter", "main_menu", "study", "bible", "study_method_switcher", "share_button", "copy_link", "email", "username"]);
const DAY_MS = 24 * 60 * 60 * 1000;
const feedbackStatus = v.union(v.literal("new"), v.literal("reviewed"), v.literal("actioned"), v.literal("ignored"));
const directoryAccountFilter = v.union(v.literal("signedIn"), v.literal("local"));
const directoryActivityFilter = v.union(v.literal("active"), v.literal("suspended"), v.literal("deletion"));
const directoryFilters = {
  accountFilter: v.optional(directoryAccountFilter),
  directoryFilter: v.optional(directoryActivityFilter),
  now: v.optional(v.number())
};
const EMPTY_PAGE = { page: [], isDone: true, continueCursor: "" };
const USERNAME_AUTH_DOMAIN = "username.biblestudytutor.local";
// Client-relayed network estimate for the directory only. Never use it for
// authorization, account verification, activity counts or guest retention.
export const recordWebCountry = mutation({
  args: { profileId: v.id("profiles"), clientKey: v.optional(v.string()), country: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    if (!validCountry(args.country) || profile.suspendedAt) return null;
    const now = Date.now();
    if (profile.lastWebCountry === args.country && now - (profile.webCountryRecordedAt ?? 0) < DAY_MS) return null;
    await ctx.db.patch(profile._id, { lastWebCountry: args.country, webCountryRecordedAt: now });
    return null;
  }
});

const adminUserRowValidator = v.object({
  lastWebCountry: v.optional(v.string()),
  webCountryRecordedAt: v.optional(v.number()),
  profileId: v.id("profiles"),
  authUserId: v.optional(v.id("users")),
  displayName: v.string(),
  email: v.optional(v.string()),
  username: v.optional(v.string()),
  signedIn: v.boolean(),
  emailVerified: v.boolean(),
  createdAt: v.number(),
  updatedAt: v.number(),
  lastActiveAt: v.number(),
  studies: v.number(),
  drafts: v.number(),
  checkins: v.number(),
  memoryVerses: v.number(),
  memoryReviews: v.number(),
  planReadings: v.number(),
  chaptersRead: v.number(),
  plansFollowing: v.number(),
  bookmarks: v.number(),
  bibleNotes: v.number(),
  highlights: v.number(),
  customPlans: v.number(),
  feedback: v.number(),
  events: v.number(),
  deletionStatus: v.string(),
  suspendedAt: v.optional(v.number()),
  suspensionReason: v.optional(v.string()),
  securityReviewedAt: v.optional(v.number()),
  securityReviewNote: v.optional(v.string())
});

function usernameFromCredential(value?: string) {
  const email = (value || "").trim().toLowerCase();
  if (!email.endsWith(`@${USERNAME_AUTH_DOMAIN}`)) return "";
  return email.slice(0, -1 * (`@${USERNAME_AUTH_DOMAIN}`).length);
}

function visibleAuthEmail(value?: string) {
  const email = (value || "").trim().toLowerCase();
  return usernameFromCredential(email) ? undefined : email || undefined;
}

export const submitFeedback = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    category: feedbackCategory,
    message: v.string(),
    tab: v.optional(v.string()),
    device: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);

    const message = args.message.trim();
    if (message.length < 8) throw new Error("Feedback is too short.");
    if (message.length > 2000) throw new Error("Feedback is too long.");

    const recent = await ctx.db
      .query("feedback")
      .withIndex("by_profile_created", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(20);
    if (recent.some((item) => Date.now() - item.createdAt < 15000)) {
      throw new Error("Please wait a moment before sending more feedback.");
    }
    await enforceRecentLimit(ctx, args.profileId, recent, "createdAt", { max: 20, windowMs: 24 * 60 * 60 * 1000, label: "Feedback" });

    return await ctx.db.insert("feedback", {
      profileId: args.profileId,
      category: args.category,
      message,
      tab: clampOptionalText(args.tab, 80),
      device: clampOptionalText(args.device, 160),
      status: "new",
      createdAt: Date.now()
    });
  }
});

export const recordUsage = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    eventType: v.string(),
    reference: v.optional(v.string()),
    methodId: v.optional(v.string()),
    methodName: v.optional(v.string()),
    translation: v.optional(v.string()),
    tab: v.optional(v.string()),
    book: v.optional(v.string()),
    chapter: v.optional(v.number()),
    localDayKey: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const recentEvents = await ctx.db
      .query("usageEvents")
      .withIndex("by_profile_created", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(100);
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    if (recentEvents.filter((event) => event.createdAt >= fiveMinutesAgo).length >= 100) {
      const recentSecurityEvents = await ctx.db
        .query("securityEvents")
        .withIndex("by_profile_created", (q) => q.eq("profileId", args.profileId))
        .order("desc")
        .take(1);
      if (!recentSecurityEvents.some((event) => event.eventType === "usage_rate_limited" && event.createdAt >= fiveMinutesAgo)) {
        await logSecurityEvent(ctx, {
          profileId: args.profileId,
          eventType: "usage_rate_limited",
          details: "Skipped usage event after 100 events in five minutes."
        });
      }
      return null;
    }

    const createdAt = Date.now();
    const eventType = clampText(args.eventType, 80);
    if (!usageEventTypes.has(eventType)) return null;
    const methodId = allowedDimension(args.methodId, usageMethodIds);
    const translation = allowedDimension(args.translation, usageTranslations);
    const tab = allowedDimension(args.tab, usageTabs);
    const book = allowedDimension(args.book, usageBooks);
    const eventId = await ctx.db.insert("usageEvents", {
      profileId: args.profileId,
      eventType,
      methodId,
      translation,
      tab,
      book,
      createdAt,
      expiresAt: createdAt + RAW_USAGE_RETENTION_MS
    });
    await incrementUsageDaily(ctx, { eventType, methodId, translation, tab, book, createdAt });
    if (countsTowardStudyRhythm(eventType)) {
      await recordStudyActivity(ctx, {
        profileId: args.profileId,
        timestamp: createdAt,
        localDayKey: args.localDayKey,
        increments: usageEventIncrements(eventType)
      });
    }
    return eventId;
  }
});

export const recordPublicAnalytics = internalMutation({
  args: {
    eventType: publicAnalyticsEventType,
    pagePath: v.optional(v.string()),
    source: v.optional(v.string()),
    ctaTarget: v.optional(v.string()),
    methodId: v.optional(v.string()),
    funnelId: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const oneMinuteAgo = Date.now() - 60 * 1000;
    const recentPublicEvents = await ctx.db.query("publicAnalyticsEvents").withIndex("by_created").order("desc").take(600);
    if (recentPublicEvents.length >= 600 && recentPublicEvents[recentPublicEvents.length - 1]?.createdAt >= oneMinuteAgo) {
      return null;
    }

    const createdAt = Date.now();
    const event = {
      eventType: args.eventType,
      pagePath: sanitizePublicPath(args.pagePath),
      source: allowedDimension(args.source, publicAnalyticsSources),
      ctaTarget: sanitizeCtaTarget(args.ctaTarget),
      methodId: allowedDimension(args.methodId, usageMethodIds),
      funnelId: sanitizeFunnelId(args.funnelId),
      createdAt
    };
    const eventId = await ctx.db.insert("publicAnalyticsEvents", {
      ...event,
      expiresAt: createdAt + RAW_PUBLIC_RETENTION_MS
    });
    await incrementPublicDaily(ctx, event);
    return eventId;
  }
});

export const recordReliabilityMetric = internalMutation({
  args: {
    kind: reliabilityKind,
    surface: v.optional(v.string()),
    provider: v.string(),
    operation: v.string(),
    outcome: reliabilityOutcome,
    durationMs: v.optional(v.number()),
    errorCode: v.optional(reliabilityErrorCode)
  },
  returns: v.union(v.null(), v.id("reliabilityEvents")),
  handler: async (ctx, args) => {
    const oneMinuteAgo = Date.now() - 60 * 1000;
    const recent = await ctx.db.query("reliabilityEvents").withIndex("by_created").order("desc").take(600);
    if (recent.length >= 600 && recent[recent.length - 1]?.createdAt >= oneMinuteAgo) return null;

    const createdAt = Date.now();
    const durationMs = clampNumber(args.durationMs, 0, 30_000);
    const event = {
      kind: args.kind,
      surface: clampOptionalText(args.surface, 40),
      provider: clampText(args.provider, 40),
      operation: clampText(args.operation, 40),
      outcome: args.outcome,
      durationMs,
      errorCode: args.errorCode,
      createdAt
    };
    const eventId = await ctx.db.insert("reliabilityEvents", {
      ...event,
      expiresAt: createdAt + RAW_RELIABILITY_RETENTION_MS
    });
    await incrementReliabilityDaily(ctx, event);
    return eventId;
  }
});

export const pruneExpiredTelemetry = internalMutation({
  args: {},
  returns: v.object({ deleted: v.number(), continuationScheduled: v.boolean() }),
  handler: async (ctx) => {
    const now = Date.now();
    const batchSize = 100;
    const aggregateCutoff = utcDayKey(now - 400 * 24 * 60 * 60 * 1000);
    const [usageByExpiry, legacyUsage, publicByExpiry, legacyPublic, reliability, usageDaily, publicDaily, reliabilityDaily, journalDailyRows] = await Promise.all([
      ctx.db.query("usageEvents").withIndex("by_expires_at", (q) => q.gte("expiresAt", 0).lte("expiresAt", now)).take(batchSize),
      ctx.db.query("usageEvents").withIndex("by_created", (q) => q.lt("createdAt", now - RAW_USAGE_RETENTION_MS)).take(batchSize),
      ctx.db.query("publicAnalyticsEvents").withIndex("by_expires_at", (q) => q.gte("expiresAt", 0).lte("expiresAt", now)).take(batchSize),
      ctx.db.query("publicAnalyticsEvents").withIndex("by_created", (q) => q.lt("createdAt", now - RAW_PUBLIC_RETENTION_MS)).take(batchSize),
      ctx.db.query("reliabilityEvents").withIndex("by_expires_at", (q) => q.lte("expiresAt", now)).take(batchSize),
      ctx.db.query("usageAnalyticsDaily").withIndex("by_day_key", (q) => q.lt("dayKey", aggregateCutoff)).take(batchSize),
      ctx.db.query("publicAnalyticsDaily").withIndex("by_day_key", (q) => q.lt("dayKey", aggregateCutoff)).take(batchSize),
      ctx.db.query("reliabilityDaily").withIndex("by_day_key", (q) => q.lt("dayKey", aggregateCutoff)).take(batchSize),
      ctx.db.query("journalAdoptionDaily").withIndex("by_day", q => q.lt("day", aggregateCutoff)).take(batchSize)
    ]);
    const rows = [...usageByExpiry, ...legacyUsage, ...publicByExpiry, ...legacyPublic, ...reliability, ...usageDaily, ...publicDaily, ...reliabilityDaily, ...journalDailyRows];
    const uniqueRows = Array.from(new Map(rows.map((row) => [String(row._id), row])).values());
    await deleteDocuments(ctx, uniqueRows);
    const continuationScheduled = [usageByExpiry, legacyUsage, publicByExpiry, legacyPublic, reliability, usageDaily, publicDaily, reliabilityDaily, journalDailyRows]
      .some((batch) => batch.length === batchSize);
    if (continuationScheduled) await ctx.scheduler.runAfter(1_000, internal.insights.pruneExpiredTelemetry, {});
    return { deleted: uniqueRows.length, continuationScheduled };
  }
});

export const requestAccountDeletion = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    note: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const now = Date.now();
    const authUser = profile.authUserId ? await ctx.db.get(profile.authUserId) : null;

    const existing = await ctx.db
      .query("accountDeletionRequests")
      .withIndex("by_profile_status", (q) => q.eq("profileId", args.profileId).eq("status", "pending"))
      .first();
    if (existing) return existing._id;

    return await ctx.db.insert("accountDeletionRequests", {
      profileId: args.profileId,
      authUserId: profile.authUserId,
      displayName: clampText(profile.displayName, 120) || "Bible student",
      email: clampOptionalText(visibleAuthEmail(authUser?.email), 254),
      note: clampOptionalText(args.note, 1000),
      status: "pending",
      requestedAt: now
    });
  }
});

export const cancelAccountDeletionRequest = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    const existing = await ctx.db
      .query("accountDeletionRequests")
      .withIndex("by_profile_status", (q) => q.eq("profileId", args.profileId).eq("status", "pending"))
      .first();
    if (!existing) return false;

    await ctx.db.patch(existing._id, {
      status: "cancelled",
      reviewedAt: Date.now()
    });
    return true;
  }
});

export const deletionRequestForProfile = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    return await ctx.db
      .query("accountDeletionRequests")
      .withIndex("by_profile_status", (q) => q.eq("profileId", args.profileId).eq("status", "pending"))
      .first();
  }
});

export const adminOverview = query({
  args: { now: v.optional(v.number()) },
  returns: v.any(),
  handler: async (ctx, args) => {
    if (!(await isAdmin(ctx))) return null;

    const sevenDaysAgo = (args.now ?? 0) - 7 * DAY_MS;
    const sevenDayKey = utcDayKey((args.now ?? 0) - 6 * DAY_MS);
    const [events, publicEvents, usageDaily, publicDaily, reliabilityDaily, feedback, newFeedbackRows, profiles, studyStats, deletionRequests, securityEvents] = await Promise.all([
      ctx.db.query("usageEvents").withIndex("by_created").order("desc").take(500),
      ctx.db.query("publicAnalyticsEvents").withIndex("by_created", (q) => q.gte("createdAt", sevenDaysAgo)).order("desc").take(5000),
      ctx.db.query("usageAnalyticsDaily").withIndex("by_day_key", (q) => q.gte("dayKey", sevenDayKey)).take(5000),
      ctx.db.query("publicAnalyticsDaily").withIndex("by_day_key", (q) => q.gte("dayKey", sevenDayKey)).take(5000),
      ctx.db.query("reliabilityDaily").withIndex("by_day_key", (q) => q.gte("dayKey", sevenDayKey)).take(5000),
      ctx.db.query("feedback").withIndex("by_created").order("desc").take(50),
      ctx.db.query("feedback").withIndex("by_status_created", (q) => q.eq("status", "new")).take(101),
      ctx.db.query("profiles").withIndex("by_updated_at").order("desc").take(2000),
      ctx.db.query("studyStats").take(2000),
      ctx.db.query("accountDeletionRequests").withIndex("by_status_requested", (q) => q.eq("status", "pending")).order("asc").take(25),
      ctx.db.query("securityEvents").withIndex("by_created").order("desc").take(20)
    ]);
    const oneDayAgo = (args.now ?? 0) - 24 * 60 * 60 * 1000;
    const activeProfileIds = new Set(events.filter((item) => item.createdAt >= sevenDaysAgo).map((item) => item.profileId));
    const studyProfileIds = new Set(studyStats.filter((item) => item.sessionCount > 0).map((item) => item.profileId));
    const shareEvents = usageDaily.filter((item) => item.eventType === "app_shared");
    const recentPublicEvents = publicEvents;
    const recentSecurityEvents = securityEvents.filter((item) => item.createdAt >= sevenDaysAgo);
    const profileLookup = new Map(profiles.map((profile) => [profile._id, profile]));
    const securityEventRows = [];
    for (const item of securityEvents.slice(0, 12)) {
      const profile = profileLookup.get(item.profileId);
      const user = profile?.authUserId ? await ctx.db.get(profile.authUserId) : null;
      securityEventRows.push({
        _id: item._id,
        eventType: item.eventType,
        profileId: item.profileId,
        profileName: profile?.displayName || "Unknown profile",
        profileEmail: user?.email,
        suspendedAt: profile?.suspendedAt,
        securityReviewedAt: profile?.securityReviewedAt,
        securityReviewNote: profile?.securityReviewNote,
        details: item.details,
        createdAt: item.createdAt
      });
    }

    return {
      journalAdoptionAvailable: true,
      totals: {
        profiles: profiles.length,
        signedInProfiles: profiles.filter((profile) => !!profile.authUserId).length,
        localProfiles: profiles.filter((profile) => !profile.authUserId).length,
        activeProfiles7d: activeProfileIds.size,
        profilesWithStudies: studyProfileIds.size,
        events: events.length,
        publicEvents: sumCounts(publicDaily),
        publicPageViews7d: sumCounts(publicDaily.filter((item) => item.eventType === "public_page_view")),
        publicConversions7d: sumCounts(publicDaily.filter((item) => item.eventType !== "public_page_view")),
        feedback: feedback.length,
        newFeedback: newFeedbackRows.length,
        appShares: sumCounts(shareEvents),
        pendingDeletionRequests: deletionRequests.length,
        securityEvents24h: securityEvents.filter((item) => item.createdAt >= oneDayAgo).length,
        securityEvents7d: recentSecurityEvents.length,
        suspendedProfiles: profiles.filter((profile) => !!profile.suspendedAt).length
      },
      topBookmarked: topAggregateCounts(usageDaily.filter((item) => item.eventType === "bookmark_saved"), (item) => item.book, 8),
      topMemory: topAggregateCounts(usageDaily.filter((item) => item.eventType === "memory_saved"), (item) => item.book, 8),
      topMethods: topAggregateCounts(usageDaily.filter((item) => item.eventType === "study_completed"), (item) => item.methodId, 8),
      topSearches: topAggregateCounts(usageDaily.filter((item) => item.eventType === "bible_search"), (item) => [item.translation, item.book || "all books"].filter(Boolean).join(" · "), 8),
      shareSources: topAggregateCounts(shareEvents, (item) => item.tab, 8),
      eventBreakdown: topAggregateCounts(usageDaily, (item) => item.eventType, 10),
      publicEventBreakdown: topAggregateCounts(publicDaily, (item) => item.eventType, 10),
      topPublicPages: topAggregateCounts(publicDaily.filter((item) => item.eventType === "public_page_view"), (item) => item.pagePath, 8),
      topPublicCtas: topAggregateCounts(publicDaily.filter((item) => item.eventType !== "public_page_view"), (item) => item.ctaTarget || item.source || item.eventType, 8),
      publicFunnel: buildPublicFunnel(recentPublicEvents),
      reliability: buildReliabilityOverview(reliabilityDaily),
      feedbackByCategory: topCounts(feedback.map((item) => item.category).filter(isString), 8),
      feedbackByStatus: topCounts(feedback.map((item) => item.status).filter(isString), 8),
      securityByType: topCounts(recentSecurityEvents.map((item) => securityEventGroup(item.eventType, item.details)).filter(isString), 8),
      securityEvents: securityEventRows,
      recentEvents: events.slice(0, 12).map((item) => ({
        _id: item._id,
        eventType: item.eventType,
        book: item.book,
        methodId: item.methodId,
        tab: item.tab,
        createdAt: item.createdAt
      })),
      recentPublicEvents: publicEvents.slice(0, 12).map((item) => ({
        _id: item._id,
        eventType: item.eventType,
        pagePath: item.pagePath,
        source: item.source,
        ctaTarget: item.ctaTarget,
        methodId: item.methodId,
        createdAt: item.createdAt
      })),
      recentFeedback: feedback.slice(0, 12),
      deletionRequests: deletionRequests.map((item) => ({
        _id: item._id,
        profileId: item.profileId,
        displayName: item.displayName,
        email: item.email,
        note: item.note,
        requestedAt: item.requestedAt
      }))
    };
  }
});

function matchesAdminDirectory(row: AdminUserRow, filters: {
  accountFilter?: "signedIn" | "local";
  directoryFilter?: "active" | "suspended" | "deletion";
  now?: number;
}) {
  if (filters.accountFilter && row.signedIn !== (filters.accountFilter === "signedIn")) return false;
  if (filters.directoryFilter === "active") return row.lastActiveAt >= (filters.now ?? 0) - 7 * DAY_MS;
  if (filters.directoryFilter === "suspended") return !!row.suspendedAt;
  if (filters.directoryFilter === "deletion") return row.deletionStatus === "pending";
  return true;
}

async function hasRecentAdminDirectoryActivity(ctx: QueryCtx, profile: Doc<"profiles">, since: number) {
  if (Math.max(profile.updatedAt, profile.lastSeenAt ?? 0) >= since) return true;
  const id = profile._id;
  const activity = await Promise.all([
    ctx.db.query("usageEvents").withIndex("by_profile_created", (q) => q.eq("profileId", id).gte("createdAt", since)).first(),
    ctx.db.query("sessions").withIndex("by_profile_completed", (q) => q.eq("profileId", id).gte("completedAt", since)).first(),
    ctx.db.query("drafts").withIndex("by_profile_updated", (q) => q.eq("profileId", id).gte("updatedAt", since)).first(),
    ctx.db.query("memoryVerses").withIndex("by_profile_updated", (q) => q.eq("profileId", id).gte("updatedAt", since)).first(),
    ctx.db.query("checkins").withIndex("by_profile_created", (q) => q.eq("profileId", id).gte("createdAt", since)).first(),
    ctx.db.query("feedback").withIndex("by_profile_created", (q) => q.eq("profileId", id).gte("createdAt", since)).first()
  ]);
  return activity.some((row) => row !== null);
}

type AdminUserRow = Awaited<ReturnType<typeof buildAdminUserRow>>;

export const adminUsersPage = query({
  args: { paginationOpts: paginationOptsValidator, ...directoryFilters },
  returns: paginationResultValidator(adminUserRowValidator),
  handler: async (ctx, args) => {
    if (!(await isAdmin(ctx))) return EMPTY_PAGE;

    if (args.directoryFilter === "deletion") {
      const requests = await ctx.db.query("accountDeletionRequests")
        .withIndex("by_status_requested", (q) => q.eq("status", "pending"))
        .order("asc").paginate(args.paginationOpts);
      const profiles = await Promise.all(requests.page.map((request) => ctx.db.get(request.profileId)));
      const rows = await Promise.all(profiles.filter((profile) => profile !== null).map((profile) => buildAdminUserRow(ctx, profile)));
      return { ...requests, page: rows.filter((row) => matchesAdminDirectory(row, args)) };
    }

    const profilesQuery = args.directoryFilter === "suspended"
      ? ctx.db.query("profiles").withIndex("by_suspended_at", (q) => q.gt("suspendedAt", undefined))
      : args.accountFilter === "signedIn"
        ? ctx.db.query("profiles").withIndex("by_auth_user_and_updated_at", (q) => q.gt("authUserId", undefined))
        : args.accountFilter === "local"
          ? ctx.db.query("profiles").withIndex("by_auth_user_and_updated_at", (q) => q.eq("authUserId", undefined))
          : ctx.db.query("profiles").withIndex("by_updated_at");
    const profilesPage = await profilesQuery.order("desc").paginate(args.paginationOpts);
    const candidates = await Promise.all(profilesPage.page.map(async (profile) => {
      if (args.directoryFilter === "active" && !await hasRecentAdminDirectoryActivity(ctx, profile, (args.now ?? 0) - 7 * DAY_MS)) return null;
      return await buildAdminUserRow(ctx, profile);
    }));
    return { ...profilesPage, page: candidates.filter((row): row is AdminUserRow => row !== null && matchesAdminDirectory(row, args)) };
  }
});

export const adminSearchUsers = query({
  args: { term: v.string(), ...directoryFilters },
  returns: v.array(adminUserRowValidator),
  handler: async (ctx, args) => {
    if (!(await isAdmin(ctx))) return [];
    const term = args.term.trim().slice(0, 254);
    if (term.length < 2) return [];
    const normalized = term.toLowerCase();

    if (normalized.includes("@") && !normalized.startsWith("@")) {
      const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", normalized)).first();
      const profile = user && await ctx.db.query("profiles").withIndex("by_auth_user_id", (q) => q.eq("authUserId", user._id)).first();
      const row = profile && await buildAdminUserRow(ctx, profile);
      return row && matchesAdminDirectory(row, args) ? [row] : [];
    }

    const username = normalized.replace(/^@/, "");
    let exact = await ctx.db.query("profiles")
      .withIndex("by_normalized_username", (q) => q.eq("normalizedUsername", username)).unique();
    if (!exact) {
      const legacyUser = await ctx.db.query("users")
        .withIndex("email", (q) => q.eq("email", `${username}@${USERNAME_AUTH_DOMAIN}`)).first();
      if (legacyUser) {
        exact = await ctx.db.query("profiles").withIndex("by_auth_user_id", (q) => q.eq("authUserId", legacyUser._id)).first();
      }
    }
    const nameMatches = normalized.startsWith("@") ? [] : await ctx.db.query("profiles")
      .withSearchIndex("search_display_name", (q) => q.search("displayName", term)).take(15);
    const candidates = exact ? [exact, ...nameMatches.filter((profile) => profile._id !== exact._id)] : nameMatches;
    const rows = await Promise.all(candidates.slice(0, 15).map((profile) => buildAdminUserRow(ctx, profile)));
    return rows.filter((row) => matchesAdminDirectory(row, args));
  }
});

const adminFeedbackRow = v.object({
  _id: v.id("feedback"),
  _creationTime: v.number(),
  profileId: v.id("profiles"),
  category: feedbackCategory,
  message: v.string(),
  tab: v.optional(v.string()),
  device: v.optional(v.string()),
  status: feedbackStatus,
  adminNote: v.optional(v.string()),
  createdAt: v.number()
});

export const adminFeedbackPage = query({
  args: {
    status: v.optional(feedbackStatus),
    category: v.optional(feedbackCategory),
    tab: v.optional(v.string()),
    order: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
    paginationOpts: paginationOptsValidator
  },
  returns: paginationResultValidator(adminFeedbackRow),
  handler: async (ctx, { status, category, tab, order, paginationOpts }) => {
    if (!(await isAdmin(ctx))) return EMPTY_PAGE;
    const feedback = ctx.db.query("feedback");
    const filtered = status && category && tab
      ? feedback.withIndex("by_status_and_category_and_tab_and_created_at", (q) => q.eq("status", status).eq("category", category).eq("tab", tab))
      : status && category
        ? feedback.withIndex("by_status_and_category_and_created_at", (q) => q.eq("status", status).eq("category", category))
        : status && tab
          ? feedback.withIndex("by_status_and_tab_and_created_at", (q) => q.eq("status", status).eq("tab", tab))
          : category && tab
            ? feedback.withIndex("by_category_and_tab_and_created_at", (q) => q.eq("category", category).eq("tab", tab))
            : status
              ? feedback.withIndex("by_status_created", (q) => q.eq("status", status))
              : category
                ? feedback.withIndex("by_category_and_created_at", (q) => q.eq("category", category))
                : tab
                  ? feedback.withIndex("by_tab_and_created_at", (q) => q.eq("tab", tab))
                  : feedback.withIndex("by_created");
    return await filtered.order(order ?? "desc").paginate(paginationOpts);
  }
});

async function readAdminProfileActivity(ctx: QueryCtx, profileId: Id<"profiles">) {
  return await Promise.all([
    ctx.db.query("sessions").withIndex("by_profile_completed", (q) => q.eq("profileId", profileId)).order("desc").take(501),
    ctx.db.query("drafts").withIndex("by_profile_updated", (q) => q.eq("profileId", profileId)).order("desc").take(501),
    ctx.db.query("checkins").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).order("desc").take(501),
    ctx.db.query("memoryVerses").withIndex("by_profile_updated", (q) => q.eq("profileId", profileId)).order("desc").take(501),
    ctx.db.query("feedback").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).order("desc").take(501),
    ctx.db.query("usageEvents").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).order("desc").take(501)
  ]);
}

async function buildAdminUserRow(
  ctx: QueryCtx,
  profile: Doc<"profiles">,
  activity = readAdminProfileActivity(ctx, profile._id)
) {
  const [user, passwordAccount, aggregate, activityRows, pendingDeletion, readerState, planCompletions, bookmarks, highlights, customPlans] = await Promise.all([
    profile.authUserId ? ctx.db.get(profile.authUserId) : Promise.resolve(null),
    profile.authUserId ? ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", profile.authUserId!).eq("provider", "password")).first() : Promise.resolve(null),
    ctx.db.query("studyStats").withIndex("by_profile", (q) => q.eq("profileId", profile._id)).unique(),
    activity,
    ctx.db.query("accountDeletionRequests").withIndex("by_profile_status", (q) => q.eq("profileId", profile._id).eq("status", "pending")).first(),
    ctx.db.query("bibleReaderStates").withIndex("by_profile", (q) => q.eq("profileId", profile._id)).unique(),
    ctx.db.query("bibleReadingPlanCompletions").withIndex("by_profile", (q) => q.eq("profileId", profile._id)).take(61),
    ctx.db.query("bibleBookmarks").withIndex("by_profile", (q) => q.eq("profileId", profile._id)).take(31),
    ctx.db.query("bibleVerseHighlights").withIndex("by_profile", (q) => q.eq("profileId", profile._id)).take(101),
    ctx.db.query("customBibleReadingPlans").withIndex("by_profile", (q) => q.eq("profileId", profile._id)).take(31)
  ]);
  const [sessions, drafts, checkins, memoryVerses, feedback, usageEvents] = activityRows;
  const savedReadChapters = readerState?.readChapters ?? profile.bibleReaderState?.readChapters ?? {};
  const savedBookmarks = readerState?.bookmarksMigrated ? bookmarks : profile.bibleReaderState?.bookmarks ?? bookmarks;
  const followedPlanIds = readerState?.plansMigrated
    ? readerState.followedPlanIds ?? (readerState.activePlanId ? [readerState.activePlanId] : [])
    : profile.bibleReaderState?.readingPlanProgress?.followedPlanIds
      ?? (profile.bibleReaderState?.readingPlanProgress?.activePlanId ? [profile.bibleReaderState.readingPlanProgress.activePlanId] : []);
  const savedPlanDays = planCompletions.length > 0
    ? planCompletions.reduce((total, item) => total + item.completedDays.length, 0)
    : profile.bibleReaderState?.readingPlanProgress?.completedDays.length ?? 0;
  const lastActiveAt = Math.max(
    profile.updatedAt || profile.createdAt,
    profile.lastSeenAt ?? 0,
    sessions[0]?.completedAt || 0,
    drafts[0]?.updatedAt || 0,
    checkins[0]?.createdAt || 0,
    memoryVerses[0]?.updatedAt || 0,
    feedback[0]?.createdAt || 0,
    usageEvents[0]?.createdAt || 0
  );
  return {
    profileId: profile._id,
    authUserId: profile.authUserId,
    displayName: profile.displayName,
    email: visibleAuthEmail(user?.email),
    username: profile.username || usernameFromCredential(user?.email) || undefined,
    signedIn: !!profile.authUserId,
    lastWebCountry: profile.lastWebCountry,
    webCountryRecordedAt: profile.webCountryRecordedAt,
    emailVerified: !!passwordAccount?.emailVerified && !!visibleAuthEmail(user?.email) && passwordAccount.emailVerified.toLowerCase() === user?.email?.toLowerCase(),
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    lastActiveAt,
    studies: aggregate?.sessionCount ?? Math.min(sessions.length, 500),
    drafts: Math.min(drafts.length, 500),
    checkins: Math.min(checkins.length, 500),
    memoryVerses: Math.min(memoryVerses.length, 500),
    memoryReviews: memoryVerses.reduce((total, verse) => total + verse.reviewCount, 0),
    planReadings: savedPlanDays,
    chaptersRead: Object.values(savedReadChapters).reduce((total, chapters) => total + chapters.length, 0),
    plansFollowing: new Set(followedPlanIds).size,
    bookmarks: savedBookmarks.filter((bookmark) => bookmark.bookmarked !== false).length,
    bibleNotes: savedBookmarks.filter((bookmark) => !!bookmark.note?.trim()).length,
    highlights: Math.min(highlights.length, 100),
    customPlans: readerState?.plansMigrated ? customPlans.length : profile.bibleReaderState?.readingPlanProgress?.customPlans.length ?? customPlans.length,
    feedback: Math.min(feedback.length, 500),
    events: Math.min(usageEvents.length, 500),
    deletionStatus: pendingDeletion ? "pending" : "",
    suspendedAt: profile.suspendedAt,
    suspensionReason: profile.suspensionReason,
    securityReviewedAt: profile.securityReviewedAt,
    securityReviewNote: profile.securityReviewNote
  };
}

const adminUserDetailValidator = adminUserRowValidator.extend({
  activeSessions: v.number(),
  writeVolume: v.object({
    lastHour: v.number(),
    lastDay: v.number(),
    blockedEvents: v.number(),
    latestBlockedAt: v.optional(v.number())
  }),
  counts: v.object({
    studies: v.number(),
    drafts: v.number(),
    checkins: v.number(),
    memoryVerses: v.number(),
    memoryReviews: v.number(),
    plansFollowing: v.number(),
    planReadings: v.number(),
    chaptersRead: v.number(),
    bookmarks: v.number(),
    bibleNotes: v.number(),
    highlights: v.number(),
    customPlans: v.number(),
    feedback: v.number(),
    events: v.number()
  }),
  latestFeedback: v.array(v.object({
    _id: v.id("feedback"), category: feedbackCategory, status: feedbackStatus,
    tab: v.optional(v.string()), createdAt: v.number()
  })),
  recentActivity: v.array(v.object({
    _id: v.id("usageEvents"), eventType: v.string(), book: v.optional(v.string()), methodId: v.optional(v.string()),
    tab: v.optional(v.string()), createdAt: v.number()
  })),
  recentSecurityEvents: v.array(v.object({
    _id: v.id("securityEvents"), eventType: v.string(), details: v.optional(v.string()), createdAt: v.number()
  }))
});

export const adminUserDetail = query({
  args: { profileId: v.id("profiles"), now: v.optional(v.number()) },
  returns: v.union(v.null(), adminUserDetailValidator),
  handler: async (ctx, { profileId, now = 0 }) => {
    if (!(await isAdmin(ctx))) return null;

    const profile = await ctx.db.get(profileId);
    if (!profile) return null;

    const activity = readAdminProfileActivity(ctx, profileId);
    const [row, [sessions, drafts, checkins, memoryVerses, feedback, usageEvents], securityEvents, authSessions] = await Promise.all([
      buildAdminUserRow(ctx, profile, activity),
      activity,
      ctx.db.query("securityEvents").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).order("desc").take(50),
      profile.authUserId ? ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", profile.authUserId!)).take(100) : Promise.resolve([])
    ]);
    const oneHourAgo = now - 60 * 60 * 1000;
    const oneDayAgo = now - DAY_MS;
    const writeTimestamps = [
      ...sessions.map((item) => item.completedAt),
      ...drafts.map((item) => item.updatedAt),
      ...checkins.map((item) => item.createdAt),
      ...memoryVerses.map((item) => item.updatedAt),
      ...feedback.map((item) => item.createdAt),
      ...usageEvents.map((item) => item.createdAt)
    ];
    const {
      studies, drafts: draftCount, checkins: checkinCount, memoryVerses: memoryVerseCount, memoryReviews,
      plansFollowing, planReadings, chaptersRead, bookmarks, bibleNotes, highlights, customPlans, feedback: feedbackCount, events
    } = row;

    return {
      ...row,
      activeSessions: authSessions.filter((session) => session.expirationTime > now).length,
      writeVolume: {
        lastHour: writeTimestamps.filter((timestamp) => timestamp >= oneHourAgo).length,
        lastDay: writeTimestamps.filter((timestamp) => timestamp >= oneDayAgo).length,
        blockedEvents: securityEvents.length,
        latestBlockedAt: securityEvents[0]?.createdAt
      },
      counts: {
        studies, drafts: draftCount, checkins: checkinCount, memoryVerses: memoryVerseCount, memoryReviews,
        plansFollowing, planReadings, chaptersRead, bookmarks, bibleNotes, highlights, customPlans, feedback: feedbackCount, events
      },
      latestFeedback: feedback.slice(0, 5).map((item) => ({
        _id: item._id,
        category: item.category,
        status: item.status,
        tab: item.tab,
        createdAt: item.createdAt
      })),
      recentActivity: usageEvents.slice(0, 8).map((item) => ({
        _id: item._id,
        eventType: item.eventType,
        book: item.book,
        methodId: item.methodId,
        tab: item.tab,
        createdAt: item.createdAt
      })),
      recentSecurityEvents: securityEvents.slice(0, 8).map((item) => ({
        _id: item._id,
        eventType: item.eventType,
        details: item.details,
        createdAt: item.createdAt
      }))
    };
  }
});

export const adminAuditLog = query({
  args: {
    limit: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    if (!(await isAdmin(ctx))) return null;

    return await ctx.db
      .query("adminAuditLog")
      .withIndex("by_created")
      .order("desc")
      .take(Math.min(Math.max(Math.round(args.limit || 20), 1), 50));
  }
});

const adminDeletionStatus = v.union(
  v.literal("pending"), v.literal("processing"), v.literal("completed"), v.literal("failed"), v.literal("cancelled")
);
const adminDeletionRow = v.object({
  _id: v.id("accountDeletionRequests"),
  profileId: v.id("profiles"),
  displayName: v.string(),
  email: v.optional(v.string()),
  note: v.optional(v.string()),
  requestedAt: v.number(),
  reviewedAt: v.optional(v.number()),
  completedAt: v.optional(v.number()),
  jobUpdatedAt: v.optional(v.number()),
  status: adminDeletionStatus
});

export const adminDeletionPage = query({
  args: { status: v.optional(adminDeletionStatus), paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(adminDeletionRow),
  handler: async (ctx, { status, paginationOpts }) => {
    if (!(await isAdmin(ctx))) return EMPTY_PAGE;
    const requests = ctx.db.query("accountDeletionRequests");
    const matched = status === "pending" || status === "cancelled"
      ? requests.withIndex("by_status_requested", (q) => q.eq("status", status))
      : status === "processing" || status === "failed"
        ? requests.withIndex("by_status_and_completed_at_and_requested_at", (q) => q.eq("status", "approved").eq("completedAt", undefined))
        : status === "completed"
          ? requests.withIndex("by_status_and_completed_at_and_requested_at", (q) => q.eq("status", "approved").gt("completedAt", undefined))
          : requests;
    const result = await matched.order(status === "pending" ? "asc" : "desc").paginate(paginationOpts);
    const page = await Promise.all(result.page.map(async (request) => {
      const job = request.status === "approved" && !request.completedAt
        ? await ctx.db.query("cleanupJobs").withIndex("by_deletion_request_id", (q) => q.eq("deletionRequestId", request._id)).order("desc").first()
        : null;
      const state = request.status !== "approved" ? request.status
        : request.completedAt !== undefined || job?.status === "complete" ? "completed"
          : job?.status === "failed" || !job ? "failed"
            : "processing";
      return {
        _id: request._id,
        profileId: request.profileId,
        displayName: request.displayName,
        email: request.email,
        note: request.note,
        requestedAt: request.requestedAt,
        reviewedAt: request.reviewedAt,
        completedAt: request.completedAt,
        jobUpdatedAt: job?.updatedAt,
        status: state
      } as const;
    }));
    return { ...result, page: status ? page.filter((request) => request.status === status) : page };
  }
});

const adminSecurityRow = v.object({
  _id: v.id("securityEvents"),
  profileId: v.id("profiles"),
  profileName: v.string(),
  profileEmail: v.optional(v.string()),
  suspendedAt: v.optional(v.number()),
  securityReviewedAt: v.optional(v.number()),
  eventType: v.string(),
  details: v.optional(v.string()),
  createdAt: v.number(),
  unreviewed: v.boolean()
});

function hasNewSecurityEvent(event: Doc<"securityEvents">, profile: Doc<"profiles">) {
  return profile.securityReviewedAt === undefined || event.createdAt > profile.securityReviewedAt;
}

function latestSecurityEventsInPage(events: Doc<"securityEvents">[]) {
  const latest = new Map<Id<"profiles">, Doc<"securityEvents">>();
  for (const event of events) {
    if (!latest.has(event.profileId)) latest.set(event.profileId, event);
  }
  return [...latest.values()];
}

async function buildAdminSecurityRow(ctx: QueryCtx, event: Doc<"securityEvents">, profile: Doc<"profiles">) {
  const user = profile.authUserId ? await ctx.db.get(profile.authUserId) : null;
  return {
    _id: event._id,
    profileId: profile._id,
    profileName: profile.displayName,
    profileEmail: visibleAuthEmail(user?.email),
    suspendedAt: profile.suspendedAt,
    securityReviewedAt: profile.securityReviewedAt,
    eventType: event.eventType,
    details: event.details,
    createdAt: event.createdAt,
    unreviewed: hasNewSecurityEvent(event, profile)
  };
}

export const adminSecurityPage = query({
  args: {
    paginationOpts: paginationOptsValidator,
    review: v.optional(v.union(v.literal("unreviewed"), v.literal("all")))
  },
  returns: paginationResultValidator(adminSecurityRow),
  handler: async (ctx, { paginationOpts, review }) => {
    if (!(await isAdmin(ctx))) return EMPTY_PAGE;
    const events = await ctx.db.query("securityEvents").withIndex("by_created").order("desc").paginate(paginationOpts);
    const page = await Promise.all(latestSecurityEventsInPage(events.page).map(async (event) => {
      const [profile, latest] = await Promise.all([
        ctx.db.get(event.profileId),
        ctx.db.query("securityEvents").withIndex("by_profile_created", (q) => q.eq("profileId", event.profileId)).order("desc").first()
      ]);
      if (!profile || latest?._id !== event._id) return null;
      if (review === "unreviewed" && !hasNewSecurityEvent(event, profile)) return null;
      return await buildAdminSecurityRow(ctx, event, profile);
    }));
    return { ...events, page: page.filter((event) => event !== null) };
  }
});

const inboxCountLimit = 100;
const inboxSecurityScanLimit = 500;
export const adminInbox = query({
  args: {},
  returns: v.union(v.null(), v.object({
    pendingDeletions: v.number(),
    pendingDeletionsCapped: v.boolean(),
    newFeedback: v.number(),
    newFeedbackCapped: v.boolean(),
    unreviewedSecurity: v.number(),
    unreviewedSecurityCapped: v.boolean(),
    securityPreview: v.array(adminSecurityRow)
  })),
  handler: async (ctx) => {
    if (!(await isAdmin(ctx))) return null;
    const [deletions, feedback, security] = await Promise.all([
      ctx.db.query("accountDeletionRequests").withIndex("by_status_requested", (q) => q.eq("status", "pending")).take(inboxCountLimit + 1),
      ctx.db.query("feedback").withIndex("by_status_created", (q) => q.eq("status", "new")).take(inboxCountLimit + 1),
      ctx.db.query("securityEvents").withIndex("by_created").order("desc").take(inboxSecurityScanLimit + 1)
    ]);
    const recentCases = latestSecurityEventsInPage(security.slice(0, inboxSecurityScanLimit));
    const reviewCandidates = await Promise.all(recentCases.map(async (event) => {
      const profile = await ctx.db.get(event.profileId);
      return profile && hasNewSecurityEvent(event, profile) ? { profile, event } : null;
    }));
    const unreviewed = reviewCandidates.filter((candidate) => candidate !== null);
    const securityPreview = await Promise.all(unreviewed.slice(0, 3).map(({ profile, event }) => buildAdminSecurityRow(ctx, event, profile)));
    return {
      pendingDeletions: Math.min(deletions.length, inboxCountLimit),
      pendingDeletionsCapped: deletions.length > inboxCountLimit,
      newFeedback: Math.min(feedback.length, inboxCountLimit),
      newFeedbackCapped: feedback.length > inboxCountLimit,
      unreviewedSecurity: unreviewed.length,
      unreviewedSecurityCapped: security.length > inboxSecurityScanLimit,
      securityPreview
    };
  }
});

const adminAuditRow = v.object({
  _id: v.id("adminAuditLog"),
  adminUserId: v.id("users"),
  action: v.string(),
  targetProfileId: v.optional(v.id("profiles")),
  targetUserId: v.optional(v.id("users")),
  targetEmail: v.optional(v.string()),
  actorLabel: v.string(),
  targetLabel: v.optional(v.string()),
  details: v.optional(v.string()),
  createdAt: v.number()
});

export const adminAuditPage = query({
  args: {
    action: v.optional(v.string()),
    from: v.optional(v.number()),
    through: v.optional(v.number()),
    paginationOpts: paginationOptsValidator
  },
  returns: paginationResultValidator(adminAuditRow),
  handler: async (ctx, { action, from, through, paginationOpts }) => {
    if (!(await isAdmin(ctx))) return EMPTY_PAGE;
    const start = from ?? 0;
    const end = through ?? Number.MAX_SAFE_INTEGER;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return EMPTY_PAGE;
    const records = ctx.db.query("adminAuditLog");
    const query = action
      ? records.withIndex("by_action_and_created_at", (q) => q.eq("action", action).gte("createdAt", start).lte("createdAt", end))
      : records.withIndex("by_created", (q) => q.gte("createdAt", start).lte("createdAt", end));
    const result = await query.order("desc").paginate(paginationOpts);
    const page = await Promise.all(result.page.map(async ({ _creationTime, ...entry }) => ({
      ...entry,
      actorLabel: entry.actorLabel ?? await adminUserLabel(ctx, entry.adminUserId),
      targetLabel: entry.targetLabel ?? await adminTargetLabel(ctx, entry)
    })));
    return { ...result, page };
  }
});

// Keep this bounded and separate from the overview loaded on the Account tab.
// A visit or lastSeenAt refresh alone is not evidence of saved work.
export const adminGuestActivity = query({
  args: {},
  returns: v.union(v.null(), v.object({
    total: v.number(), saved: v.number(), activityOnly: v.number(), empty: v.number(), sampled: v.boolean()
  })),
  handler: async (ctx) => {
    if (!(await isAdmin(ctx))) return null;
    const limit = 40;
    const guests = await ctx.db.query("profiles")
      .withIndex("by_auth_user_id", q => q.eq("authUserId", undefined)).order("desc").take(limit + 1);
    let saved = 0;
    let activityOnly = 0;
    const recent = guests.slice(0, limit);
    for (const guest of recent) {
      if (guest.weeklyGoal || guest.accountabilityPartner || (Array.isArray(guest.uiPreferences?.memoryCollectionNames) && guest.uiPreferences.memoryCollectionNames.length) ||
          await localProfileHasSavedContent(ctx, guest._id)) {
        saved++;
      } else if (await ctx.db.query("usageEvents")
        .withIndex("by_profile_created", q => q.eq("profileId", guest._id)).first()) {
        activityOnly++;
      }
    }
    return { total: recent.length, saved, activityOnly, empty: recent.length - saved - activityOnly, sampled: guests.length > limit };
  }
});

export const adminTrends = query({
  args: { days: v.union(v.literal(7), v.literal(30)), now: v.number() },
  returns: v.union(v.null(), v.object({
    days: v.number(),
    rows: v.array(v.object({ day: v.string(), activeProfiles: v.number(), completedStudies: v.number(), planDays: v.number() })),
    activeProfilesSampled: v.boolean(),
    usageSampled: v.boolean()
  })),
  handler: async (ctx, { days, now }) => {
    if (!(await isAdmin(ctx))) return null;
    if (!Number.isFinite(now) || now < 0 || now > 8.64e15) return null;
    const start = Math.floor(now / DAY_MS) * DAY_MS - (days - 1) * DAY_MS;
    const startKey = utcDayKey(start);
    const endKey = utcDayKey(now);
    const limit = 5000;
    const completionTotals = (eventType: string) => ctx.db.query("usageAnalyticsDaily")
      .withIndex("by_event_type_and_day_key", (q) => q.eq("eventType", eventType).gte("dayKey", startKey).lte("dayKey", endKey))
      .order("desc").take(limit + 1);
    const [events, studies, planDays] = await Promise.all([
      ctx.db.query("usageEvents").withIndex("by_created", (q) => q.gte("createdAt", start).lte("createdAt", now)).order("desc").take(limit + 1),
      completionTotals("study_completed"),
      completionTotals("bible_reading_plan_day_completed")
    ]);
    const buckets = new Map(Array.from({ length: days }, (_, index) => [
      utcDayKey(start + index * DAY_MS),
      { profiles: new Set<Id<"profiles">>(), completedStudies: 0, planDays: 0 }
    ]));
    for (const event of events.slice(0, limit)) buckets.get(utcDayKey(event.createdAt))?.profiles.add(event.profileId);
    for (const total of studies.slice(0, limit)) {
      const bucket = buckets.get(total.dayKey);
      if (bucket) bucket.completedStudies += total.count;
    }
    for (const total of planDays.slice(0, limit)) {
      const bucket = buckets.get(total.dayKey);
      if (bucket) bucket.planDays += total.count;
    }
    return {
      days,
      rows: Array.from(buckets, ([day, bucket]) => ({
        day, activeProfiles: bucket.profiles.size, completedStudies: bucket.completedStudies, planDays: bucket.planDays
      })),
      activeProfilesSampled: events.length > limit,
      usageSampled: studies.length > limit || planDays.length > limit
    };
  }
});

export const markFeedbackStatus = mutation({
  args: {
    feedbackId: v.id("feedback"),
    status: feedbackStatus,
    adminNote: v.optional(v.string())
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const adminUserId = await requireAdminUserId(ctx);
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) return false;
    await ctx.db.patch(args.feedbackId, args.adminNote === undefined
      ? { status: args.status }
      : { status: args.status, adminNote: clampOptionalText(args.adminNote, 1500) });
    await logAdminAction(ctx, {
      adminUserId,
      action: "feedback_status_changed",
      targetProfileId: feedback.profileId,
      targetLabel: `Feedback · ${feedback._id}`,
      details: `Marked feedback ${args.status}`
    });
    return true;
  }
});

export const saveAdminFeedbackNote = mutation({
  args: { feedbackId: v.id("feedback"), note: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { feedbackId, note }) => {
    const adminUserId = await requireAdminUserId(ctx);
    const feedback = await ctx.db.get(feedbackId);
    if (!feedback) return false;
    await ctx.db.patch(feedbackId, { adminNote: clampOptionalText(note, 1500) });
    await logAdminAction(ctx, {
      adminUserId,
      action: "feedback_note_updated",
      targetProfileId: feedback.profileId,
      targetLabel: `Feedback · ${feedback._id}`,
      details: "Updated internal feedback note"
    });
    return true;
  }
});

export const setProfileSuspensionAsAdmin = mutation({
  args: {
    profileId: v.id("profiles"),
    suspended: v.boolean(),
    reason: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const adminUserId = await requireAdminUserId(ctx);
    const profile = await ctx.db.get(args.profileId);
    if (!profile) throw new Error("Profile not found.");

    if (args.suspended && profile.authUserId) {
      const user = await ctx.db.get(profile.authUserId);
      if (user && isAdminUserId(user._id)) throw new Error("Admin accounts cannot be suspended from this panel.");
    }

    const now = Date.now();
    await ctx.db.patch(args.profileId, args.suspended
      ? {
          suspendedAt: now,
          suspendedBy: adminUserId,
          suspensionReason: clampOptionalText(args.reason, 500) || "Manual admin pause"
        }
      : {
          suspendedAt: undefined,
          suspendedBy: undefined,
          suspensionReason: undefined
        });
    await logAdminAction(ctx, {
      adminUserId,
      action: args.suspended ? "profile_suspended" : "profile_restored",
      targetProfileId: profile._id,
      targetUserId: profile.authUserId,
      details: args.suspended ? `Suspended profile: ${clampOptionalText(args.reason, 300) || "Manual admin pause"}` : "Restored profile"
    });
    return true;
  }
});

export const markProfileSecurityReviewedAsAdmin = mutation({
  args: {
    profileId: v.id("profiles"),
    note: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const adminUserId = await requireAdminUserId(ctx);
    const profile = await ctx.db.get(args.profileId);
    if (!profile) throw new Error("Profile not found.");

    const now = Date.now();
    const note = clampOptionalText(args.note, 500);
    await ctx.db.patch(args.profileId, {
      securityReviewedAt: now,
      securityReviewedBy: adminUserId,
      securityReviewNote: note || undefined
    });
    await logAdminAction(ctx, {
      adminUserId,
      action: "profile_security_reviewed",
      targetProfileId: profile._id,
      targetUserId: profile.authUserId,
      details: note ? `Marked security activity reviewed: ${note}` : "Marked security activity reviewed"
    });
    return true;
  }
});

export const cancelDeletionRequestAsAdmin = mutation({
  args: {
    requestId: v.id("accountDeletionRequests")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const adminUserId = await requireAdminUserId(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request || request.status !== "pending") return false;

    await ctx.db.patch(args.requestId, {
      status: "cancelled",
      reviewedAt: Date.now(),
      reviewedBy: adminUserId
    });
    await logAdminAction(ctx, {
      adminUserId,
      action: "deletion_request_cancelled",
      targetProfileId: request.profileId,
      targetUserId: request.authUserId,
      targetEmail: request.email,
      details: "Admin cancelled account deletion request"
    });
    return true;
  }
});

export const approveDeletionRequestAsAdmin = mutation({
  args: {
    requestId: v.id("accountDeletionRequests")
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const adminUserId = await requireAdminUserId(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request || request.status !== "pending") return false;

    const profile = await ctx.db.get(request.profileId);
    const targetUserId = profile?.authUserId || request.authUserId;
    if (targetUserId && isAdminUserId(targetUserId)) throw new Error("Admin accounts cannot be deleted from this panel.");

    const now = Date.now();
    await enqueueProfileCleanupJob(ctx, {
      profileId: request.profileId,
      authUserId: targetUserId,
      deletionRequestId: request._id,
      requestedBy: adminUserId
    });
    await ctx.db.patch(args.requestId, {
      status: "approved",
      reviewedAt: now,
      reviewedBy: adminUserId
    });
    await logAdminAction(ctx, {
      adminUserId,
      action: "account_deletion_queued",
      targetProfileId: request.profileId,
      targetUserId,
      targetEmail: request.email,
      details: "Admin approved account deletion; bounded cleanup job queued"
    });
    return true;
  }
});

export const cleanupEmptyLocalProfilesAsAdmin = mutation({
  args: { cursor: v.optional(v.string()) },
  returns: v.object({ queued: v.number(), kept: v.number(), jobIds: v.array(v.id("cleanupJobs")), isDone: v.boolean(), continueCursor: v.string() }),
  handler: async (ctx, args) => {
    const adminUserId = await requireAdminUserId(ctx);
    const page = await ctx.db
      .query("profiles")
      // Keep the scan in creation order. updatedAt changes while people use the app,
      // which can move already-scanned profiles past the pagination cursor.
      .withIndex("by_auth_user_id", (q) => q.eq("authUserId", undefined))
      .order("asc")
      .paginate({ numItems: 20, cursor: args.cursor ?? null });
    let queued = 0;
    let kept = 0;
    const jobIds: Id<"cleanupJobs">[] = [];

    for (const profile of page.page) {
      const hasContent = await localProfileHasSavedContent(ctx, profile._id);
      if (hasContent) {
        kept += 1;
        continue;
      }

      const job = await enqueueProfileCleanupJob(ctx, { profileId: profile._id, requestedBy: adminUserId });
      jobIds.push(job.jobId);
      if (job.created) queued += 1;
    }

    await logAdminAction(ctx, {
      adminUserId,
      action: "local_profiles_cleaned",
      details: `Queued ${queued} empty local/test profile${queued === 1 ? "" : "s"} for cleanup; kept ${kept} local profile${kept === 1 ? "" : "s"} with saved content`
    });

    return { queued, kept, jobIds, isDone: page.isDone, continueCursor: page.continueCursor };
  }
});

const adminCleanupPreviewLimit = 30;
export const adminCleanupPreview = query({
  args: {},
  returns: v.union(v.null(), v.object({ eligible: v.number(), kept: v.number(), scanned: v.number(), limited: v.boolean() })),
  handler: async (ctx) => {
    if (!(await isAdmin(ctx))) return null;
    const profiles = await ctx.db.query("profiles").withIndex("by_auth_user_id", (q) => q.eq("authUserId", undefined))
      .take(adminCleanupPreviewLimit + 1);
    const protectedProfiles = await Promise.all(profiles.slice(0, adminCleanupPreviewLimit).map((profile) => localProfileHasSavedContent(ctx, profile._id)));
    const kept = protectedProfiles.filter(Boolean).length;
    return {
      eligible: protectedProfiles.length - kept,
      kept,
      scanned: protectedProfiles.length,
      limited: profiles.length > adminCleanupPreviewLimit
    };
  }
});

export const startAdminGuestCleanup = mutation({
  args: {},
  returns: v.id("adminGuestCleanupRuns"),
  handler: async (ctx) => {
    const adminUserId = await requireAdminUserId(ctx);
    const active = await ctx.db.query("adminGuestCleanupRuns").withIndex("by_status", (q) => q.eq("status", "running")).first();
    if (active) return active._id;

    const now = Date.now();
    const actorLabel = await adminUserLabel(ctx, adminUserId);
    const runId = await ctx.db.insert("adminGuestCleanupRuns", {
      adminUserId, actorLabel, status: "running", scanned: 0, queued: 0, removed: 0, kept: 0, failed: 0,
      pendingJobIds: [], scanDone: false, createdAt: now, updatedAt: now
    });
    await logAdminAction(ctx, {
      adminUserId,
      action: "guest_cleanup_started",
      targetLabel: `Guest cleanup · ${runId}`,
      details: "Started scanning for empty guest profiles"
    });
    await ctx.scheduler.runAfter(0, internal.insights.runAdminGuestCleanup, { runId });
    return runId;
  }
});

const adminCleanupRunRow = v.object({
  _id: v.id("adminGuestCleanupRuns"),
  status: v.union(v.literal("running"), v.literal("completed"), v.literal("failed")),
  scanned: v.number(),
  queued: v.number(),
  removed: v.number(),
  kept: v.number(),
  failed: v.number(),
  pending: v.number(),
  createdAt: v.number(),
  updatedAt: v.number(),
  actorLabel: v.string()
});
export const adminCleanupHistory = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(adminCleanupRunRow),
  handler: async (ctx, { paginationOpts }) => {
    if (!(await isAdmin(ctx))) return EMPTY_PAGE;
    const runs = await ctx.db.query("adminGuestCleanupRuns").withIndex("by_created_at").order("desc").paginate(paginationOpts);
    return {
      ...runs,
      page: runs.page.map(({ _id, status, scanned, queued, removed, kept, failed, pendingJobIds, createdAt, updatedAt, actorLabel }) => ({
        _id, status, scanned, queued, removed, kept, failed, pending: pendingJobIds.length, createdAt, updatedAt, actorLabel
      }))
    };
  }
});

export const runAdminGuestCleanup = internalMutation({
  args: { runId: v.id("adminGuestCleanupRuns") },
  returns: v.null(),
  handler: async (ctx, { runId }) => {
    const run = await ctx.db.get(runId);
    if (!run || run.status !== "running") return null;
    try {
      const delay = await ctx.runMutation(internal.insights.advanceAdminGuestCleanup, { runId });
      if (delay !== null) await ctx.scheduler.runAfter(delay, internal.insights.runAdminGuestCleanup, { runId });
    } catch (error) {
      await ctx.db.patch(runId, {
        status: "failed",
        updatedAt: Date.now(),
        error: error instanceof Error ? error.message.slice(0, 500) : "Cleanup scan failed"
      });
      await logAdminAction(ctx, {
        adminUserId: run.adminUserId,
        action: "guest_cleanup_finished",
        targetLabel: `Guest cleanup · ${runId}`,
        details: "Guest cleanup stopped after a scanning error"
      });
    }
    return null;
  }
});

export const advanceAdminGuestCleanup = internalMutation({
  args: { runId: v.id("adminGuestCleanupRuns") },
  returns: v.union(v.null(), v.number()),
  handler: async (ctx, { runId }) => {
    const run = await ctx.db.get(runId);
    if (!run || run.status !== "running") return null;
    const now = Date.now();

    if (run.pendingJobIds.length) {
      let { removed, kept, failed } = run;
      const pending: Id<"cleanupJobs">[] = [];
      for (const id of run.pendingJobIds) {
        const job = await ctx.db.get(id);
        if (!job || job.status === "failed") failed += 1;
        else if (job.status === "complete") {
          if (job.profileId && await ctx.db.get(job.profileId)) kept += 1;
          else removed += 1;
        } else pending.push(id);
      }
      if (pending.length !== run.pendingJobIds.length) {
        await ctx.db.patch(runId, { removed, kept, failed, pendingJobIds: pending, updatedAt: now });
      }
      return pending.length ? 1000 : 0;
    }

    if (run.scanDone) {
      await ctx.db.patch(runId, { status: run.failed ? "failed" : "completed", updatedAt: now });
      await logAdminAction(ctx, {
        adminUserId: run.adminUserId,
        action: "guest_cleanup_finished",
        targetLabel: `Guest cleanup · ${runId}`,
        details: `Guest cleanup finished. Removed ${run.removed}, kept ${run.kept}, failed ${run.failed}.`
      });
      return null;
    }

    const page = await ctx.db.query("profiles")
      .withIndex("by_auth_user_id", (q) => q.eq("authUserId", undefined).lte("_creationTime", run._creationTime))
      .order("asc").paginate({ numItems: 10, cursor: run.cursor ?? null });
    const pendingJobIds: Id<"cleanupJobs">[] = [];
    let kept = run.kept;
    for (const profile of page.page) {
      if (await localProfileHasSavedContent(ctx, profile._id)) {
        kept += 1;
        continue;
      }
      const job = await enqueueProfileCleanupJob(ctx, {
        profileId: profile._id,
        requestedBy: run.adminUserId,
        cleanupReason: "admin_empty_local"
      });
      pendingJobIds.push(job.jobId);
    }
    await ctx.db.patch(runId, {
      scanned: run.scanned + page.page.length, kept, queued: run.queued + pendingJobIds.length, pendingJobIds,
      cursor: page.continueCursor, scanDone: page.isDone, updatedAt: now
    });
    return pendingJobIds.length ? 1000 : 0;
  }
});

export const localProfileCleanupStatusAsAdmin = query({
  args: { jobIds: v.array(v.id("cleanupJobs")) },
  returns: v.object({ removed: v.number(), kept: v.number(), pending: v.number(), failed: v.number() }),
  handler: async (ctx, { jobIds }) => {
    const adminUserId = await requireAdminUserId(ctx);
    if (jobIds.length > 20) throw new Error("Check one cleanup batch at a time");
    const counts = { removed: 0, kept: 0, pending: 0, failed: 0 };
    for (const jobId of new Set(jobIds)) {
      const job = await ctx.db.get(jobId);
      if (!job || job.kind !== "profile" || job.requestedBy !== adminUserId) {
        throw new Error("Cleanup job is unavailable");
      }
      if (job.status === "complete") {
        // Automatic jobs can finish without deleting a profile that became active.
        if (job.profileId && await ctx.db.get(job.profileId)) counts.kept += 1;
        else counts.removed += 1;
      } else if (job.status === "failed") counts.failed += 1;
      else counts.pending += 1;
    }
    return counts;
  }
});

// Older profiles receive a full grace period from the first scheduled scan.
// Only profiles with no saved work enter the automatic deletion path.
export const cleanupInactiveEmptyLocalProfiles = internalMutation({
  args: { cursor: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now();
    const page = await ctx.db.query("profiles")
      .withIndex("by_auth_user_id", (q) => q.eq("authUserId", undefined))
      .order("asc")
      .paginate({ numItems: 10, cursor: args.cursor ?? null });

    for (const profile of page.page) {
      if (!profile.lastSeenAt && !profile.retentionGraceStartedAt) {
        await ctx.db.patch(profile._id, { retentionGraceStartedAt: now });
        continue;
      }
      const lastUseOrGrace = Math.max(profile.lastSeenAt ?? 0, profile.retentionGraceStartedAt ?? 0);
      if (now - lastUseOrGrace < EMPTY_LOCAL_RETENTION_MS) continue;
      if (await localProfileHasSavedContent(ctx, profile._id)) continue;
      await enqueueProfileCleanupJob(ctx, { profileId: profile._id, cleanupReason: "automatic_empty_local" });
    }

    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.insights.cleanupInactiveEmptyLocalProfiles, { cursor: page.continueCursor });
    }
    return null;
  }
});



async function requireAdminUserId(ctx: QueryCtx | MutationCtx) {
  const authUserId = await getAuthUserId(ctx);
  if (!authUserId) throw new Error("Unauthorized");

  const user = await ctx.db.get(authUserId);
  if (!user || !isAdminUserId(authUserId)) throw new Error("Unauthorized");

  return authUserId;
}

async function isAdmin(ctx: QueryCtx | MutationCtx) {
  const authUserId = await getAuthUserId(ctx);
  if (!authUserId) return false;

  const user = await ctx.db.get(authUserId);
  return !!user && isAdminUserId(authUserId);
}


function isString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function securityEventGroup(eventType: string | undefined, details: string | undefined) {
  const type = String(eventType || "").toLowerCase();
  const note = String(details || "").toLowerCase();
  if (type === "usage_rate_limited") return "Usage bursts";
  if (note.includes("feedback")) return "Feedback bursts";
  if (note.includes("memory")) return "Memory writes";
  if (note.includes("encouragement") || note.includes("shared")) return "Community writes";
  if (note.includes("friend")) return "Friend invites";
  if (note.includes("reaction")) return "Reactions";
  if (note.includes("draft")) return "Draft saves";
  if (note.includes("study")) return "Study saves";
  return "Other blocked writes";
}

function topCounts(values: string[], limit: number) {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
}

function sumCounts(items: Array<{ count: number }>) {
  return items.reduce((total, item) => total + item.count, 0);
}

function topAggregateCounts<T extends { count: number }>(items: T[], labelFor: (item: T) => string | undefined, limit: number) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const label = labelFor(item);
    if (label) counts.set(label, (counts.get(label) || 0) + item.count);
  }
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, count]) => ({ label, count }));
}

function buildPublicFunnel(events: Doc<"publicAnalyticsEvents">[]) {
  const stages = {
    views: new Set<string>(),
    ctaActions: new Set<string>(),
    accountStarts: new Set<string>(),
    studies: new Set<string>()
  };
  for (const event of events) {
    if (!event.funnelId) continue;
    if (event.eventType === "public_page_view") stages.views.add(event.funnelId);
    if (["seo_cta_clicked", "start_study_clicked", "method_page_cta_clicked", "worksheet_cta_clicked"].includes(event.eventType)) stages.ctaActions.add(event.funnelId);
    if (event.eventType === "account_creation_started") stages.accountStarts.add(event.funnelId);
    if (event.eventType === "study_completed") stages.studies.add(event.funnelId);
  }
  const percent = (part: number, whole: number) => whole ? Math.round((part / whole) * 1000) / 10 : 0;
  const viewToCta = [...stages.views].filter((id) => stages.ctaActions.has(id)).length;
  const ctaToStudy = [...stages.ctaActions].filter((id) => stages.studies.has(id)).length;
  return {
    views: stages.views.size,
    ctaActions: stages.ctaActions.size,
    accountStarts: stages.accountStarts.size,
    studies: stages.studies.size,
    viewToCtaPercent: percent(viewToCta, stages.views.size),
    ctaToStudyPercent: percent(ctaToStudy, stages.ctaActions.size)
  };
}

function buildReliabilityOverview(rows: Doc<"reliabilityDaily">[]) {
  const providers = new Map<string, {
    provider: string;
    operation: string;
    requests: number;
    successes: number;
    errors: number;
    durationCount: number;
    durationLt250: number;
    durationLt1000: number;
    durationLt3000: number;
    durationLt8000: number;
    durationGte8000: number;
  }>();
  let clientErrors7d = 0;
  for (const row of rows) {
    if (row.kind === "client_error") {
      clientErrors7d += row.count;
      continue;
    }
    const key = `${row.provider}|${row.operation}`;
    const item = providers.get(key) || { provider: row.provider, operation: row.operation, requests: 0, successes: 0, errors: 0, durationCount: 0, durationLt250: 0, durationLt1000: 0, durationLt3000: 0, durationLt8000: 0, durationGte8000: 0 };
    item.requests += row.count;
    if (row.outcome === "success") item.successes += row.count;
    else item.errors += row.count;
    item.durationCount += row.durationCount;
    item.durationLt250 += row.durationLt250;
    item.durationLt1000 += row.durationLt1000;
    item.durationLt3000 += row.durationLt3000;
    item.durationLt8000 += row.durationLt8000;
    item.durationGte8000 += row.durationGte8000;
    providers.set(key, item);
  }
  const providerRows = Array.from(providers.values()).map((item) => ({
    provider: item.provider,
    operation: item.operation,
    requests: item.requests,
    successRate: item.requests ? Math.round((item.successes / item.requests) * 1000) / 10 : 0,
    p50Ms: histogramPercentile(item, 0.5),
    p95Ms: histogramPercentile(item, 0.95)
  })).sort((a, b) => b.requests - a.requests);
  return {
    totalRequests7d: providerRows.reduce((total, item) => total + item.requests, 0),
    errors7d: Array.from(providers.values()).reduce((total, item) => total + item.errors, 0),
    clientErrors7d,
    providers: providerRows.slice(0, 12)
  };
}

function histogramPercentile(item: { durationCount: number; durationLt250: number; durationLt1000: number; durationLt3000: number; durationLt8000: number; durationGte8000: number }, percentile: number) {
  if (!item.durationCount) return 0;
  const target = Math.ceil(item.durationCount * percentile);
  let cumulative = item.durationLt250;
  if (cumulative >= target) return 250;
  cumulative += item.durationLt1000;
  if (cumulative >= target) return 1_000;
  cumulative += item.durationLt3000;
  if (cumulative >= target) return 3_000;
  cumulative += item.durationLt8000;
  if (cumulative >= target) return 8_000;
  return 8_000;
}

function utcDayKey(timestamp: number) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

function analyticsDimensionKey(dayKey: string, values: Array<string | undefined>) {
  return JSON.stringify([dayKey, ...values.map((value) => value || null)]).slice(0, 500);
}

function allowedDimension(value: string | undefined, allowed: Set<string>) {
  const cleaned = clampOptionalText(value, 80);
  return cleaned && allowed.has(cleaned) ? cleaned : undefined;
}

async function incrementUsageDaily(
  ctx: MutationCtx,
  event: { eventType: string; methodId?: string; translation?: string; tab?: string; book?: string; createdAt: number }
) {
  const dayKey = utcDayKey(event.createdAt);
  const dimensionKey = analyticsDimensionKey(dayKey, [event.eventType, event.methodId, event.translation, event.tab, event.book]);
  const existing = await ctx.db.query("usageAnalyticsDaily").withIndex("by_dimension_key", (q) => q.eq("dimensionKey", dimensionKey)).unique();
  if (existing) {
    await ctx.db.patch(existing._id, { count: existing.count + 1, updatedAt: event.createdAt });
    return;
  }
  await ctx.db.insert("usageAnalyticsDaily", {
    dayKey,
    dimensionKey,
    eventType: event.eventType,
    methodId: event.methodId,
    translation: event.translation,
    tab: event.tab,
    book: event.book,
    count: 1,
    updatedAt: event.createdAt
  });
}

async function incrementPublicDaily(
  ctx: MutationCtx,
  event: { eventType: Doc<"publicAnalyticsEvents">["eventType"]; pagePath?: string; source?: string; ctaTarget?: string; methodId?: string; createdAt: number }
) {
  const dayKey = utcDayKey(event.createdAt);
  const dimensionKey = analyticsDimensionKey(dayKey, [event.eventType, event.pagePath, event.source, event.ctaTarget, event.methodId]);
  const existing = await ctx.db.query("publicAnalyticsDaily").withIndex("by_dimension_key", (q) => q.eq("dimensionKey", dimensionKey)).unique();
  if (existing) {
    await ctx.db.patch(existing._id, { count: existing.count + 1, updatedAt: event.createdAt });
    return;
  }
  await ctx.db.insert("publicAnalyticsDaily", {
    dayKey,
    dimensionKey,
    eventType: event.eventType,
    pagePath: event.pagePath,
    source: event.source,
    ctaTarget: event.ctaTarget,
    methodId: event.methodId,
    count: 1,
    updatedAt: event.createdAt
  });
}

async function incrementReliabilityDaily(
  ctx: MutationCtx,
  event: {
    kind: "client_error" | "provider_request";
    surface?: string;
    provider: string;
    operation: string;
    outcome: "success" | "error" | "timeout";
    durationMs?: number;
    errorCode?: "network" | "http_4xx" | "http_5xx" | "timeout" | "unknown";
    createdAt: number;
  }
) {
  const dayKey = utcDayKey(event.createdAt);
  const dimensionKey = analyticsDimensionKey(dayKey, [event.kind, event.surface, event.provider, event.operation, event.outcome, event.errorCode]);
  const duration = event.durationMs;
  const increments = {
    count: 1,
    durationCount: duration === undefined ? 0 : 1,
    durationSumMs: duration || 0,
    durationLt250: duration !== undefined && duration < 250 ? 1 : 0,
    durationLt1000: duration !== undefined && duration >= 250 && duration < 1_000 ? 1 : 0,
    durationLt3000: duration !== undefined && duration >= 1_000 && duration < 3_000 ? 1 : 0,
    durationLt8000: duration !== undefined && duration >= 3_000 && duration < 8_000 ? 1 : 0,
    durationGte8000: duration !== undefined && duration >= 8_000 ? 1 : 0
  };
  const existing = await ctx.db.query("reliabilityDaily").withIndex("by_dimension_key", (q) => q.eq("dimensionKey", dimensionKey)).unique();
  if (existing) {
    await ctx.db.patch(existing._id, {
      count: existing.count + increments.count,
      durationCount: existing.durationCount + increments.durationCount,
      durationSumMs: existing.durationSumMs + increments.durationSumMs,
      durationLt250: existing.durationLt250 + increments.durationLt250,
      durationLt1000: existing.durationLt1000 + increments.durationLt1000,
      durationLt3000: existing.durationLt3000 + increments.durationLt3000,
      durationLt8000: existing.durationLt8000 + increments.durationLt8000,
      durationGte8000: existing.durationGte8000 + increments.durationGte8000,
      updatedAt: event.createdAt
    });
    return;
  }
  await ctx.db.insert("reliabilityDaily", {
    dayKey,
    dimensionKey,
    kind: event.kind,
    surface: event.surface,
    provider: event.provider,
    operation: event.operation,
    outcome: event.outcome,
    errorCode: event.errorCode,
    ...increments,
    updatedAt: event.createdAt
  });
}

function incrementProfileStats(
  profileStats: Map<string, { studies: number; drafts: number; checkins: number; memoryVerses: number; feedback: number; events: number; lastActiveAt: number }>,
  items: { profileId: Id<"profiles">; [key: string]: unknown }[],
  countKey: "studies" | "drafts" | "checkins" | "memoryVerses" | "feedback" | "events",
  timestampKey: string
) {
  for (const item of items) {
    const stats = profileStats.get(item.profileId);
    if (!stats) continue;

    stats[countKey] += 1;
    const timestamp = item[timestampKey];
    if (typeof timestamp === "number" && Number.isFinite(timestamp)) {
      stats.lastActiveAt = Math.max(stats.lastActiveAt, timestamp);
    }
  }
}

function clampText(value: string | undefined, maxLength: number) {
  return (value || "").trim().slice(0, maxLength);
}

function clampOptionalText(value: string | undefined, maxLength: number) {
  const cleaned = clampText(value, maxLength);
  return cleaned || undefined;
}

function sanitizePublicPath(value: string | undefined) {
  const cleaned = clampText(value, 160);
  if (!cleaned?.startsWith("/")) return undefined;
  try {
    const url = new URL(cleaned, "https://biblestudytutor.org");
    if (/^\/(?:account|admin|journal|accountability|community)(?:\/|$)/i.test(url.pathname)) return undefined;

    const safeParams = new URLSearchParams();
    const tab = url.searchParams.get("tab");
    if (tab && ["home", "study", "bible", "plans", "methods", "memory", "help"].includes(tab)) {
      safeParams.set("tab", tab);
    }
    const method = url.searchParams.get("method");
    if (method && /^[a-z0-9-]{1,40}$/i.test(method)) {
      safeParams.set("method", method);
    }
    const query = safeParams.toString();
    return `${url.pathname || "/"}${query ? `?${query}` : ""}`.slice(0, 160);
  } catch {
    return undefined;
  }
}

function sanitizeFunnelId(value: string | undefined) {
  const cleaned = clampText(value, 64);
  return /^[A-Za-z0-9-]{16,64}$/.test(cleaned) ? cleaned : undefined;
}

function sanitizeCtaTarget(value: string | undefined) {
  const cleaned = clampOptionalText(value, 160);
  if (!cleaned) return undefined;
  if (cleaned.startsWith("/")) return sanitizePublicPath(cleaned);
  try {
    const url = new URL(cleaned);
    if (!["biblestudytutor.org", "www.biblestudytutor.org"].includes(url.hostname)) return undefined;
    return sanitizePublicPath(`${url.pathname}${url.search}`);
  } catch {
    return undefined;
  }
}

function clampNumber(value: number | undefined, min: number, max: number) {
  if (value === undefined) return undefined;
  if (!Number.isFinite(value)) return undefined;
  return Math.max(min, Math.min(max, Math.round(value)));
}

async function localProfileHasSavedContent(ctx: QueryCtx | MutationCtx, profileId: Id<"profiles">) {
  const profile = await ctx.db.get(profileId);
  if (profile?.authUserId) return true;
  if (profile?.recoveryDigest) return true;
  // Legacy reader state predates the separate reader tables.
  const legacy = profile?.bibleReaderState;
  if (legacy && ((legacy.history?.length ?? 0) > 0 || Object.values(legacy.readChapters ?? {}).some((chapters) => chapters.length > 0) || (legacy.bookmarks?.length ?? 0) > 0 || legacy.readingPlanProgress?.activePlanId || (legacy.readingPlanProgress?.followedPlanIds?.length ?? 0) > 0 || (legacy.readingPlanProgress?.completedDays?.length ?? 0) > 0 || (legacy.readingPlanProgress?.customPlans?.length ?? 0) > 0)) return true;
  const reader = await ctx.db.query("bibleReaderStates").withIndex("by_profile", (q) => q.eq("profileId", profileId)).first();
  if (reader && ((reader.history?.length ?? 0) > 0 || Object.values(reader.readChapters ?? {}).some((chapters) => chapters.length > 0) || reader.activePlanId || (reader.followedPlanIds?.length ?? 0) > 0 || Object.keys(reader.completedPlanDates ?? {}).length > 0)) return true;
  if (await ctx.db.query("personalEntries").withIndex("by_profile", q => q.eq("profileId", profileId)).first()) return true;
  const [sessions, drafts, checkins, memoryVerses, memoryHistory, feedback, circles, members, requestedFriends, receivedFriends, posts, reactions, deletionRequests, bookmarks, highlights, customPlans, completions] = await Promise.all([
    ctx.db.query("sessions").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("drafts").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("checkins").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("memoryVerses").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("memoryHistory").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("feedback").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("communityCircles").withIndex("by_owner_profile", (q) => q.eq("ownerProfileId", profileId)).take(1),
    ctx.db.query("communityMembers").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("communityFriends").withIndex("by_requester", (q) => q.eq("requesterProfileId", profileId)).take(1),
    ctx.db.query("communityFriends").withIndex("by_recipient", (q) => q.eq("recipientProfileId", profileId)).take(1),
    ctx.db.query("communityPosts").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("communityReactions").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("accountDeletionRequests").withIndex("by_profile_status", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("bibleBookmarks").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("bibleVerseHighlights").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("customBibleReadingPlans").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1),
    ctx.db.query("bibleReadingPlanCompletions").withIndex("by_profile", (q) => q.eq("profileId", profileId)).take(1)
  ]);

  return [sessions, drafts, checkins, memoryVerses, memoryHistory, feedback, circles, members, requestedFriends, receivedFriends, posts, reactions, deletionRequests, bookmarks, highlights, customPlans, completions].some((items) => items.length > 0);
}

const CLEANUP_BATCH_SIZE = 40;

type ProfileCleanupPhase =
  | "ownedCircles"
  | "authoredPosts"
  | "receivedPosts"
  | "reactions"
  | "memberships"
  | "requestedFriends"
  | "receivedFriends"
  | "sessions"
  | "drafts"
  | "checkins"
  | "memoryVerses"
  | "memoryHistory"
  | "feedback"
  | "usageEvents"
  | "securityEvents"
  | "bookmarks"
  | "highlights"
  | "customPlans"
  | "planCompletions"
  | "dailyStats"
  | "notifications"
  | "deletionRequests"
  | "singletonData"
  | "authAccounts"
  | "authSessions"
  | "profile";

const PROFILE_CLEANUP_PHASES: ProfileCleanupPhase[] = [
  "ownedCircles",
  "authoredPosts",
  "receivedPosts",
  "reactions",
  "memberships",
  "requestedFriends",
  "receivedFriends",
  "sessions",
  "drafts",
  "checkins",
  "memoryVerses",
  "memoryHistory",
  "feedback",
  "usageEvents",
  "securityEvents",
  "bookmarks",
  "highlights",
  "customPlans",
  "planCompletions",
  "dailyStats",
  "notifications",
  "deletionRequests",
  "singletonData",
  "authAccounts",
  "authSessions",
  "profile"
];

async function enqueueProfileCleanupJob(
  ctx: MutationCtx,
  args: {
    profileId: Id<"profiles">;
    authUserId?: Id<"users">;
    deletionRequestId?: Id<"accountDeletionRequests">;
    requestedBy?: Id<"users">;
    cleanupReason?: "automatic_empty_local" | "admin_empty_local";
  }
) {
  const pending = await ctx.db
    .query("cleanupJobs")
    .withIndex("by_profile_and_status", (q) => q.eq("profileId", args.profileId).eq("status", "pending"))
    .first();
  const running = pending
    ? null
    : await ctx.db
        .query("cleanupJobs")
        .withIndex("by_profile_and_status", (q) => q.eq("profileId", args.profileId).eq("status", "running"))
        .first();
  const existing = pending || running;
  if (existing) {
    if (args.authUserId || args.deletionRequestId || args.requestedBy) {
      await ctx.db.patch(existing._id, {
        authUserId: args.authUserId ?? existing.authUserId,
        deletionRequestId: args.deletionRequestId ?? existing.deletionRequestId,
        requestedBy: args.requestedBy ?? existing.requestedBy,
        cleanupReason: args.deletionRequestId ? undefined : existing.cleanupReason,
        updatedAt: Date.now()
      });
    }
    return { jobId: existing._id, created: false };
  }

  const now = Date.now();
  const jobId = await ctx.db.insert("cleanupJobs", {
    kind: "profile",
    profileId: args.profileId,
    authUserId: args.authUserId,
    deletionRequestId: args.deletionRequestId,
    requestedBy: args.requestedBy,
    cleanupReason: args.cleanupReason,
    phase: PROFILE_CLEANUP_PHASES[0],
    status: "pending",
    createdAt: now,
    updatedAt: now
  });
  await ctx.scheduler.runAfter(0, internal.insights.runCleanupJob, { jobId });
  return { jobId, created: true };
}

export const runCleanupJob = internalMutation({
  args: { jobId: v.id("cleanupJobs") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job || job.status === "complete") return null;

    if (job.cleanupReason) {
      const profile = job.profileId ? await ctx.db.get(job.profileId) : null;
      const lastUseOrGrace = Math.max(profile?.lastSeenAt ?? 0, profile?.retentionGraceStartedAt ?? 0);
      if (!profile || profile.authUserId
        || (job.cleanupReason === "automatic_empty_local" && Date.now() - lastUseOrGrace < EMPTY_LOCAL_RETENTION_MS)
        || await localProfileHasSavedContent(ctx, profile._id)) {
        await ctx.db.patch(job._id, { status: "complete", updatedAt: Date.now() });
        return null;
      }
    }

    await ctx.db.patch(job._id, { status: "running", lastError: undefined, updatedAt: Date.now() });
    try {
      const complete =
        job.kind === "post"
          ? await cleanupPost(ctx, job.postId)
          : job.kind === "circle"
            ? await cleanupCircle(ctx, job.circleId)
            : await cleanupProfilePhase(ctx, job);

      if (complete) {
        await ctx.db.patch(job._id, { status: "complete", updatedAt: Date.now() });
      } else {
        await ctx.db.patch(job._id, { status: "pending", updatedAt: Date.now() });
        await ctx.scheduler.runAfter(0, internal.insights.runCleanupJob, { jobId: job._id });
      }
    } catch (error) {
      const attempts = (job.attempts ?? 0) + 1;
      const shouldRetry = attempts < 3;
      await ctx.db.patch(job._id, {
        status: shouldRetry ? "pending" : "failed",
        attempts,
        lastError: error instanceof Error ? error.message.slice(0, 500) : "Cleanup failed",
        updatedAt: Date.now()
      });
      if (shouldRetry) {
        await ctx.scheduler.runAfter(1000 * attempts, internal.insights.runCleanupJob, { jobId: job._id });
      }
    }
    return null;
  }
});

async function cleanupPost(ctx: MutationCtx, postId: Id<"communityPosts"> | undefined) {
  if (!postId) return true;
  const replies = await ctx.db.query("communityReplies").withIndex("by_postId", q => q.eq("postId", postId)).take(CLEANUP_BATCH_SIZE);
  if (replies.length) {
    await deleteDocuments(ctx, replies);
    return false;
  }
  if (!(await ctx.db.get(postId))) return true;
  const reactions = await ctx.db
    .query("communityReactions")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .take(CLEANUP_BATCH_SIZE);
  if (reactions.length > 0) {
    await deleteDocuments(ctx, reactions);
    return false;
  }
  await ctx.db.delete(postId);
  return true;
}

async function cleanupCircle(ctx: MutationCtx, circleId: Id<"communityCircles"> | undefined) {
  if (!circleId || !(await ctx.db.get(circleId))) return true;
  const prayer = await ctx.db.query("prayerRequests").withIndex("by_circleId", q => q.eq("circleId", circleId)).first();
  if (prayer) {
    await deletePrayer(ctx, prayer._id);
    return false;
  }
  const post = await ctx.db
    .query("communityPosts")
    .withIndex("by_circle_created", (q) => q.eq("circleId", circleId))
    .first();
  if (post) {
    await cleanupPost(ctx, post._id);
    return false;
  }
  const members = await ctx.db
    .query("communityMembers")
    .withIndex("by_circle", (q) => q.eq("circleId", circleId))
    .take(CLEANUP_BATCH_SIZE);
  if (members.length > 0) {
    await deleteDocuments(ctx, members);
    return false;
  }
  await ctx.db.delete(circleId);
  return true;
}

async function cleanupProfilePhase(ctx: MutationCtx, job: Doc<"cleanupJobs">) {
  const profileId = job.profileId;
  if (!profileId) return true;
  const phase = PROFILE_CLEANUP_PHASES.includes(job.phase as ProfileCleanupPhase)
    ? (job.phase as ProfileCleanupPhase)
    : PROFILE_CLEANUP_PHASES[0];

  if (phase === "ownedCircles") {
    const circle = await ctx.db.query("communityCircles").withIndex("by_owner_profile", (q) => q.eq("ownerProfileId", profileId)).first();
    if (circle) {
      await cleanupCircle(ctx, circle._id);
      return false;
    }
  } else if (phase === "authoredPosts") {
    const prayer = await ctx.db.query("prayerRequests").withIndex("by_profileId", q => q.eq("profileId", profileId)).first();
    if (prayer) {
      await deletePrayer(ctx, prayer._id);
      return false;
    }
    const post = await ctx.db.query("communityPosts").withIndex("by_profile_created", (q) => q.eq("profileId", profileId)).first();
    if (post) {
      await cleanupPost(ctx, post._id);
      return false;
    }
  } else if (phase === "receivedPosts") {
    const inbox = await ctx.db.query("prayerInbox").withIndex("by_profileId_answered_saved", q => q.eq("profileId", profileId)).take(CLEANUP_BATCH_SIZE);
    if (inbox.length) {
      await deleteDocuments(ctx, inbox);
      return false;
    }
    const post = await ctx.db.query("communityPosts").withIndex("by_recipient_profile_created", (q) => q.eq("recipientProfileId", profileId)).first();
    if (post) {
      await cleanupPost(ctx, post._id);
      return false;
    }
  } else if (phase === "reactions") {
    if (await deleteProfileBatch(ctx, "communityNotifications", "by_profileId", profileId)) return false;
    if (await deleteProfileBatch(ctx, "communityReplies", "by_profileId", profileId)) return false;
    if (await deleteProfileBatch(ctx, "communityReactions", "by_profile", profileId)) return false;
  } else if (phase === "memberships") {
    if (await deleteProfileBatch(ctx, "communityMembers", "by_profile", profileId)) return false;
  } else if (phase === "requestedFriends") {
    const rows = await ctx.db.query("communityFriends").withIndex("by_requester", (q) => q.eq("requesterProfileId", profileId)).take(CLEANUP_BATCH_SIZE);
    if (rows.length) { await deleteDocuments(ctx, rows); return false; }
  } else if (phase === "receivedFriends") {
    const rows = await ctx.db.query("communityFriends").withIndex("by_recipient", (q) => q.eq("recipientProfileId", profileId)).take(CLEANUP_BATCH_SIZE);
    if (rows.length) { await deleteDocuments(ctx, rows); return false; }
  } else if (phase === "sessions") {
    if (await deleteProfileBatch(ctx, "sessions", "by_profile", profileId)) return false;
  } else if (phase === "drafts") {
    if (await deleteProfileBatch(ctx, "drafts", "by_profile", profileId)) return false;
  } else if (phase === "checkins") {
    if (await deleteProfileBatch(ctx, "personalEntries", "by_profile", profileId)) return false;
    if (await deleteProfileBatch(ctx, "checkins", "by_profile", profileId)) return false;
  } else if (phase === "memoryVerses") {
    if (await deleteProfileBatch(ctx, "memoryVerses", "by_profile", profileId)) return false;
  } else if (phase === "memoryHistory") {
    if (await deleteProfileBatch(ctx, "memoryHistory", "by_profile_created", profileId)) return false;
  } else if (phase === "feedback") {
    if (await deleteProfileBatch(ctx, "feedback", "by_profile_created", profileId)) return false;
  } else if (phase === "usageEvents") {
    if (await deleteProfileBatch(ctx, "usageEvents", "by_profile_created", profileId)) return false;
  } else if (phase === "securityEvents") {
    if (await deleteProfileBatch(ctx, "securityEvents", "by_profile_created", profileId)) return false;
  } else if (phase === "bookmarks") {
    if (await deleteProfileBatch(ctx, "bibleBookmarks", "by_profile", profileId)) return false;
  } else if (phase === "highlights") {
    if (await deleteProfileBatch(ctx, "bibleVerseHighlights", "by_profile", profileId)) return false;
  } else if (phase === "customPlans") {
    if (await deleteProfileBatch(ctx, "customBibleReadingPlans", "by_profile", profileId)) return false;
  } else if (phase === "planCompletions") {
    if (await deleteProfileBatch(ctx, "bibleReadingPlanCompletions", "by_profile", profileId)) return false;
  } else if (phase === "dailyStats") {
    if (await deleteProfileBatch(ctx, "studyDailyStats", "by_profile_and_day_key", profileId)) return false;
  } else if (phase === "notifications") {
    if (await deleteProfileBatch(ctx, "adminNotificationState", "by_profile", profileId)) return false;
  } else if (phase === "deletionRequests") {
    const requests = await ctx.db
      .query("accountDeletionRequests")
      .withIndex("by_profile_status", (q) => q.eq("profileId", profileId))
      .take(CLEANUP_BATCH_SIZE + 1);
    const removable = requests.filter((request) => request._id !== job.deletionRequestId).slice(0, CLEANUP_BATCH_SIZE);
    if (removable.length) { await deleteDocuments(ctx, removable); return false; }
  } else if (phase === "singletonData") {
    const [memoryStats, studyStats, readerState] = await Promise.all([
      ctx.db.query("memoryStats").withIndex("by_profile", (q) => q.eq("profileId", profileId)).unique(),
      ctx.db.query("studyStats").withIndex("by_profile", (q) => q.eq("profileId", profileId)).unique(),
      ctx.db.query("bibleReaderStates").withIndex("by_profile", (q) => q.eq("profileId", profileId)).unique()
    ]);
    await deleteDocuments(ctx, [memoryStats, studyStats, readerState].filter(Boolean));
  } else if (phase === "authAccounts") {
    if (job.authUserId && (await cleanupAuthAccount(ctx, job.authUserId))) return false;
  } else if (phase === "authSessions") {
    if (job.authUserId && (await cleanupAuthSession(ctx, job.authUserId))) return false;
  } else if (phase === "profile") {
    const profile = await ctx.db.get(profileId);
    if (profile) await ctx.db.delete(profileId);
    if (job.authUserId) {
      const user = await ctx.db.get(job.authUserId);
      if (user) await ctx.db.delete(job.authUserId);
    }
    if (job.deletionRequestId) {
      const request = await ctx.db.get(job.deletionRequestId);
      if (request) await ctx.db.patch(request._id, { completedAt: Date.now() });
    }
    return true;
  }

  const phaseIndex = PROFILE_CLEANUP_PHASES.indexOf(phase);
  await ctx.db.patch(job._id, { phase: PROFILE_CLEANUP_PHASES[phaseIndex + 1], updatedAt: Date.now() });
  return false;
}

async function deleteProfileBatch(
  ctx: MutationCtx,
  table: "communityNotifications" | "communityReplies" | "communityReactions" | "communityMembers" | "sessions" | "drafts" | "personalEntries" | "checkins" | "memoryVerses" | "memoryHistory" | "feedback" | "usageEvents" | "securityEvents" | "bibleBookmarks" | "bibleVerseHighlights" | "customBibleReadingPlans" | "bibleReadingPlanCompletions" | "studyDailyStats" | "adminNotificationState",
  index: string,
  profileId: Id<"profiles">
) {
  const rows = await (ctx.db.query(table) as any)
    .withIndex(index, (q: any) => q.eq("profileId", profileId))
    .take(CLEANUP_BATCH_SIZE);
  await deleteDocuments(ctx, rows);
  return rows.length > 0;
}

async function cleanupAuthAccount(ctx: MutationCtx, authUserId: Id<"users">) {
  const account = await ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", authUserId)).first();
  if (!account) return false;
  const codes = await ctx.db.query("authVerificationCodes").withIndex("accountId", (q) => q.eq("accountId", account._id)).take(CLEANUP_BATCH_SIZE);
  if (codes.length) { await deleteDocuments(ctx, codes); return true; }
  await ctx.db.delete(account._id);
  return true;
}

async function cleanupAuthSession(ctx: MutationCtx, authUserId: Id<"users">) {
  const session = await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", authUserId)).first();
  if (!session) return false;
  const tokens = await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", session._id)).take(CLEANUP_BATCH_SIZE);
  if (tokens.length) { await deleteDocuments(ctx, tokens); return true; }
  const verifiers = await ctx.db.query("authVerifiers").filter((q) => q.eq(q.field("sessionId"), session._id)).take(CLEANUP_BATCH_SIZE);
  if (verifiers.length) { await deleteDocuments(ctx, verifiers); return true; }
  await ctx.db.delete(session._id);
  return true;
}

async function deleteDocuments(ctx: MutationCtx, rows: Array<{ _id: any } | null>) {
  for (const row of rows) if (row) await ctx.db.delete(row._id);
}

async function adminUserLabel(ctx: QueryCtx | MutationCtx, id: Id<"users">) {
  const user = await ctx.db.get(id);
  return visibleAuthEmail(user?.email) || user?.name || usernameFromCredential(user?.email) || String(id);
}

async function adminTargetLabel(ctx: QueryCtx | MutationCtx, target: {
  targetProfileId?: Id<"profiles">;
  targetUserId?: Id<"users">;
  targetEmail?: string;
}) {
  if (target.targetEmail) return target.targetEmail;
  if (target.targetProfileId) {
    const profile = await ctx.db.get(target.targetProfileId);
    if (profile?.displayName) return profile.displayName;
  }
  if (target.targetUserId) return await adminUserLabel(ctx, target.targetUserId);
  return target.targetProfileId;
}

async function logAdminAction(
  ctx: MutationCtx,
  args: {
    adminUserId: Id<"users">;
    action: string;
    targetProfileId?: Id<"profiles">;
    targetUserId?: Id<"users">;
    targetEmail?: string;
    targetLabel?: string;
    details?: string;
  }
) {
  const [actorLabel, targetLabel] = await Promise.all([
    adminUserLabel(ctx, args.adminUserId),
    args.targetLabel ?? adminTargetLabel(ctx, args)
  ]);
  await ctx.db.insert("adminAuditLog", {
    adminUserId: args.adminUserId,
    action: clampText(args.action, 80),
    targetProfileId: args.targetProfileId,
    targetUserId: args.targetUserId,
    targetEmail: clampOptionalText(args.targetEmail, 254),
    actorLabel: clampOptionalText(actorLabel, 254),
    targetLabel: clampOptionalText(targetLabel, 254),
    details: clampOptionalText(args.details, 500),
    createdAt: Date.now()
  });
}

// Unlike the overview sample, each scan visits the full signed-in index.
// Only publish a completed scan. A newer run supersedes stale continuations.
async function startJournalSnapshot(ctx: MutationCtx, automatic: boolean) {
  const now = Date.now();
  const today = await journalCounters(ctx, journalDay(now));
  if (today.scanningSince && now - today.scanningSince < 10 * 60_000) return;
  if (!automatic && today.capturedAt && now - today.capturedAt < 60_000) return;
  await ctx.db.patch(today._id, { scanningSince: now });
  await ctx.scheduler.runAfter(0, internal.insights.scanJournalAccounts, {
    rowId: today._id, started: now, cursor: null,
    counts: { accounts: 0, enabled: 0, pending: 0, passwordLinked: 0, writingSync: 0 }
  });
}

export const snapshotJournalAdoption = internalMutation({
  args: {}, returns: v.null(),
  handler: async ctx => {
    await startJournalSnapshot(ctx, true);
    return null;
  }
});

export const refreshJournalAdoption = mutation({
  args: {}, returns: v.null(),
  handler: async ctx => {
    await requireAdminUserId(ctx);
    await startJournalSnapshot(ctx, false);
    return null;
  }
});

export const scanJournalAccounts = internalMutation({
  args: { rowId: v.id("journalAdoptionDaily"), started: v.number(), cursor: v.union(v.null(), v.string()), counts: journalCounts },
  returns: v.null(),
  handler: async (ctx, args) => {
    const today = await ctx.db.get(args.rowId);
    if (today?.scanningSince !== args.started) return null;
    const page = await ctx.db.query("profiles").withIndex("by_auth_user_id", q => q.gt("authUserId", undefined))
      .paginate({ cursor: args.cursor, numItems: 100, maximumBytesRead: 4_000_000 });
    const counts = { ...args.counts };
    for (const p of page.page) {
      const user = p.authUserId;
      if (!user) continue;
      counts.accounts++;
      if (p.writingConsent?.allowed && p.writingConsent.version === WRITING_CONSENT_VERSION) counts.writingSync++;
      if (!p.journalVerifier) continue;
      if (!p.journalReady) { counts.pending++; continue; }
      counts.enabled++;
      if (!p.privateLogin) continue;
      // A password reset or email change makes an old link unusable.
      const account = await ctx.db.query("authAccounts").withIndex("userIdAndProvider", q =>
        q.eq("userId", user).eq("provider", "password")).first();
      if (account?.emailVerified && account.secret && p.privateLogin.binding ===
          bytesToHex(sha256(JSON.stringify([account._id, account.providerAccountId, account.secret])))) counts.passwordLinked++;
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.insights.scanJournalAccounts, { ...args, counts, cursor: page.continueCursor });
    } else {
      await ctx.db.patch(today._id, { snapshot: counts, capturedAt: Date.now(), scanningSince: undefined });
    }
    return null;
  }
});

export const journalAdoption = query({
  args: {},
  returns: v.union(v.null(), v.object({ scanningSince: v.optional(v.number()), rows: v.array(journalDaily) })),
  handler: async ctx => {
    if (!(await isAdmin(ctx))) return null;
    const records = await ctx.db.query("journalAdoptionDaily").withIndex("by_day").order("desc").take(366);
    return {
      scanningSince: records[0]?.scanningSince,
      rows: records.reverse().map(({ day, signups, signupActivations, activations, deactivations, snapshot, capturedAt }) =>
        ({ day, signups, signupActivations, activations, deactivations, snapshot, capturedAt }))
    };
  }
});
