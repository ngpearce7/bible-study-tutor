/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const paginationOpts = { numItems: 6, cursor: null };
async function fixture() {
  const t = convexTest(schema, modules);
  const people = await t.run(async ctx => Promise.all(["Ari", "Beth", "Chris"].map(async displayName => {
    const authUserId = await ctx.db.insert("users", {});
    const profileId = await ctx.db.insert("profiles", {
      displayName, authUserId, clientKey: "auth:" + displayName, createdAt: 1, updatedAt: 1
    });
    return { profileId, authUserId };
  })));
  const [author, friend, other] = people.map(({ profileId, authUserId }) => {
    const session = t.withIdentity({ subject: authUserId + "|session" });
    return {
      profileId, session,
      list: async (view: "Requests" | "My list" | "Answered" = "Requests") =>
        (await session.query(api.community.prayerPage, { profileId, paginationOpts, view })).page
    };
  });
  await author.session.mutation(api.journal.setWritingConsent, { profileId: author.profileId, version: WRITING_CONSENT_VERSION, allowed: true });
  return { t, author, friend, other };
}

test("personal lists, author-only answers, reopening and deletion respect the original audience", async () => {
  const { t, author, friend, other } = await fixture();
  const profileId = author.profileId;
  const friendCode = await friend.session.mutation(api.community.ensureFriendCode, { profileId: friend.profileId });
  const friendId = await author.session.mutation(api.community.inviteFriendByCode, { profileId, friendCode });
  const args = { profileId, note: "Please pray for my interview.", audience: { friendIds: [friendId] } };
  await expect(author.session.mutation(api.community.sharePrayer, args)).rejects.toThrow();
  await friend.session.mutation(api.community.acceptFriend, { profileId: friend.profileId, friendId });
  await expect(friend.session.mutation(api.community.sharePrayer, { ...args, profileId: friend.profileId })).rejects.toThrow(/sync/);
  await expect(author.session.mutation(api.community.sharePrayer, { ...args, note: " " })).rejects.toThrow();
  const requestId = await author.session.mutation(api.community.sharePrayer, args);
  const queryArgs = { profileId, paginationOpts, view: "Requests" as const };
  await expect(t.query(api.community.prayerPage, queryArgs)).rejects.toThrow();
  await expect(other.session.query(api.community.prayerPage, queryArgs)).rejects.toThrow();
  expect(await other.list()).toEqual([]);
  expect(await author.list("My list")).toHaveLength(1);
  expect(await friend.list("My list")).toEqual([]);
  const save = { requestId, profileId: friend.profileId, saved: true };
  await expect(other.session.mutation(api.community.setPraying, { ...save, profileId: other.profileId })).rejects.toThrow();
  await friend.session.mutation(api.community.setPraying, save);
  expect(await friend.list("My list")).toMatchObject([{ saved: true, note: args.note, mine: false }]);
  expect(await author.list()).toMatchObject([{ praying: 1 }]);
  for (const action of ["update", "delete", "answer", "reopen"] as const) {
    await expect(friend.session.mutation(api.community.changePrayer, { requestId, profileId: friend.profileId, action })).rejects.toThrow();
  }
  const change = { requestId, profileId };
  await author.session.mutation(api.community.changePrayer, { ...change, action: "update", note: "It’s tomorrow." });
  await author.session.mutation(api.community.changePrayer, { ...change, action: "answer", note: "It went well." });
  expect(await friend.list("My list")).toEqual([]);
  expect(await friend.list("Answered")).toMatchObject([{ updates: [{ note: "It’s tomorrow." }, { note: "It went well." }] }]);
  await author.session.mutation(api.community.changePrayer, { ...change, action: "reopen" });
  expect(await friend.list("My list")).toHaveLength(1);
  await friend.session.mutation(api.community.setPraying, { ...save, saved: false });
  expect(await author.list()).toMatchObject([{ praying: 0 }]);
  await friend.session.mutation(api.community.removeFriend, { profileId: friend.profileId, friendId });
  const replacement = await author.session.mutation(api.community.inviteFriendByCode, { profileId, friendCode });
  await friend.session.mutation(api.community.acceptFriend, { profileId: friend.profileId, friendId: replacement });
  expect(await friend.list()).toEqual([]);
  await expect(friend.session.mutation(api.community.setPraying, save)).rejects.toThrow();
  await author.session.mutation(api.community.changePrayer, { ...change, action: "delete" });
  expect(await author.list()).toEqual([]);
  expect(await t.run(ctx => ctx.db.query("prayerInbox").first())).toBeNull();
});

test("later circle members and returning members cannot see earlier prayers", async () => {
  const { author, friend, other } = await fixture();
  const profileId = author.profileId;
  const { circleId, inviteCode } = await author.session.mutation(api.community.createCircle, { profileId, name: "Wednesday" });
  const join = { profileId: friend.profileId, inviteCode };
  await friend.session.mutation(api.community.joinCircle, join);
  const requestId = await author.session.mutation(api.community.sharePrayer, { profileId, audience: { circleId }, note: "Please pray." });
  await other.session.mutation(api.community.joinCircle, { profileId: other.profileId, inviteCode });
  expect(await other.list()).toEqual([]);
  await friend.session.mutation(api.community.setPraying, { profileId: friend.profileId, requestId, saved: true });
  expect(await friend.list("My list")).toHaveLength(1);
  await friend.session.mutation(api.community.leaveCircle, { profileId: friend.profileId, circleId });
  expect(await friend.list("My list")).toEqual([]);
  await friend.session.mutation(api.community.joinCircle, join);
  await author.session.mutation(api.community.changePrayer, { profileId, requestId, action: "answer" });
  expect(await friend.list("Answered")).toEqual([]);
  expect(await other.list("Answered")).toEqual([]);
  expect(await author.list("Answered")).toMatchObject([{ praying: 0 }]);
});

test("circle cleanup removes the request and personal list entries", async () => {
  vi.useFakeTimers();
  try {
    const { t, author, friend } = await fixture();
    const profileId = author.profileId;
    const { circleId, inviteCode } = await author.session.mutation(api.community.createCircle, { profileId, name: "Group" });
    await friend.session.mutation(api.community.joinCircle, { profileId: friend.profileId, inviteCode });
    const requestId = await author.session.mutation(api.community.sharePrayer, { profileId, audience: { circleId }, note: "Please pray." });
    await friend.session.mutation(api.community.setPraying, { profileId: friend.profileId, requestId, saved: true });
    await author.session.mutation(api.community.deleteCircle, { profileId, circleId });
    await t.finishAllScheduledFunctions(() => vi.runAllTimers());
    expect(await t.run(ctx => ctx.db.get(requestId))).toBeNull();
    expect(await t.run(ctx => ctx.db.query("prayerInbox").first())).toBeNull();
  } finally { vi.useRealTimers(); }
});
