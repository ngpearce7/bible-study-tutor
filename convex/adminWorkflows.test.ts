/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const paginationOpts = { numItems: 15, cursor: null };

async function adminFixture() {
  const t = convexTest(schema, modules);
  const adminId = await t.run((ctx) => ctx.db.insert("users", { email: "operator@example.org" }));
  process.env.ADMIN_USER_IDS = adminId;
  return { t, admin: t.withIdentity({ subject: `${adminId}|session` }) };
}

afterEach(() => {
  delete process.env.ADMIN_USER_IDS;
  vi.useRealTimers();
});

test("admin sees a profile once in the security queue and a later event needs a fresh review", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(100_000_000);
  const { t, admin } = await adminFixture();
  const profileId = await t.run(async (ctx) => {
    const profileId = await ctx.db.insert("profiles", { clientKey: "security", displayName: "Reader", createdAt: 1, updatedAt: 1 });
    for (const createdAt of [1, 2, 3]) await ctx.db.insert("securityEvents", { profileId, eventType: "usage_rate_limited", createdAt });
    return profileId;
  });

  expect((await admin.query(api.insights.adminInbox, {}))?.securityPreview).toMatchObject([{ profileId, createdAt: 3 }]);
  const page = await admin.query(api.insights.adminSecurityPage, { review: "unreviewed", paginationOpts: { ...paginationOpts, numItems: 1 } });
  expect(page.page).toMatchObject([{ profileId, createdAt: 3 }]);
  expect((await admin.query(api.insights.adminSecurityPage, { review: "all", paginationOpts: { ...paginationOpts, cursor: page.continueCursor } })).page).toEqual([]);
  await admin.mutation(api.insights.markProfileSecurityReviewedAsAdmin, { profileId });
  expect((await admin.query(api.insights.adminSecurityPage, { review: "unreviewed", paginationOpts })).page).toEqual([]);
  expect((await admin.query(api.insights.adminInbox, {}))?.unreviewedSecurity).toBe(0);

  await t.run((ctx) => ctx.db.insert("securityEvents", { profileId, eventType: "usage_rate_limited", createdAt: Date.now() + 1 }));
  expect((await admin.query(api.insights.adminInbox, {}))?.unreviewedSecurity).toBe(1);
  expect((await admin.query(api.insights.adminSecurityPage, { review: "unreviewed", paginationOpts })).page).toMatchObject([{ profileId, unreviewed: true }]);
  expect(await t.query(api.insights.adminInbox, {})).toBeNull();
});

test("admin deletion history tracks queued work, completion, and failures", async () => {
  vi.useFakeTimers();
  const { t, admin } = await adminFixture();
  const ids = await t.run(async (ctx) => {
    const profileId = await ctx.db.insert("profiles", { displayName: "Reader", clientKey: "reader", createdAt: 1, updatedAt: 1 });
    const pending = await ctx.db.insert("accountDeletionRequests", { profileId, displayName: "Reader", status: "pending", requestedAt: 1 });
    const failedProfileId = await ctx.db.insert("profiles", { displayName: "Other reader", clientKey: "failed", createdAt: 1, updatedAt: 1 });
    const failed = await ctx.db.insert("accountDeletionRequests", { profileId: failedProfileId, displayName: "Other reader", status: "approved", requestedAt: 2 });
    await ctx.db.insert("cleanupJobs", {
      kind: "profile", phase: "profile", deletionRequestId: failed, profileId: failedProfileId, status: "failed", createdAt: 3, updatedAt: 4
    });
    return { pending, failed };
  });
  const rows = (status: "pending" | "processing" | "completed" | "failed") => admin.query(api.insights.adminDeletionPage, { status, paginationOpts });
  expect((await rows("pending")).page).toMatchObject([{ _id: ids.pending, status: "pending" }]);
  expect(await admin.mutation(api.insights.approveDeletionRequestAsAdmin, { requestId: ids.pending })).toBe(true);
  expect((await rows("processing")).page).toMatchObject([{ _id: ids.pending, status: "processing" }]);
  expect((await rows("failed")).page).toMatchObject([{ _id: ids.failed, status: "failed", jobUpdatedAt: 4 }]);

  await t.finishAllScheduledFunctions(() => vi.runAllTimers());
  expect((await rows("completed")).page).toMatchObject([{ _id: ids.pending, status: "completed", completedAt: expect.any(Number) }]);
  expect((await rows("processing")).page).toEqual([]);
  expect((await t.query(api.insights.adminDeletionPage, { paginationOpts })).page).toEqual([]);
});

test("feedback triage filters and sorts together, and internal notes are restricted and audited", async () => {
  const { t, admin } = await adminFixture();
  const ids = await t.run(async (ctx) => {
    const profileId = await ctx.db.insert("profiles", { clientKey: "feedback", displayName: "Reader", createdAt: 1, updatedAt: 1 });
    const expected = [];
    for (const [createdAt, category, tab, status] of [
      [8, "bug", "bible", "new"], [2, "bug", "bible", "new"], [3, "suggestion", "bible", "new"],
      [4, "bug", "plans", "new"], [5, "bug", "bible", "reviewed"]
    ] as const) {
      const id = await ctx.db.insert("feedback", { profileId, category, message: "Feedback", tab, status, createdAt });
      if (createdAt === 8 || createdAt === 2) expected.push(id);
    }
    return expected;
  });
  const filters = { tab: "bible", category: "bug", status: "new", order: "asc", paginationOpts } as const;
  const [newerId, olderId] = ids;
  await expect(t.mutation(api.insights.saveAdminFeedbackNote, { feedbackId: olderId, note: "Private" })).rejects.toThrow("Unauthorized");
  expect(await admin.mutation(api.insights.saveAdminFeedbackNote, { feedbackId: olderId, note: "  Issue 42  " })).toBe(true);
  const page = await admin.query(api.insights.adminFeedbackPage, filters);
  expect(page.page).toMatchObject([{ _id: olderId, adminNote: "Issue 42" }, { _id: newerId }]);
  expect((await t.query(api.insights.adminFeedbackPage, filters)).page).toEqual([]);

  const action = "feedback_note_updated";
  const audit = await admin.query(api.insights.adminAuditPage, { action, from: 1, through: Date.now() + 1000, paginationOpts });
  expect(audit.page).toMatchObject([{ action, actorLabel: "operator@example.org", targetLabel: `Feedback · ${olderId}`, details: "Updated internal feedback note" }]);
  expect((await admin.query(api.insights.adminAuditPage, { action, through: 100, paginationOpts })).page).toEqual([]);
});

test("admin guest cleanup previews candidates and completes a single durable run over multiple batches", async () => {
  vi.useFakeTimers();
  const { t, admin } = await adminFixture();
  const { newlySaved, protectedId } = await t.run(async (ctx) => {
    const newlySaved = await ctx.db.insert("profiles", { clientKey: "empty-before-run", displayName: "Empty", createdAt: 1, updatedAt: 1 });
    for (let index = 0; index < 10; index++) {
      await ctx.db.insert("profiles", { clientKey: `empty-${index}`, displayName: "Empty", createdAt: 1, updatedAt: 1 });
    }
    const protectedId = await ctx.db.insert("profiles", { clientKey: "saved", recoveryDigest: "test-digest", displayName: "Protected", createdAt: 1, updatedAt: 1 });
    return { newlySaved, protectedId };
  });

  expect(await admin.query(api.insights.adminCleanupPreview, {})).toEqual({ eligible: 11, kept: 1, scanned: 12, limited: false });
  expect(await t.query(api.insights.adminCleanupPreview, {})).toBeNull();
  await expect(t.mutation(api.insights.startAdminGuestCleanup, {})).rejects.toThrow("Unauthorized");
  const runId = await admin.mutation(api.insights.startAdminGuestCleanup, {});
  expect(await admin.mutation(api.insights.startAdminGuestCleanup, {})).toBe(runId);
  expect((await admin.query(api.insights.adminCleanupHistory, { paginationOpts })).page).toMatchObject([{ _id: runId, status: "running" }]);

  await t.mutation(internal.insights.advanceAdminGuestCleanup, { runId });
  await t.run((ctx) => ctx.db.insert("feedback", {
    profileId: newlySaved, message: "Saved after job queued", category: "suggestion", status: "new", createdAt: Date.now()
  }));
  await t.finishAllScheduledFunctions(() => vi.runAllTimers());
  expect((await admin.query(api.insights.adminCleanupHistory, { paginationOpts })).page).toMatchObject([{
    _id: runId, status: "completed", queued: 11, removed: 10, kept: 2, scanned: 12, failed: 0, pending: 0
  }]);
  expect(await t.run(ctx => ctx.db.get(protectedId))).not.toBeNull();
  expect(await t.run(ctx => ctx.db.get(newlySaved))).not.toBeNull();
});

test("directory lookup supports legacy usernames and filters by recent tracked activity", async () => {
  const { t, admin } = await adminFixture();
  const now = Date.parse("2026-11-28T12:00:00Z");
  const activeProfileId = await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", { email: "reader@username.biblestudytutor.local" });
    const profileId = await ctx.db.insert("profiles", { clientKey: "reader", authUserId: userId, displayName: "Helen", createdAt: 1, updatedAt: 1, suspendedAt: 2 });
    await ctx.db.insert("profiles", { clientKey: "other", displayName: "Inactive", createdAt: 1, updatedAt: 1 });
    await ctx.db.insert("usageEvents", { profileId, eventType: "chapter_read", createdAt: now - 1000 });
    await ctx.db.insert("accountDeletionRequests", { profileId, displayName: "Helen", status: "pending", requestedAt: now - 1000 });
    return profileId;
  });

  for (const directoryFilter of ["active", "suspended", "deletion"] as const) {
    expect((await admin.query(api.insights.adminUsersPage, { directoryFilter, now, paginationOpts })).page).toMatchObject([{ profileId: activeProfileId }]);
  }
  expect(await admin.query(api.insights.adminSearchUsers, { term: "@READER" })).toMatchObject([{ profileId: activeProfileId, username: "reader" }]);
  expect(await admin.query(api.insights.adminSearchUsers, { term: "@READER", accountFilter: "local" })).toEqual([]);
});

test("admin trends count distinct daily profiles and label tracked UTC completions", async () => {
  const { t, admin } = await adminFixture();
  const now = Date.parse("2026-11-28T12:00:00Z");
  await t.run(async (ctx) => {
    const profileId = await ctx.db.insert("profiles", { clientKey: "activity", displayName: "Reader", createdAt: 1, updatedAt: 1 });
    for (const time of ["2026-11-22T00:00:00Z", "2026-11-28T01:00:00Z", "2026-11-28T02:00:00Z", "2026-11-28T13:00:00Z"]) {
      await ctx.db.insert("usageEvents", { profileId, eventType: "chapter_read", createdAt: Date.parse(time) });
    }
    for (const [dayKey, eventType, count] of [
      ["2026-11-21", "study_completed", 10],
      ["2026-11-22", "study_completed", 2],
      ["2026-11-28", "bible_reading_plan_day_completed", 3],
      ["2026-11-28", "bookmark_saved", 6]
    ] as const) {
      await ctx.db.insert("usageAnalyticsDaily", { dayKey, eventType, count, dimensionKey: `${dayKey}:${eventType}`, updatedAt: now });
    }
  });
  const trends = await admin.query(api.insights.adminTrends, { days: 7, now });
  expect(trends).toMatchObject({ days: 7, activeProfilesSampled: false, usageSampled: false });
  expect(trends?.rows).toHaveLength(7);
  expect(trends?.rows[0]).toEqual({ day: "2026-11-22", activeProfiles: 1, completedStudies: 2, planDays: 0 });
  expect(trends?.rows[6]).toEqual({ day: "2026-11-28", activeProfiles: 1, completedStudies: 0, planDays: 3 });
  expect(await t.query(api.insights.adminTrends, { days: 7, now })).toBeNull();
});
