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
  const newFriend = await connect(b);
  expect(await b.session.query(api.community.feed, { profileId: b.profileId, friendId: newFriend })).toEqual([]);
  await expect(b.session.mutation(api.community.reactToPost, { profileId: b.profileId, postId, reaction: "amen" })).rejects.toThrow();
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
  expect(await c.session.query(api.community.feed, { profileId: c.profileId, circleId })).toEqual([]);
  await b.session.mutation(api.community.leaveCircle, { profileId: b.profileId, circleId });
  expect(await b.replies(postId)).toEqual([]);
  await b.session.mutation(api.community.joinCircle, join);
  expect(await b.session.query(api.community.replyContext, { profileId: b.profileId, postId })).toBeNull();
  expect((await b.session.query(api.community.circleFeedPage, { profileId: b.profileId, circleId, paginationOpts })).page).toEqual([]);
  await expect(b.session.mutation(api.community.reactToPost, { profileId: b.profileId, postId, reaction: "amen" })).rejects.toThrow();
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

test("notification preferences, read state and clearing belong only to the signed-in recipient", async () => {
  const { t, a, b, c } = await fixture();
  const profileId = b.profileId;
  const inbox = () => b.session.query(api.community.notifications, { profileId });
  const unread = () => b.session.query(api.community.hasUnread, { profileId });
  const friendCode = await b.session.mutation(api.community.ensureFriendCode, { profileId });
  const friendId = await a.session.mutation(api.community.inviteFriendByCode, { profileId: a.profileId, friendCode });
  expect((await inbox()).recent).toMatchObject([{ kind: "invite", read: false }]);
  expect(await unread()).toBe(true);
  expect(await t.query(api.community.hasUnread, { profileId })).toBe(false);
  expect(await c.session.query(api.community.hasUnread, { profileId })).toBe(false);
  await expect(t.query(api.community.notifications, { profileId })).rejects.toThrow();
  await expect(c.session.query(api.community.notifications, { profileId })).rejects.toThrow();
  await expect(c.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "mute", muted: true } })).rejects.toThrow();
  await b.session.mutation(api.community.acceptFriend, { profileId, friendId });
  expect(await unread()).toBe(false);
  expect((await a.session.query(api.community.notifications, { profileId: a.profileId })).recent).toMatchObject([{ kind: "accepted" }]);
  const share = () => a.session.mutation(api.community.shareInsight, { profileId: a.profileId, friendIds: [friendId], note: "Sensitive content" });
  const { postIds: [postId] } = await share();
  const first = (await inbox()).recent[0];
  expect(first).toMatchObject({ kind: "post", postId, read: false, friendProfileId: a.profileId });
  expect(first.circleId).toBeUndefined();
  expect(JSON.stringify(await inbox())).not.toMatch(/Sensitive|Ari|Beth/);
  await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "read", id: first.id } });
  expect(await unread()).toBe(false);
  await share();
  await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "clear", through: first.id } });
  expect(await unread()).toBe(true);
  expect((await inbox()).recent).toHaveLength(1);
  await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "mute", group: "posts", muted: true } });
  await share();
  expect(await inbox()).toEqual({ privateFirst: false, muted: ["posts"], recent: [] });
  expect(await b.received()).toHaveLength(3);
  await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "mute", muted: false } });
  expect(await unread()).toBe(false);
  await share();
  expect(await unread()).toBe(true);
  await b.session.mutation(api.community.removeFriend, { profileId, friendId });
  expect(await unread()).toBe(false);
  expect((await inbox()).recent).toEqual([]);
});

test("replies and reactions group by post, and removed activity no longer prompts the author", async () => {
  const { a, b, c, connect } = await fixture();
  const profileId = a.profileId;
  const authorInbox = () => a.session.query(api.community.notifications, { profileId });
  const { postIds: [postId] } = await a.session.mutation(api.community.shareInsight, { profileId, friendIds: [await connect(b)], note: "Reflection" });
  await b.consent();
  const reply = { profileId: b.profileId, postId, note: "Sensitive reply" };
  await b.session.mutation(api.community.saveReply, reply);
  const replyId = await b.session.mutation(api.community.saveReply, reply);
  const reaction = { profileId: b.profileId, postId, reaction: "amen" as const };
  await b.session.mutation(api.community.reactToPost, reaction);
  const recent = (await authorInbox()).recent;
  expect(recent.map(n => n.kind)).toEqual(["reaction", "reply", "accepted"]);
  expect(recent.map(n => n.friendProfileId)).toEqual([b.profileId, b.profileId, undefined]);
  expect(JSON.stringify(recent)).not.toContain(reply.note);
  expect((await c.session.query(api.community.notifications, { profileId: c.profileId })).recent).toEqual([]);
  await b.session.mutation(api.community.reactToPost, reaction);
  await b.session.mutation(api.community.deleteReply, { profileId: b.profileId, postId, replyId });
  expect((await authorInbox()).recent.map(n => n.kind)).toEqual(["accepted"]);
  await a.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "readAll", through: recent[0].id } });
  expect(await a.session.query(api.community.hasUnread, { profileId })).toBe(false);
});

test("circle and prayer alerts have no text, exclude later members and disappear on leaving", async () => {
  vi.useFakeTimers();
  try {
    const { t, a, b, c } = await fixture();
    const profileId = a.profileId;
    const inbox = () => b.session.query(api.community.notifications, { profileId: b.profileId });
    const { circleId, inviteCode } = await a.session.mutation(api.community.createCircle, { profileId, name: "Friends" });
    await b.session.mutation(api.community.joinCircle, { profileId: b.profileId, inviteCode });
    await a.session.mutation(api.community.shareCheckin, { profileId, circleId, note: "Confidential post" });
    const requestId = await a.session.mutation(api.community.sharePrayer, { profileId, audience: { circleId }, note: "Confidential prayer" });
    await c.session.mutation(api.community.joinCircle, { profileId: c.profileId, inviteCode });
    await t.finishAllScheduledFunctions(() => vi.runAllTimers());
    expect((await inbox()).recent.map(n => n.kind).sort()).toEqual(["post", "prayer"]);
    for (const alert of (await inbox()).recent) {
      expect(alert.circleId).toBe(circleId);
      expect(alert.friendProfileId).toBeUndefined();
    }
    await a.session.mutation(api.community.changePrayer, { profileId, requestId, action: "update", note: "Confidential update" });
    expect((await inbox()).recent[0].kind).toBe("update");
    await a.session.mutation(api.community.changePrayer, { profileId, requestId, action: "answer" });
    expect((await inbox()).recent.map(n => n.kind)).toEqual(["answered", "post"]);
    expect(JSON.stringify(await inbox())).not.toContain("Confidential");
    const query = { focusId: requestId, view: "Requests" as const, paginationOpts };
    expect((await b.session.query(api.community.prayerPage, { ...query, profileId: b.profileId })).page).toHaveLength(1);
    expect((await c.session.query(api.community.prayerPage, { ...query, profileId: c.profileId })).page).toEqual([]);
    expect((await c.session.query(api.community.notifications, { profileId: c.profileId })).recent).toEqual([]);
    expect((await a.session.query(api.community.notifications, { profileId })).recent).toEqual([]);
    await b.session.mutation(api.community.leaveCircle, { profileId: b.profileId, circleId });
    expect((await inbox()).recent).toEqual([]);
    expect(await b.session.query(api.community.hasUnread, { profileId: b.profileId })).toBe(false);
  } finally { vi.useRealTimers(); }
});

test("notifications are bounded, and muting all categories keeps the underlying activity intact", async () => {
  const { a, b, connect } = await fixture();
  const friendId = await connect(b);
  const profileId = b.profileId;
  const inbox = () => b.session.query(api.community.notifications, { profileId });
  const share = () => a.session.mutation(api.community.sharePrayer, {
    profileId: a.profileId, audience: { friendIds: [friendId] }, note: "Request"
  });
  vi.useFakeTimers();
  try {
    for (let i = 0; i < 26; i++) {
      vi.advanceTimersByTime(61000);
      await share();
    }
    const { recent } = await inbox();
    expect(recent).toHaveLength(25);
    expect(recent.every(n => n.friendProfileId === a.profileId && !n.circleId)).toBe(true);
    expect(recent[0].id).toBeGreaterThan(recent[24].id);
    await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "mute", muted: true } });
    vi.advanceTimersByTime(61000);
    const requestId = await share();
    expect((await inbox()).muted).toHaveLength(5);
    expect((await inbox()).recent).toEqual([]);
    expect(await b.session.query(api.community.hasUnread, { profileId })).toBe(false);
    const page = await b.session.query(api.community.prayerPage, { profileId, view: "Requests", paginationOpts });
    expect(page.page[0].requestId).toBe(requestId);
  } finally { vi.useRealTimers(); }
});

test("reactions and incoming alerts stay with their own copy", async () => {
  const { a, b, c, connect } = await fixture();
  const profileId = a.profileId;
  const checkinId = await a.session.mutation(api.accountability.saveCheckin, { profileId, mood: "check-in", note: "Private" });
  const { postIds: [first, second] } = await a.session.mutation(api.community.shareCheckin, {
    profileId, checkinId, friendIds: [await connect(b), await connect(c)], note: "Shared"
  });
  await a.session.mutation(api.community.reactToPost, { profileId, postId: second, reaction: "amen" });
  const [item] = await a.session.query(api.accountability.recentCheckins, { profileId });
  expect(item.sharedTo.find(copy => copy.postId === first)).toMatchObject({ reactions: { amen: 0 }, myReactions: [] });
  expect(item.sharedTo.find(copy => copy.postId === second)).toMatchObject({ reactions: { amen: 1 }, myReactions: ["amen"] });
  const notices = await b.session.query(api.community.notifications, { profileId: b.profileId });
  expect(notices.recent.find(n => n.postId === first)).toMatchObject({ received: true, read: false });
});

test("circle management is owner-only and the roster omits account and contact details", async () => {
  const { t, a, b, c } = await fixture();
  const profileId = a.profileId;
  const { circleId, inviteCode } = await a.session.mutation(api.community.createCircle, { profileId, name: "Group" });
  const scope = { profileId, circleId };
  await b.session.mutation(api.community.joinCircle, { profileId: b.profileId, inviteCode });
  const { page } = await a.session.query(api.community.circleMembers, { ...scope, paginationOpts });
  expect(page).toEqual(["Ari", "Beth"].map((name, index) => ({
    membershipId: expect.any(String), joinedAt: expect.any(Number), owner: !index, name
  })));
  await expect(t.query(api.community.circleMembers, { ...scope, paginationOpts })).rejects.toThrow();
  for (const viewer of [b, c]) {
    const args = { circleId, profileId: viewer.profileId };
    expect((await viewer.session.query(api.community.circleMembers, { ...args, paginationOpts })).page).toEqual([]);
    await expect(viewer.session.mutation(api.community.manageCircle, { ...args, action: { kind: "replaceInvite" } })).rejects.toThrow();
    await expect(viewer.session.mutation(api.community.manageCircle, { ...scope, action: { kind: "rename", name: "Another" } })).rejects.toThrow();
  }
  const rename = (name: string) => a.session.mutation(api.community.manageCircle, { ...scope, action: { kind: "rename", name } });
  await expect(rename(" ")).rejects.toThrow();
  await expect(rename("a".repeat(81))).rejects.toThrow();
  await rename("  Thursday group ");
  await a.session.mutation(api.community.manageCircle, { ...scope, action: { kind: "replaceInvite" } });
  const [updated] = await b.session.query(api.community.myCircles, { profileId: b.profileId });
  expect(updated).toMatchObject({ name: "Thursday group", memberCount: 2, canDelete: false });
  expect(updated.inviteCode).not.toBe(inviteCode);
  expect(await c.session.mutation(api.community.joinCircle, { profileId: c.profileId, inviteCode })).toMatchObject({ status: "invalid" });
  const other = await a.session.mutation(api.community.createCircle, { profileId, name: "Other" });
  const action = { kind: "remove" as const, membershipId: page[1].membershipId };
  await expect(a.session.mutation(api.community.manageCircle, { profileId, circleId: other.circleId, action })).rejects.toThrow();
  await expect(a.session.mutation(api.community.manageCircle, { ...scope, action: { kind: "remove", membershipId: page[0].membershipId } })).rejects.toThrow();
});

test("circle discussions include own posts only on request and removal revokes the invite and historical access", async () => {
  const { a, b } = await fixture();
  const profileId = a.profileId;
  const { circleId, inviteCode } = await a.session.mutation(api.community.createCircle, { profileId, name: "Group" });
  const scope = { profileId, circleId };
  const join = (code: string) => b.session.mutation(api.community.joinCircle, { profileId: b.profileId, inviteCode: code });
  await join(inviteCode);
  await b.consent();
  const discussion = async (viewer: typeof a) => (await viewer.session.query(api.community.receivedPosts, {
    profileId: viewer.profileId, circleId, paginationOpts, includeOwn: true
  })).page;
  const { postIds: [postId] } = await a.session.mutation(api.community.shareCheckin, { ...scope, note: "Original" });
  expect(await a.received(circleId)).toEqual([]);
  expect(await discussion(a)).toMatchObject([{ mine: true, note: "Original" }]);
  expect(await discussion(b)).toMatchObject([{ mine: false, note: "Original" }]);
  await b.session.mutation(api.community.saveReply, { profileId: b.profileId, postId, note: "Thank you" });
  const { page } = await a.session.query(api.community.circleMembers, { ...scope, paginationOpts });
  const remove = () => a.session.mutation(api.community.manageCircle, { ...scope, action: {
    kind: "remove", membershipId: page[1].membershipId
  } });
  await remove();
  expect(await discussion(b)).toEqual([]);
  expect(await b.replies(postId)).toEqual([]);
  expect((await b.session.query(api.community.notifications, { profileId: b.profileId })).recent).toEqual([]);
  expect(await join(inviteCode)).toMatchObject({ status: "invalid" });
  const [updated] = await a.session.query(api.community.myCircles, { profileId });
  expect(await join(updated.inviteCode)).toBe(circleId);
  await expect(remove()).rejects.toThrow();
  expect(await discussion(b)).toEqual([]);
  await a.session.mutation(api.community.shareInsight, { ...scope, note: "New" });
  expect(await discussion(b)).toMatchObject([{ note: "New" }]);
});

test("friend mutes are directional, clear relevant alerts and preserve conversations and category preferences", async () => {
  const { a, b, c, connect } = await fixture();
  const friendId = await connect(b);
  const profileId = b.profileId;
  const inbox = () => b.session.query(api.community.notifications, { profileId });
  const target = { friendId };
  const mute = (muted: boolean) => b.session.mutation(api.community.setConnectionMute, { profileId, target, muted });
  await b.consent();
  const share = () => a.session.mutation(api.community.shareInsight, { profileId: a.profileId, friendIds: [friendId], note: "From Ari" });
  const { postIds: [postId] } = await share();
  await expect(c.session.mutation(api.community.setConnectionMute, { profileId, target, muted: true })).rejects.toThrow();
  await expect(c.session.mutation(api.community.setConnectionMute, { profileId: c.profileId, target, muted: true })).rejects.toThrow();
  await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "privateFirst", enabled: true } });
  expect(await inbox()).toMatchObject({ privateFirst: true, recent: [{ postId }] });
  await mute(true);
  expect(await b.session.query(api.community.myFriends, { profileId })).toMatchObject([{ alertsMuted: true }]);
  expect(await a.session.query(api.community.myFriends, { profileId: a.profileId })).toMatchObject([{ alertsMuted: false }]);
  await share();
  const requestId = await a.session.mutation(api.community.sharePrayer, { profileId: a.profileId, audience: { friendIds: [friendId] }, note: "Request" });
  await a.session.mutation(api.community.changePrayer, { profileId: a.profileId, requestId, action: "answer", note: "Answered" });
  expect((await inbox()).recent).toEqual([]);
  expect(await b.session.query(api.community.hasUnread, { profileId })).toBe(false);
  expect(await b.received()).toHaveLength(2);
  await b.session.mutation(api.community.saveReply, { profileId, postId, note: "Still here" });
  expect((await a.session.query(api.community.notifications, { profileId: a.profileId })).recent[0].kind).toBe("reply");
  await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "mute", group: "posts", muted: true } });
  await mute(false);
  await share();
  expect(await inbox()).toEqual({ privateFirst: true, muted: ["posts"], recent: [] });
  await b.session.mutation(api.community.manageNotifications, { profileId, action: { kind: "mute", muted: false } });
  await share();
  expect((await inbox()).recent).toHaveLength(1);
});

test("circle and friend mutes overlap without affecting other members or direct alerts", async () => {
  vi.useFakeTimers();
  try {
    const { t, a, b, c, connect } = await fixture();
    const profileId = a.profileId;
    const friendId = await connect(b);
    await b.consent();
    await c.consent();
    const { circleId, inviteCode } = await a.session.mutation(api.community.createCircle, { profileId, name: "Group" });
    const toggle = (muted: boolean) => a.session.mutation(api.community.setConnectionMute, { profileId, muted, target: { circleId } });
    await expect(c.session.mutation(api.community.setConnectionMute, { profileId: c.profileId, muted: true, target: { circleId } })).rejects.toThrow();
    for (const member of [b,c]) await member.session.mutation(api.community.joinCircle, { profileId: member.profileId, inviteCode });
    const { postIds: [postId] } = await a.session.mutation(api.community.shareCheckin, { profileId, circleId, note: "Group post" });
    const kinds = async () => (await a.session.query(api.community.notifications, { profileId })).recent.map(n => n.kind);
    await a.session.mutation(api.community.setConnectionMute, { profileId, target: { friendId }, muted: true });
    await b.session.mutation(api.community.saveReply, { profileId: b.profileId, postId, note: "Reply" });
    await b.session.mutation(api.community.reactToPost, { profileId: b.profileId, postId, reaction: "amen" });
    expect(await kinds()).toEqual(["accepted"]);
    await c.session.mutation(api.community.saveReply, { profileId: c.profileId, postId, note: "Another" });
    expect(await kinds()).toContain("reply");
    await toggle(true);
    await a.session.mutation(api.community.setConnectionMute, { profileId, target: { friendId }, muted: false });
    await c.session.mutation(api.community.sharePrayer, { profileId: c.profileId, audience: { circleId }, note: "Prayer" });
    await b.session.mutation(api.community.shareInsight, { profileId: b.profileId, circleId, note: "Group" });
    await b.session.mutation(api.community.shareInsight, { profileId: b.profileId, friendIds: [friendId], note: "Direct" });
    await t.finishAllScheduledFunctions(() => vi.runAllTimers());
    expect(await kinds()).toEqual(["post", "accepted"]);
    expect(await a.received(circleId)).toHaveLength(1);
    expect((await c.session.query(api.community.notifications, { profileId: c.profileId })).recent.map(n => n.kind)).toContain("post");
    await toggle(false);
    expect(await kinds()).toEqual(["post", "accepted"]);
    await c.session.mutation(api.community.reactToPost, { profileId: c.profileId, postId, reaction: "praying" });
    expect(await kinds()).toContain("reaction");
  } finally { vi.useRealTimers(); }
});

test("archiving a shared post changes only the author's Journal", async () => {
  const { a, b, connect } = await fixture();
  const profileId = a.profileId;
  const friendIds = [await connect(b)];
  const { postIds: [entryId] } = await a.session.mutation(api.community.shareInsight, { profileId, friendIds, note: "John 1" });
  const before = await b.received();
  expect(before).toMatchObject([{ _id: entryId }]);
  const page = async (archived: boolean) => (await a.session.query(api.study.journalPage,
    { profileId, paginationOpts, source: "communityPosts", archived })).page;
  await expect(b.session.mutation(api.study.setJournalArchived, { profileId, entryId, archived: true })).rejects.toThrow();
  await a.session.mutation(api.study.setJournalArchived, { profileId, entryId, archived: true });
  expect(await page(false)).toEqual([]);
  expect(await page(true)).toMatchObject([{ _id: entryId, itemType: "communityPost" }]);
  expect(await b.received()).toEqual(before);
  await a.session.mutation(api.study.setJournalArchived, { profileId, entryId, archived: false });
  expect(await page(false)).toMatchObject([{ _id: entryId }]);
});
