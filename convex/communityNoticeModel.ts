import { v } from "convex/values";

// Only references and delivery state belong here. Never copy writing or
// names into notifications, including the navigation badge.
export const noticeGroup = v.union(
  v.literal("friends"), v.literal("posts"), v.literal("replies"),
  v.literal("reactions"), v.literal("prayers")
);
export const noticeSource = v.union(
  v.object({ kind: v.union(v.literal("invite"), v.literal("accepted")), friendId: v.id("communityFriends") }),
  v.object({ kind: v.literal("post"), postId: v.id("communityPosts") }),
  v.object({ kind: v.literal("reply"), postId: v.id("communityPosts"), replyId: v.id("communityReplies") }),
  v.object({ kind: v.literal("reaction"), postId: v.id("communityPosts"), reactionId: v.id("communityReactions") }),
  v.object({ kind: v.union(v.literal("prayer"), v.literal("update"), v.literal("answered"), v.literal("reopened")), requestId: v.id("prayerRequests") })
);
export const noticeRecord = v.object({ id: v.number(), createdAt: v.number(), read: v.boolean(), source: noticeSource });
