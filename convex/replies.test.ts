/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const paginationOpts = { numItems: 5, cursor: null };
async function fixture() {
  const t = convexTest(schema, modules);
  const people = await t.run(async ctx => Promise.all(["Ari", "Beth", "Chris"].map(async displayName => {
    const authUserId = await ctx.db.insert("users", {});
    const profileId = await ctx.db.insert("profiles", {
      displayName, authUserId, clientKey: "auth:" + displayName, createdAt: 1, updatedAt: 1
    });
    return { profileId, authUserId };
  })));
  const [a, b, c] = people.map(({ profileId, authUserId }) => {
    const session = t.withIdentity({ subject: authUserId + "|session" });
    return {
      profileId, session,
      consent: () => session.mutation(api.journal.setWritingConsent, { profileId, version: WRITING_CONSENT_VERSION, allowed: true }),
      received: async (circleId?: Id<"communityCircles">) =>
        (await session.query(api.community.receivedPosts, { profileId, circleId, paginationOpts })).page,
      replies: async (postId: Id<"communityPosts">) =>
        (await session.query(api.community.replies, { profileId, postId, paginationOpts })).page
    };
  });
  await a.consent();
  async function connect(person: typeof b) {
    const friendCode = await person.session.mutation(api.community.ensureFriendCode, { profileId: person.profileId });
    const friendId = await a.session.mutation(api.community.inviteFriendByCode, { profileId: a.profileId, friendCode });
    await person.session.mutation(api.community.acceptFriend, { profileId: person.profileId, friendId });
    return friendId;
  }
  return { t, a, b, c, connect };
}

test("each direct copy has its own replies and only the reply author can edit or delete", async () => {
  const { t, a, b, c, connect } = await fixture();
  const friendId = await connect(b);
  const friendIds = [friendId, await connect(c)];
  const { postIds: [postId, other] } = await a.session.mutation(api.community.shareInsight, {
    profileId: a.profileId, friendIds, note: "Psalm 23"
  });
  const args = { postId, profileId: b.profileId, note: " Thank you " };
  await expect(b.session.mutation(api.community.saveReply, args)).rejects.toThrow(/sync/);
  await b.consent();
  await c.consent();
  await expect(t.query(api.community.replies, { postId, profileId: b.profileId, paginationOpts })).rejects.toThrow();
  await expect(c.session.mutation(api.community.saveReply, args)).rejects.toThrow();
  await expect(c.session.mutation(api.community.saveReply, { ...args, profileId: c.profileId })).rejects.toThrow();
  for (const note of [" ", "x".repeat(1201)]) {
    await expect(b.session.mutation(api.community.saveReply, { ...args, note })).rejects.toThrow();
  }
  const replyId = await b.session.mutation(api.community.saveReply, args);
  expect(await b.received()).toMatchObject([{ _id: postId, hasReplies: true }]);
  expect(await c.received()).toMatchObject([{ _id: other, hasReplies: false }]);
  expect(await c.replies(postId)).toEqual([]);
  expect(await c.replies(other)).toEqual([]);
  expect(await a.replies(postId)).toMatchObject([{ authorName: "Beth", note: "Thank you", mine: false }]);
  await expect(a.session.mutation(api.community.saveReply, { ...args, replyId, profileId: a.profileId })).rejects.toThrow();
  await expect(a.session.mutation(api.community.deleteReply, { postId, replyId, profileId: a.profileId })).rejects.toThrow();
  await b.session.mutation(api.community.saveReply, { ...args, replyId, note: "Thanks for sharing." });
  expect(await b.replies(postId)).toMatchObject([{ mine: true, editedAt: expect.any(Number), note: "Thanks for sharing." }]);
  await b.session.mutation(api.community.deleteReply, { postId, replyId, profileId: b.profileId });
  expect(await a.replies(postId)).toEqual([]);
  await b.session.mutation(api.community.saveReply, args);
  await b.session.mutation(api.community.removeFriend, { profileId: b.profileId, friendId });
  expect(await b.received()).toEqual([]);
  await connect(b);
  expect(await b.replies(postId)).toEqual([]);
  await expect(b.session.mutation(api.community.saveReply, args)).rejects.toThrow();
});

test("circle threads exclude outsiders, later members and rejoining members", async () => {
  const { a, b, c } = await fixture();
  const profileId = a.profileId;
  const { circleId, inviteCode } = await a.session.mutation(api.community.createCircle, { profileId, name: "Group" });
  const join = { profileId: b.profileId, inviteCode };
  await b.session.mutation(api.community.joinCircle, join);
  const { postIds: [postId] } = await a.session.mutation(api.community.shareCheckin, { profileId, circleId, note: "Encouragement" });
  await b.consent();
  await b.session.mutation(api.community.saveReply, { profileId: b.profileId, postId, note: "Romans 8:28" });
  expect(await b.received(circleId)).toHaveLength(1);
  expect(await a.replies(postId)).toHaveLength(1);
  expect(await c.received(circleId)).toEqual([]);
  await c.session.mutation(api.community.joinCircle, { profileId: c.profileId, inviteCode });
  expect(await c.replies(postId)).toEqual([]);
  await b.session.mutation(api.community.leaveCircle, { profileId: b.profileId, circleId });
  expect(await b.replies(postId)).toEqual([]);
  await b.session.mutation(api.community.joinCircle, join);
  expect(await b.session.query(api.community.replyContext, { profileId: b.profileId, postId })).toBeNull();
});

test("recipients see only the shared copy, and deleting a check-in drains its whole thread", async () => {
  vi.useFakeTimers();
  try {
    const { t, a, b, connect } = await fixture();
    const profileId = a.profileId;
    const checkinId = await a.session.mutation(api.accountability.saveCheckin, { profileId, mood: "check-in", note: "Private text" });
    expect(await b.received()).toEqual([]);
    const { postIds: [postId] } = await a.session.mutation(api.community.shareCheckin, {
      profileId, checkinId, friendIds: [await connect(b)], note: "Shared text"
    });
    expect(await b.received()).toMatchObject([{ note: "Shared text" }]);
    expect(await b.session.query(api.community.replyContext, { profileId: b.profileId, postId })).toMatchObject({ note: "Shared text" });
    await t.run(async ctx => {
      for (let i = 0; i < 42; i++) await ctx.db.insert("communityReplies", {
        profileId, postId, authorName: "Ari", note: String(i), createdAt: Date.now()
      });
    });
    expect(await b.replies(postId)).toHaveLength(5);
    const history = await a.session.query(api.accountability.recentCheckins, { profileId });
    expect(history[0].sharedTo[0].hasReplies).toBe(true);
    await a.session.mutation(api.accountability.deleteCheckin, { profileId, checkinId });
    expect(await b.replies(postId)).toEqual([]);
    await t.finishAllScheduledFunctions(() => vi.runAllTimers());
    expect(await t.run(ctx => ctx.db.query("communityReplies").first())).toBeNull();
  } finally { vi.useRealTimers(); }
});
