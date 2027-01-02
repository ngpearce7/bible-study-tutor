/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test } from "vitest";
import schema from "./schema";
import { api } from "./_generated/api";

const modules = import.meta.glob("./**/*.ts");

afterEach(() => { delete process.env.ADMIN_USER_IDS; });

test("admin directory shows email verification only for the confirmed current address", async () => {
  const t = convexTest(schema, modules);
  const adminId = await t.run((ctx) => ctx.db.insert("users", {}));
  process.env.ADMIN_USER_IDS = adminId;
  await t.run(async (ctx) => {
    for (const [index, email, verified] of [
      [1, "verified@example.org", "verified@example.org"],
      [2, "pending@example.org", undefined],
      [3, "changed@example.org", "old@example.org"],
      [4, "reader@username.biblestudytutor.local", "reader@username.biblestudytutor.local"]
    ] as const) {
      const userId = await ctx.db.insert("users", { email });
      await ctx.db.insert("authAccounts", { userId, provider: "password", providerAccountId: email, ...(verified ? { emailVerified: verified } : {}) });
      await ctx.db.insert("profiles", { authUserId: userId, clientKey: `auth:${userId}`, displayName: `User ${index}`, createdAt: index, updatedAt: index });
    }
  });

  const args = { paginationOpts: { numItems: 10, cursor: null } };
  const admin = t.withIdentity({ subject: `${adminId}|session` });
  const page = await admin.query(api.insights.adminUsersPage, args);
  expect(Object.fromEntries(page.page.map((user) => [user.displayName, user.emailVerified]))).toEqual({
    "User 1": true,
    "User 2": false,
    "User 3": false,
    "User 4": false
  });
  expect((await t.query(api.insights.adminUsersPage, args)).page).toEqual([]);
});

test("admin directory includes saved plan days and distinguishes bookmarks from notes", async () => {
  const t = convexTest(schema, modules);
  const adminId = await t.run((ctx) => ctx.db.insert("users", {}));
  process.env.ADMIN_USER_IDS = adminId;
  await t.run(async (ctx) => {
    const profileId = await ctx.db.insert("profiles", {
      clientKey: "local:reader", displayName: "Reader", createdAt: 1, updatedAt: 1
    });
    await ctx.db.insert("bibleReaderStates", {
      profileId, revision: 1, updatedAt: 1, bookmarksMigrated: true, plansMigrated: true,
      followedPlanIds: ["wisdom"], readChapters: { John: [1, 2] }
    });
    await ctx.db.insert("bibleReadingPlanCompletions", {
      profileId, planId: "wisdom", completedDays: [1, 2, 3], updatedAt: 1
    });
    await ctx.db.insert("bibleBookmarks", {
      profileId, bookmarkId: "note", book: "John", chapter: 1, reference: "John 1:1",
      bookmarked: false, note: "A note", createdAt: "2026-11-08", updatedAt: 1
    });
    await ctx.db.insert("bibleBookmarks", {
      profileId, bookmarkId: "bookmark", book: "John", chapter: 2, reference: "John 2:1",
      bookmarked: true, createdAt: "2026-11-08", updatedAt: 1
    });
  });

  const admin = t.withIdentity({ subject: `${adminId}|session` });
  const page = await admin.query(api.insights.adminUsersPage, { paginationOpts: { numItems: 10, cursor: null } });
  expect(page.page[0]).toMatchObject({
    planReadings: 3, plansFollowing: 1, chaptersRead: 2, bookmarks: 1, bibleNotes: 1
  });
});

test("signed-in pagination skips local profiles and returns the next account page on one request", async () => {
  const t = convexTest(schema, modules);
  const adminId = await t.run((ctx) => ctx.db.insert("users", {}));
  process.env.ADMIN_USER_IDS = adminId;
  await t.run(async (ctx) => {
    for (let index = 0; index < 37; index += 1) {
      const userId = index < 17 ? await ctx.db.insert("users", { email: `reader${index}@example.org` }) : undefined;
      await ctx.db.insert("profiles", {
        ...(userId ? { authUserId: userId } : {}), clientKey: `page:${index}`,
        displayName: `Reader ${index}`, createdAt: index, updatedAt: index
      });
    }
  });
  const admin = t.withIdentity({ subject: `${adminId}|session` });
  const first = await admin.query(api.insights.adminUsersPage, { accountFilter: "signedIn", paginationOpts: { numItems: 15, cursor: null } });
  expect(first.page).toHaveLength(15);
  expect(first.page.every((user) => user.signedIn)).toBe(true);
  expect(first.isDone).toBe(false);
  const next = await admin.query(api.insights.adminUsersPage, { accountFilter: "signedIn", paginationOpts: { numItems: 15, cursor: first.continueCursor } });
  expect(next.page).toHaveLength(2);
  expect(next.isDone).toBe(true);
  expect(new Set([...first.page, ...next.page].map((user) => user.profileId)).size).toBe(17);
  const local = await admin.query(api.insights.adminUsersPage, { accountFilter: "local", paginationOpts: { numItems: 15, cursor: null } });
  expect(local.page).toHaveLength(15);
  expect(local.page.every((user) => !user.signedIn)).toBe(true);
  expect((await t.query(api.insights.adminUsersPage, { accountFilter: "signedIn", paginationOpts: { numItems: 15, cursor: null } })).page).toEqual([]);
});

test("guest breakdown separates content and activity from visits and excludes accounts", async () => {
  const t = convexTest(schema, modules);
  const adminId = await t.run(ctx => ctx.db.insert("users", {}));
  process.env.ADMIN_USER_IDS = adminId;
  const admin = t.withIdentity({ subject: `${adminId}|session` });
  await admin.mutation(api.study.ensureProfile, { intent: "account" });
  await t.mutation(api.study.ensureProfile, { clientKey: "empty" });
  await t.mutation(api.study.restoreGuest, { clientKey: "empty" });
  const activity = await t.mutation(api.study.ensureProfile, { clientKey: "activity" });
  const content = await t.mutation(api.study.ensureProfile, { clientKey: "content" });
  await t.mutation(api.study.saveSession, { expectedDraft: "new", profileId: content, clientKey: "content", passage: "John 1", methodId: "soap", methodName: "SOAP", minutes: 5, answers: [{ stepTitle: "Observe", answer: "The Word was with God." }] });
  await t.run(async ctx => {
    for (const profileId of [activity, content]) await ctx.db.insert("usageEvents", {
      profileId, eventType: "chapter_read", createdAt: Date.now()
    });
  });
  expect(await t.query(api.insights.adminGuestActivity, {})).toBeNull();
  expect(await admin.query(api.insights.adminGuestActivity, {})).toEqual({
    total: 3, saved: 1, activityOnly: 1, empty: 1, sampled: false
  });
});

test("only admins see country estimates and reporting does not change profile activity", async () => {
  const t = convexTest(schema, modules);
  const adminId = await t.run(ctx => ctx.db.insert("users", {}));
  const ownerId = await t.run(ctx => ctx.db.insert("users", {}));
  process.env.ADMIN_USER_IDS = adminId;
  const admin = t.withIdentity({ subject: `${adminId}|session` });
  const owner = t.withIdentity({ subject: `${ownerId}|session` });
  const profileId = await owner.mutation(api.study.ensureProfile, { intent: "account" });
  const before = await t.run(ctx => ctx.db.get(profileId));
  expect((await admin.query(api.insights.adminUserDetail, { profileId }))?.lastWebCountry).toBeUndefined();
  await expect(t.mutation(api.insights.recordWebCountry, { profileId, country: "AU" })).rejects.toThrow("Unauthorized");
  await owner.mutation(api.insights.recordWebCountry, { profileId, country: "AU" });
  const saved = await t.run(ctx => ctx.db.get(profileId));
  expect(saved?.webCountryRecordedAt).toBeTypeOf("number");
  expect(saved?.updatedAt).toBe(before?.updatedAt);
  expect(await owner.query(api.insights.adminUserDetail, { profileId })).toBeNull();
  expect(await owner.query(api.accountability.profile, { profileId })).not.toHaveProperty("lastWebCountry");
  for (const country of ["AU", "XX", "T1", "ZZ", "Sydney", "192.0.2.1"]) {
    await owner.mutation(api.insights.recordWebCountry, { profileId, country });
  }
  expect(await t.run(ctx => ctx.db.get(profileId))).toEqual(saved);
  const args = { paginationOpts: { numItems: 10, cursor: null } };
  expect((await admin.query(api.insights.adminUsersPage, args)).page[0].lastWebCountry).toBe("AU");
  await owner.mutation(api.insights.recordWebCountry, { profileId, country: "NZ" });
  expect((await admin.query(api.insights.adminUserDetail, { profileId }))?.lastWebCountry).toBe("NZ");
});

test("guest country updates require the matching device key and do not create profiles", async () => {
  const t = convexTest(schema, modules);
  const clientKey = "test-device";
  const profileId = await t.mutation(api.study.ensureProfile, { clientKey, intent: "createGuest" });
  await expect(t.mutation(api.insights.recordWebCountry, { profileId, clientKey: "other", country: "GB" })).rejects.toThrow("Unauthorized");
  await t.mutation(api.insights.recordWebCountry, { profileId, clientKey, country: "GB" });
  expect(await t.run(ctx => ctx.db.get(profileId))).toMatchObject({ lastWebCountry: "GB" });
  expect(await t.run(ctx => ctx.db.query("profiles").take(2))).toHaveLength(1);
});
