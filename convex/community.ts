import { noticeGroup } from "./communityNoticeModel";
import { requireWritingConsent } from "./privateFields";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { assertCollectionLimit, assertProfileCanWrite, enforceRecentLimit } from "./security";
import { v } from "convex/values";
import { paginationOptsValidator, paginationResultValidator } from "convex/server";

const reactionValidator = v.union(v.literal("amen"), v.literal("praying"), v.literal("encouraged"));

export const myFriends = query({
  args: {
    profileId: v.id("profiles")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeSignedInProfile(ctx, args.profileId);

    const sent = await ctx.db
      .query("communityFriends")
      .withIndex("by_requester", (q) => q.eq("requesterProfileId", args.profileId))
      .take(50);
    const received = await ctx.db
      .query("communityFriends")
      .withIndex("by_recipient", (q) => q.eq("recipientProfileId", args.profileId))
      .take(50);

    const rows = [...sent, ...received].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 80);
    const friends = [];
    for (const row of rows) {
      const isRequester = row.requesterProfileId === args.profileId;
      const otherProfile = await ctx.db.get(isRequester ? row.recipientProfileId : row.requesterProfileId);
      const otherUser = await ctx.db.get(isRequester ? row.recipientAuthUserId : row.requesterAuthUserId);
      if (!otherProfile) continue;
      friends.push({
        _id: row._id,
        friendProfileId: otherProfile._id,
        name: clampText(otherProfile.displayName, 80) || "Bible student",
        email: row.status === "accepted" ? otherUser?.email || "" : "",
        status: row.status,
        alertsMuted: !!(isRequester ? row.requesterMuted : row.recipientMuted),
        direction: isRequester ? "sent" : "received",
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
      });
    }

    return friends;
  }
});

export const inviteFriendByEmail = mutation({
  args: {
    profileId: v.id("profiles"),
    email: v.string()
  },
  returns: v.union(v.literal("submitted"), v.literal("rate-limited")),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const authUserId = await getRequiredAuthUserId(ctx);
    const sender = await ctx.db.get(authUserId);
    const graceStartedAt = sender?.emailVerificationGraceStartedAt;
    if (graceStartedAt && !sender?.emailVerificationTime && Date.now() >= graceStartedAt + 90 * 24 * 60 * 60 * 1000) {
      throw new Error("Verify your account email before inviting friends by email. Your saved studies are still available.");
    }
    const email = clampText(args.email, 254).toLowerCase();
    if (!email) throw new Error("Add your friend's account email.");

    // Count every lookup, including misses, so email addresses cannot be probed without limit.
    const now = Date.now();
    const windowStartedAt = profile.friendInviteLookupWindowStartedAt || now;
    const lookupCount = now - windowStartedAt < 24 * 60 * 60 * 1000 ? profile.friendInviteLookupCount || 0 : 0;
    if (lookupCount >= 20) return "rate-limited";
    await ctx.db.patch(profile._id, {
      friendInviteLookupWindowStartedAt: lookupCount === 0 ? now : windowStartedAt,
      friendInviteLookupCount: lookupCount + 1
    });

    const targetUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();
    if (!targetUser || targetUser._id === authUserId) return "submitted";

    const targetProfile = await ctx.db
      .query("profiles")
      .withIndex("by_auth_user_id", (q) => q.eq("authUserId", targetUser._id))
      .unique();
    if (!targetProfile) return "submitted";

    await createOrAcceptFriendship(ctx, profile, authUserId, targetProfile, targetUser._id);
    return "submitted";
  }
});

export const ensureFriendCode = mutation({
  args: {
    profileId: v.id("profiles")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    if (profile.friendCode) return profile.friendCode;

    const friendCode = buildFriendCode(profile._id);
    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_friend_code", (q) => q.eq("friendCode", friendCode))
      .unique();
    if (existing && existing._id !== profile._id) throw new Error("Could not create a friend code. Please try again.");

    await ctx.db.patch(profile._id, { friendCode, updatedAt: Date.now() });
    return friendCode;
  }
});

export const inviteFriendByCode = mutation({
  args: {
    profileId: v.id("profiles"),
    friendCode: v.string()
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const authUserId = await getRequiredAuthUserId(ctx);
    const friendCode = normalizeFriendCode(args.friendCode);
    if (!friendCode) throw new Error("Enter your friend's code.");

    const targetProfile = await ctx.db
      .query("profiles")
      .withIndex("by_friend_code", (q) => q.eq("friendCode", friendCode))
      .unique();
    if (!targetProfile) throw new Error("No registered user found with that friend code.");
    if (targetProfile._id === profile._id) throw new Error("You cannot add yourself as a friend.");
    if (!targetProfile.authUserId) throw new Error("That user has not finished setting up a signed-in profile yet.");

    return await createOrAcceptFriendship(ctx, profile, authUserId, targetProfile, targetProfile.authUserId);
  }
});

async function createOrAcceptFriendship(
  ctx: MutationCtx,
  profile: Doc<"profiles">,
  authUserId: Id<"users">,
  targetProfile: Doc<"profiles">,
  targetAuthUserId: Id<"users">
) {
  const existingForward = await ctx.db
    .query("communityFriends")
    .withIndex("by_requester_and_recipient", (q) => q.eq("requesterProfileId", profile._id).eq("recipientProfileId", targetProfile._id))
    .unique();
  if (existingForward) return existingForward._id;

  const existingReverse = await ctx.db
    .query("communityFriends")
    .withIndex("by_requester_and_recipient", (q) => q.eq("requesterProfileId", targetProfile._id).eq("recipientProfileId", profile._id))
    .unique();
  if (existingReverse) {
    if (existingReverse.status === "pending") {
      await ctx.db.patch(existingReverse._id, { status: "accepted", updatedAt: Date.now() });
      await notify(ctx, existingReverse.requesterProfileId, { kind: "accepted", friendId: existingReverse._id });
    }
    return existingReverse._id;
  }

  const requestedFriends = await ctx.db
    .query("communityFriends")
    .withIndex("by_requester_created", (q) => q.eq("requesterProfileId", profile._id))
    .order("desc")
    .take(101);
  assertCollectionLimit(requestedFriends.length, 100, "Friend connection");
  await enforceRecentLimit(ctx, profile._id, requestedFriends, "createdAt", { max: 20, windowMs: 24 * 60 * 60 * 1000, label: "Friend invite" });

  const now = Date.now();
  const friendId = await ctx.db.insert("communityFriends", {
    requesterProfileId: profile._id,
    recipientProfileId: targetProfile._id,
    requesterAuthUserId: authUserId,
    recipientAuthUserId: targetAuthUserId,
    status: "pending",
    createdAt: now,
    updatedAt: now
  });
  await notify(ctx, targetProfile._id, { kind: "invite", friendId });
  return friendId;
}

export const acceptFriend = mutation({
  args: {
    profileId: v.id("profiles"),
    friendId: v.id("communityFriends")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const friendship = await ctx.db.get(args.friendId);
    if (!friendship || friendship.recipientProfileId !== args.profileId) throw new Error("Friend invite not found.");
    if (friendship.status === "accepted") return true;
    await ctx.db.patch(friendship._id, { status: "accepted", updatedAt: Date.now() });
    await notify(ctx, friendship.requesterProfileId, { kind: "accepted", friendId: friendship._id });
    return true;
  }
});

export const removeFriend = mutation({
  args: {
    profileId: v.id("profiles"),
    friendId: v.id("communityFriends")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const friendship = await ctx.db.get(args.friendId);
    if (!friendship) return false;
    if (friendship.requesterProfileId !== args.profileId && friendship.recipientProfileId !== args.profileId) {
      throw new Error("Friend connection not found.");
    }
    await ctx.db.delete(friendship._id);
    return true;
  }
});

export const myCircles = query({
  args: {
    profileId: v.id("profiles")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeSignedInProfile(ctx, args.profileId);
    const authUserId = await getRequiredAuthUserId(ctx);

    const memberships = await ctx.db
      .query("communityMembers")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .take(70);

    const circles = [];
    for (const membership of memberships) {
      const circle = await ctx.db.get(membership.circleId);
      if (!circle || await findActiveCircleCleanupJob(ctx, circle._id)) continue;
      const members = await ctx.db
        .query("communityMembers")
        .withIndex("by_circle", (q) => q.eq("circleId", circle._id))
        .take(200);
      circles.push({
        ...circle,
        alertsMuted: !!membership.alertsMuted,
        role: membership.role,
        memberCount: members.length,
        canDelete: membership.role === "owner" || circle.ownerProfileId === args.profileId || circle.ownerAuthUserId === authUserId
      });
    }

    return circles;
  }
});

export const feed = query({
  args: {
    profileId: v.id("profiles"),
    circleId: v.optional(v.id("communityCircles")),
    friendId: v.optional(v.id("communityFriends")),
    limit: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeSignedInProfile(ctx, args.profileId);
    const limit = Math.min(args.limit ?? 12, 30);
    let posts: Doc<"communityPosts">[] = [];

    if (args.circleId) {
      await authorizeCircleMember(ctx, args.circleId, args.profileId);
      posts = await ctx.db
        .query("communityPosts")
        .withIndex("by_circle_created", (q) => q.eq("circleId", args.circleId!))
        .order("desc")
        .take(limit);
    } else if (args.friendId) {
      const friendProfileId = await authorizeAcceptedFriend(ctx, args.profileId, args.friendId);
      const outgoing = await ctx.db
        .query("communityPosts")
        .withIndex("by_profile_and_recipient_profile_and_created", (q) =>
          q.eq("profileId", args.profileId).eq("recipientProfileId", friendProfileId)
        )
        .order("desc")
        .take(limit);
      const incoming = await ctx.db
        .query("communityPosts")
        .withIndex("by_recipient_profile_and_profile_and_created", (q) =>
          q.eq("recipientProfileId", args.profileId).eq("profileId", friendProfileId)
        )
        .order("desc")
        .take(limit);
      posts = [...outgoing, ...incoming].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
    } else {
      return [];
    }

    return await visibleFeed(ctx, posts, args.profileId);
  }
});

export const circleFeedPage = query({
  args: {
    profileId: v.id("profiles"),
    circleId: v.id("communityCircles"),
    paginationOpts: paginationOptsValidator
  },
  returns: paginationResultValidator(v.any()),
  handler: async (ctx, args) => {
    await authorizeSignedInProfile(ctx, args.profileId);
    await authorizeCircleMember(ctx, args.circleId, args.profileId);
    const page = await ctx.db
      .query("communityPosts")
      .withIndex("by_circle_created", (q) => q.eq("circleId", args.circleId))
      .order("desc")
      .paginate(args.paginationOpts);
    return { ...page, page: await visibleFeed(ctx, page.page, args.profileId) };
  }
});

export const createCircle = mutation({
  args: {
    profileId: v.id("profiles"),
    name: v.string()
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const authUserId = await getRequiredAuthUserId(ctx);
    const now = Date.now();
    const name = clampText(args.name, 80) || "Bible study circle";
    const existingCircles = await ctx.db
      .query("communityCircles")
      .withIndex("by_owner_profile", (q) => q.eq("ownerProfileId", args.profileId))
      .take(21);
    assertCollectionLimit(existingCircles.length, 20, "Private circle");

    const circleId = await ctx.db.insert("communityCircles", {
      name,
      inviteCode: "pending",
      ownerProfileId: args.profileId,
      ownerAuthUserId: authUserId,
      createdAt: now,
      updatedAt: now
    });
    const inviteCode = await createUniqueCircleInviteCode(ctx);
    await ctx.db.patch(circleId, { inviteCode });
    await ctx.db.insert("communityMembers", {
      circleId,
      profileId: profile._id,
      authUserId,
      role: "owner",
      joinedAt: now
    });

    return { circleId, inviteCode };
  }
});

export const joinCircle = mutation({
  args: {
    profileId: v.id("profiles"),
    inviteCode: v.string()
  },
  // Keep the successful result compatible with clients published before join feedback was added.
  returns: v.union(v.id("communityCircles"), v.object({
    status: v.union(v.literal("invalid"), v.literal("rate-limited")),
    circleId: v.null()
  })),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const authUserId = await getRequiredAuthUserId(ctx);
    const memberships = await ctx.db
      .query("communityMembers")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .take(51);
    assertCollectionLimit(memberships.length, 50, "Circle membership");
    const now = Date.now();
    const windowStartedAt = profile.circleJoinAttemptWindowStartedAt || now;
    const failedAttempts = now - windowStartedAt < 60 * 60 * 1000 ? profile.circleJoinFailedAttempts || 0 : 0;
    if (failedAttempts >= 10) return { status: "rate-limited" as const, circleId: null };
    const inviteCode = clampText(args.inviteCode, 40).toUpperCase();
    const circle = await ctx.db
      .query("communityCircles")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
      .unique();
    if (!circle || await findActiveCircleCleanupJob(ctx, circle._id)) {
      await ctx.db.patch(profile._id, {
        circleJoinAttemptWindowStartedAt: failedAttempts === 0 ? now : windowStartedAt,
        circleJoinFailedAttempts: failedAttempts + 1
      });
      return { status: "invalid" as const, circleId: null };
    }

    const existing = await ctx.db
      .query("communityMembers")
      .withIndex("by_circle_and_profile", (q) => q.eq("circleId", circle._id).eq("profileId", profile._id))
      .unique();
    if (existing) return circle._id;

    await ctx.db.insert("communityMembers", {
      circleId: circle._id,
      profileId: profile._id,
      authUserId,
      role: "member",
      joinedAt: Date.now()
    });
    await ctx.db.patch(profile._id, { circleJoinFailedAttempts: 0, circleJoinAttemptWindowStartedAt: now });
    return circle._id;
  }
});

export const shareCheckin = mutation({
  args: {
    profileId: v.id("profiles"),
    circleId: v.optional(v.id("communityCircles")),
    friendIds: v.optional(v.array(v.id("communityFriends"))),
    checkinId: v.optional(v.id("checkins")),
    note: v.string(),
    passageReference: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    requireWritingConsent(profile);
    assertProfileCanWrite(profile);

    if (args.checkinId) {
      const checkin = await ctx.db.get(args.checkinId);
      if (!checkin || checkin.profileId !== args.profileId) throw new Error("Encouragement not found.");
    }

    return await shareCommunityNote(ctx, {
      profile,
      profileId: args.profileId,
      checkinId: args.checkinId,
      circleId: args.circleId,
      friendIds: args.friendIds,
      note: args.note,
      passageReference: args.passageReference,
      source: "checkin"
    });
  }
});

export const shareInsight = mutation({
  args: {
    profileId: v.id("profiles"),
    circleId: v.optional(v.id("communityCircles")),
    friendIds: v.optional(v.array(v.id("communityFriends"))),
    note: v.string(),
    passageReference: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    requireWritingConsent(profile);
    assertProfileCanWrite(profile);
    return await shareCommunityNote(ctx, {
      profile,
      profileId: args.profileId,
      circleId: args.circleId,
      friendIds: args.friendIds,
      note: args.note,
      passageReference: args.passageReference,
      source: "studyInsight"
    });
  }
});

export const reactToPost = mutation({
  args: {
    profileId: v.id("profiles"),
    postId: v.id("communityPosts"),
    reaction: reactionValidator
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const post = await ctx.db.get(args.postId);
    if (!post) throw new Error("Shared encouragement not found.");
    if (!await canDiscuss(ctx, post, args.profileId)) throw Error("Conversation unavailable.");

    const existing = await ctx.db
      .query("communityReactions")
      .withIndex("by_post_and_profile_and_reaction", (q) =>
        q.eq("postId", args.postId).eq("profileId", args.profileId).eq("reaction", args.reaction)
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      return false;
    }

    const recentReactions = await ctx.db
      .query("communityReactions")
      .withIndex("by_profile_created", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(120);
    await enforceRecentLimit(ctx, args.profileId, recentReactions, "createdAt", { max: 120, windowMs: 60 * 60 * 1000, label: "Reaction" });

    const reactionId = await ctx.db.insert("communityReactions", {
      postId: args.postId,
      profileId: args.profileId,
      reaction: args.reaction,
      createdAt: Date.now()
    });
    if (post.profileId !== args.profileId) {
      await notify(ctx, post.profileId, { kind: "reaction", postId: post._id, reactionId });
    }
    return true;
  }
});

export const removePost = mutation({
  args: {
    profileId: v.id("profiles"),
    postId: v.id("communityPosts")
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const post = await ctx.db.get(args.postId);
    if (!post) return false;
    await authorizePostViewer(ctx, post, args.profileId);
    if (post.profileId !== args.profileId) throw new Error("Only the person who shared this encouragement can remove it.");

    await queuePostCleanup(ctx, args.postId, args.profileId);
    return true;
  }
});

export const updatePost = mutation({
  args: {
    profileId: v.id("profiles"),
    postId: v.id("communityPosts"),
    note: v.string()
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    requireWritingConsent(profile);
    assertProfileCanWrite(profile);
    const post = await ctx.db.get(args.postId);
    if (!post) return false;
    await authorizePostViewer(ctx, post, args.profileId);
    if (post.profileId !== args.profileId) throw new Error("Only the person who shared this encouragement can edit it.");

    const nextNote = clampText(args.note, 1200);
    await ctx.db.patch(args.postId, { note: nextNote });
    if (post.checkinId) {
      const checkin = await ctx.db.get(post.checkinId);
      if (checkin && !profile.journalVerifier && checkin.profileId === args.profileId) {
        await ctx.db.patch(checkin._id, { note: clampText(args.note, 4000) });
      }
    }
    return true;
  }
});

const circleArgs = { profileId: v.id("profiles"), circleId: v.id("communityCircles") };

async function ownedCircle(ctx: QueryCtx, profileId: Id<"profiles">, circleId: Id<"communityCircles">) {
  const profile = await authorizeSignedInProfile(ctx, profileId);
  assertProfileCanWrite(profile);
  const circle = await ctx.db.get(circleId);
  if (!circle || circle.ownerProfileId !== profileId || circle.ownerAuthUserId !== profile.authUserId ||
      await findActiveCircleCleanupJob(ctx, circleId)) return null;
  const member = await ctx.db.query("communityMembers")
    .withIndex("by_circle_and_profile", q => q.eq("circleId", circleId).eq("profileId", profileId)).unique();
  return member?.role === "owner" ? circle : null;
}

export const circleMembers = query({
  args: { ...circleArgs, paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(v.object({
    membershipId: v.id("communityMembers"), name: v.string(), owner: v.boolean(), joinedAt: v.number()
  })),
  handler: async (ctx, { profileId, circleId, paginationOpts }) => {
    if (!await ownedCircle(ctx, profileId, circleId)) return noPage;
    const result = await ctx.db.query("communityMembers").withIndex("by_circle", q => q.eq("circleId", circleId))
      .paginate({ ...paginationOpts, numItems: Math.min(25, paginationOpts.numItems) });
    const page = await Promise.all(result.page.map(async member => ({
      membershipId: member._id, owner: member.profileId === profileId, joinedAt: member.joinedAt,
      name: (await ctx.db.get(member.profileId))?.displayName || "Member"
    })));
    return { ...result, page };
  }
});

export const manageCircle = mutation({
  args: { ...circleArgs, action: v.union(
    v.object({ kind: v.literal("rename"), name: v.string() }),
    v.object({ kind: v.literal("replaceInvite") }),
    v.object({ kind: v.literal("remove"), membershipId: v.id("communityMembers") })
  ) },
  returns: v.null(),
  handler: async (ctx, { profileId, circleId, action }) => {
    const circle = await ownedCircle(ctx, profileId, circleId);
    if (!circle) throw Error("Circle management unavailable.");
    const updatedAt = Date.now();
    if (action.kind === "rename") {
      const name = action.name.trim();
      if (!name || name.length > 80 || /[\r\n]/.test(name)) throw Error("Enter a circle name of 1 to 80 characters.");
      await ctx.db.patch(circleId, { name, updatedAt });
      return null;
    }
    if (action.kind === "remove") {
      // Target this exact membership so stale confirmations cannot remove someone who rejoined.
      const member = await ctx.db.get(action.membershipId);
      if (!member || member.circleId !== circleId || member.role !== "member" ||
          member.profileId === profileId || member.authUserId === circle.ownerAuthUserId) throw Error("Member unavailable.");
      await removeProfileReactionsInCircle(ctx, member.profileId, circleId);
      await ctx.db.delete(member._id);
    }
    await ctx.db.patch(circleId, { inviteCode: await createUniqueCircleInviteCode(ctx), updatedAt });
    return null;
  }
});

export const leaveCircle = mutation({
  args: {
    profileId: v.id("profiles"),
    circleId: v.id("communityCircles")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const authUserId = await getRequiredAuthUserId(ctx);
    const membership = await authorizeCircleMember(ctx, args.circleId, args.profileId);
    const circle = await ctx.db.get(args.circleId);
    if (membership.role === "owner" || circle?.ownerProfileId === args.profileId || circle?.ownerAuthUserId === authUserId) throw new Error("Owners need to delete the circle instead.");

    await removeProfileReactionsInCircle(ctx, args.profileId, args.circleId);
    await ctx.db.delete(membership._id);
    return true;
  }
});

export const deleteCircle = mutation({
  args: {
    profileId: v.id("profiles"),
    circleId: v.id("communityCircles")
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const profile = await authorizeSignedInProfile(ctx, args.profileId);
    assertProfileCanWrite(profile);
    const authUserId = await getRequiredAuthUserId(ctx);
    const circle = await ctx.db.get(args.circleId);
    if (!circle) return false;
    const membership = await authorizeCircleMember(ctx, args.circleId, args.profileId);
    const isOwner = membership.role === "owner" || circle.ownerProfileId === args.profileId || circle.ownerAuthUserId === authUserId;
    if (!isOwner) throw new Error("Only the circle owner can delete this circle.");

    const existingJob = await findActiveCircleCleanupJob(ctx, args.circleId);
    if (!existingJob) {
      const now = Date.now();
      const jobId = await ctx.db.insert("cleanupJobs", {
        kind: "circle",
        profileId: args.profileId,
        circleId: args.circleId,
        phase: "posts",
        status: "pending",
        createdAt: now,
        updatedAt: now
      });
      await ctx.scheduler.runAfter(0, internal.insights.runCleanupJob, { jobId });
    }
    return true;
  }
});

async function findActivePostCleanupJob(ctx: QueryCtx, postId: Id<"communityPosts">) {
  const pending = await ctx.db
    .query("cleanupJobs")
    .withIndex("by_post_and_status", (q) => q.eq("postId", postId).eq("status", "pending"))
    .first();
  if (pending) return pending;
  return await ctx.db
    .query("cleanupJobs")
    .withIndex("by_post_and_status", (q) => q.eq("postId", postId).eq("status", "running"))
    .first();
}

async function findActiveCircleCleanupJob(ctx: QueryCtx, circleId: Id<"communityCircles">) {
  const pending = await ctx.db
    .query("cleanupJobs")
    .withIndex("by_circle_and_status", (q) => q.eq("circleId", circleId).eq("status", "pending"))
    .first();
  if (pending) return pending;
  return await ctx.db
    .query("cleanupJobs")
    .withIndex("by_circle_and_status", (q) => q.eq("circleId", circleId).eq("status", "running"))
    .first();
}

async function visibleFeed(ctx: QueryCtx, posts: Doc<"communityPosts">[], profileId: Id<"profiles">) {
  const accessible = await Promise.all(posts.map(post => canDiscuss(ctx, post, profileId)));
  return enrichPosts(ctx, posts.filter((_, index) => accessible[index]), profileId);
}

async function enrichPosts(ctx: QueryCtx, posts: Doc<"communityPosts">[], profileId: Id<"profiles">) {
  return await Promise.all(posts.map(async (post) => {
    const reactions = await ctx.db
      .query("communityReactions")
      .withIndex("by_post", (q) => q.eq("postId", post._id))
      .take(200);
    // Journal organisation belongs to the author alone.
    const { journalArchived, ...sharedPost } = post;
    return {
      ...sharedPost,
      reactions: reactionSummary(reactions),
      myReactions: reactions.filter((reaction) => reaction.profileId === profileId).map((reaction) => reaction.reaction),
      canRemove: post.profileId === profileId
    };
  }));
}

async function authorizeSignedInProfile(ctx: QueryCtx | MutationCtx, profileId: Id<"profiles">) {
  const profile = await ctx.db.get(profileId);
  if (!profile) throw new Error("Profile not found.");

  const authUserId = await getRequiredAuthUserId(ctx);
  if (profile.authUserId !== authUserId) throw new Error("Sign in to use private circles.");

  return profile;
}

async function authorizeCircleMember(ctx: QueryCtx | MutationCtx, circleId: Id<"communityCircles">, profileId: Id<"profiles">) {
  const membership = await ctx.db
    .query("communityMembers")
    .withIndex("by_circle_and_profile", (q) => q.eq("circleId", circleId).eq("profileId", profileId))
    .unique();
  if (!membership) throw new Error("You are not a member of this circle.");
  return membership;
}

async function authorizeAcceptedFriend(ctx: QueryCtx | MutationCtx, profileId: Id<"profiles">, friendId: Id<"communityFriends">) {
  const friendship = await ctx.db.get(friendId);
  if (!friendship || friendship.status !== "accepted") throw new Error("Accepted friend connection not found.");
  if (friendship.requesterProfileId === profileId) return friendship.recipientProfileId;
  if (friendship.recipientProfileId === profileId) return friendship.requesterProfileId;
  throw new Error("Accepted friend connection not found.");
}

async function authorizePostViewer(ctx: QueryCtx | MutationCtx, post: Doc<"communityPosts">, profileId: Id<"profiles">) {
  if (post.circleId) {
    await authorizeCircleMember(ctx, post.circleId, profileId);
    return true;
  }
  if (post.profileId === profileId || post.recipientProfileId === profileId) {
    return true;
  }
  throw new Error("Shared post not found.");
}

async function shareCommunityNote(
  ctx: MutationCtx,
  args: {
    profile: Doc<"profiles">;
    profileId: Id<"profiles">;
    circleId?: Id<"communityCircles">;
    friendIds?: Id<"communityFriends">[];
    checkinId?: Id<"checkins">;
    note: string;
    passageReference?: string;
    source: "checkin" | "studyInsight";
  }
) {
  const note = clampText(args.note, 1200);
  if (!note) throw new Error("Write something before sharing.");
  const recentPosts = await ctx.db
    .query("communityPosts")
    .withIndex("by_profile_created", (q) => q.eq("profileId", args.profileId))
    .order("desc")
    .take(30);
  await enforceRecentLimit(ctx, args.profileId, recentPosts, "createdAt", { max: 10, windowMs: 10 * 60 * 1000, label: "Shared encouragement" });
  await enforceRecentLimit(ctx, args.profileId, recentPosts, "createdAt", { max: 30, windowMs: 24 * 60 * 60 * 1000, label: "Shared encouragement" });

  const friendIds = Array.from(new Set((args.friendIds || []).map((friendId) => String(friendId)))).slice(0, 10) as Id<"communityFriends">[];
  const destinations: { circleId?: Id<"communityCircles">; recipientProfileId?: Id<"profiles"> }[] = [];

  if (args.circleId) {
    await authorizeCircleMember(ctx, args.circleId, args.profileId);
    destinations.push({ circleId: args.circleId });
  }

  for (const friendId of friendIds) {
    const recipientProfileId = await authorizeAcceptedFriend(ctx, args.profileId, friendId);
    destinations.push({ recipientProfileId });
  }

  if (destinations.length === 0) throw new Error("Choose a friend or circle before sharing.");

  const createdAt = Date.now();
  const postIds = [];
  for (const destination of destinations) {
    const postId = await ctx.db.insert("communityPosts", {
      ...destination,
      checkinId: args.checkinId,
      source: args.source,
      profileId: args.profileId,
      authorName: clampText(args.profile.displayName, 80) || "Bible student",
      note,
      passageReference: clampOptionalText(args.passageReference, 120),
      createdAt
    });
    postIds.push(postId);
    if (destination.recipientProfileId) {
      await notify(ctx, destination.recipientProfileId, { kind: "post", postId });
    } else if (destination.circleId) {
      await ctx.scheduler.runAfter(0, internal.community.notifyCircle, { postId, cursor: null });
    }
  }

  return { count: postIds.length, postIds };
}

async function removeProfileReactionsInCircle(ctx: MutationCtx, profileId: Id<"profiles">, circleId: Id<"communityCircles">) {
  const reactions = await ctx.db
    .query("communityReactions")
    .withIndex("by_profile", (q) => q.eq("profileId", profileId))
    .take(200);

  for (const reaction of reactions) {
    const post = await ctx.db.get(reaction.postId);
    if (post?.circleId === circleId) await ctx.db.delete(reaction._id);
  }
}

async function getRequiredAuthUserId(ctx: QueryCtx | MutationCtx) {
  const authUserId = await getAuthUserId(ctx);
  if (!authUserId) throw new Error("Sign in to use private circles.");
  return authUserId;
}

function reactionSummary(reactions: Doc<"communityReactions">[]) {
  return {
    amen: reactions.filter((reaction) => reaction.reaction === "amen").length,
    praying: reactions.filter((reaction) => reaction.reaction === "praying").length,
    encouraged: reactions.filter((reaction) => reaction.reaction === "encouraged").length
  };
}

async function createUniqueCircleInviteCode(ctx: MutationCtx) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = crypto.randomUUID().replace(/-/g, "").toUpperCase();
    const existing = await ctx.db.query("communityCircles")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", code))
      .unique();
    if (!existing) return code;
  }
  throw new Error("Could not create a circle invite code. Try again.");
}

function buildFriendCode(profileId: Id<"profiles">) {
  return `FR${String(profileId).replace(/[^a-z0-9]/gi, "").slice(-10).toUpperCase()}`;
}

function normalizeFriendCode(value: string) {
  return clampText(value, 24).replace(/[^a-z0-9]/gi, "").toUpperCase();
}

function clampText(value: string | undefined, maxLength: number) {
  return (value || "").trim().slice(0, maxLength);
}

function clampOptionalText(value: string | undefined, maxLength: number) {
  const cleaned = clampText(value, maxLength);
  return cleaned || undefined;
}

// An inbox entry pins the original relationship. Rejoining or reconnecting
// must never grant access to an earlier request or its later updates.
const maxAudience = 200;
const prayerId = v.id("prayerRequests");
const prayerArgs = { profileId: v.id("profiles"), requestId: prayerId };

function prayerText(value: string) {
  const text = value.trim();
  if (!text || text.length > 1200) throw Error("Use 1–1200 characters.");
  return text;
}

async function hasPrayerAccess(ctx: QueryCtx, request: Doc<"prayerRequests">, entry: Doc<"prayerInbox">) {
  if (entry.profileId === request.profileId) return true;
  if (entry.friendship) {
    const friend = await ctx.db.get(entry.friendship);
    return friend?.status === "accepted" &&
      ((friend.requesterProfileId === entry.profileId && friend.recipientProfileId === request.profileId) ||
       (friend.recipientProfileId === entry.profileId && friend.requesterProfileId === request.profileId));
  }
  if (!request.circleId || !request.authorMembership || !entry.membership) return false;
  const member = await ctx.db.get(entry.membership);
  return member?.circleId === request.circleId && member.profileId === entry.profileId &&
    !!await ctx.db.get(request.authorMembership) && !!await ctx.db.get(request.circleId);
}

function prayerEntries(ctx: QueryCtx, requestId: Id<"prayerRequests">) {
  return ctx.db.query("prayerInbox").withIndex("by_requestId_profileId", q => q.eq("requestId", requestId)).take(maxAudience + 1);
}

export async function deletePrayer(ctx: MutationCtx, requestId: Id<"prayerRequests">) {
  for (const entry of await prayerEntries(ctx, requestId)) await ctx.db.delete(entry._id);
  await ctx.db.delete(requestId);
}

export const sharePrayer = mutation({
  args: {
    profileId: v.id("profiles"), note: v.string(),
    audience: v.union(v.object({ circleId: v.id("communityCircles") }), v.object({ friendIds: v.array(v.id("communityFriends")) }))
  },
  returns: prayerId,
  handler: async (ctx, { profileId, note, audience }) => {
    const profile = await authorizeSignedInProfile(ctx, profileId);
    assertProfileCanWrite(profile);
    requireWritingConsent(profile);
    const recent = await ctx.db.query("prayerRequests").withIndex("by_profileId", q => q.eq("profileId", profileId)).order("desc").take(30);
    await enforceRecentLimit(ctx, profileId, recent, "createdAt", { max: 10, windowMs: 600000, label: "Prayer request" });
    await enforceRecentLimit(ctx, profileId, recent, "createdAt", { max: 30, windowMs: 86400000, label: "Prayer request" });
    const recipients = new Map<Id<"profiles">, Pick<Doc<"prayerInbox">, "membership" | "friendship">>();
    let circle;
    if ("circleId" in audience) {
      const { circleId } = audience;
      const author = await authorizeCircleMember(ctx, circleId, profileId);
      if (!await ctx.db.get(circleId) || await findActiveCircleCleanupJob(ctx, circleId)) throw Error("Circle unavailable.");
      circle = { circleId, authorMembership: author._id };
      const members = await ctx.db.query("communityMembers").withIndex("by_circle", q => q.eq("circleId", circleId)).take(maxAudience + 1);
      if (members.length > maxAudience) throw Error("Circle too large.");
      for (const member of members) {
        if (member.profileId !== profileId) recipients.set(member.profileId, { membership: member._id });
      }
    } else {
      if (audience.friendIds.length > 10) throw Error("Choose up to ten friends.");
      for (const friendship of audience.friendIds) {
        const recipient = await authorizeAcceptedFriend(ctx, profileId, friendship);
        if (recipient !== profileId) recipients.set(recipient, { friendship });
      }
    }
    if (!recipients.size) throw Error("Choose at least one recipient.");
    const requestId = await ctx.db.insert("prayerRequests", {
      profileId, ...circle, note: prayerText(note), createdAt: Date.now(), updates: []
    });
    recipients.set(profileId, {});
    for (const [id, relationship] of recipients) {
      await ctx.db.insert("prayerInbox", { requestId, profileId: id, ...relationship, saved: id === profileId, answered: false });
      if (id !== profileId) await notify(ctx, id, { kind: "prayer", requestId });
    }
    return requestId;
  }
});

export const prayerPage = query({
  args: {
    profileId: v.id("profiles"), paginationOpts: paginationOptsValidator,
    focusId: v.optional(prayerId),
    view: v.union(v.literal("Requests"), v.literal("My list"), v.literal("Answered"))
  },
  returns: paginationResultValidator(v.object({
    requestId: prayerId, mine: v.boolean(), author: v.string(), saved: v.boolean(),
    note: v.string(), createdAt: v.number(), answeredAt: v.optional(v.number()),
    updates: v.array(v.object({ note: v.string(), createdAt: v.number() })),
    audience: v.string(), praying: v.optional(v.number())
  })),
  handler: async (ctx, { profileId, paginationOpts, view, focusId }) => {
    await authorizeSignedInProfile(ctx, profileId);
    const inbox = ctx.db.query("prayerInbox");
    const scoped = focusId
      ? inbox.withIndex("by_requestId_profileId", q => q.eq("requestId", focusId).eq("profileId", profileId))
      : view === "My list"
      ? inbox.withIndex("by_profileId_answered_saved", q => q.eq("profileId", profileId).eq("answered", false).eq("saved", true))
      : inbox.withIndex("by_profileId_answered", q => q.eq("profileId", profileId).eq("answered", view === "Answered"));
    const result = await scoped.order("desc").paginate({ ...paginationOpts, numItems: Math.min(10, paginationOpts.numItems) });
    const page = [];
    for (const entry of result.page) {
      const request = await ctx.db.get(entry.requestId);
      if (!request || !await hasPrayerAccess(ctx, request, entry)) continue;
      const author = await ctx.db.get(request.profileId);
      if (!author) continue;
      const mine = profileId === request.profileId;
      const { note, createdAt, answeredAt, updates, circleId } = request;
      let audience = "Shared directly";
      let praying;
      if (circleId) audience = "Circle · " + ((await ctx.db.get(circleId))?.name || "Unavailable");
      if (mine) {
        praying = 0;
        const names = [];
        for (const recipient of await prayerEntries(ctx, request._id)) {
          if (recipient.profileId === profileId || (circleId && !recipient.saved)) continue;
          if (!await hasPrayerAccess(ctx, request, recipient)) continue;
          if (recipient.saved) praying++;
          if (!circleId) names.push((await ctx.db.get(recipient.profileId))?.displayName || "Friend");
        }
        if (!circleId) audience = names.length ? "Shared with " + names.join(", ") : "No remaining recipients";
      }
      page.push({ requestId: request._id, mine, author: author.displayName, saved: entry.saved,
        note, createdAt, answeredAt, updates, audience, praying });
    }
    return { ...result, page };
  }
});

export const setPraying = mutation({
  args: { ...prayerArgs, saved: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { profileId, requestId, saved }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    const entry = await ctx.db.query("prayerInbox").withIndex("by_requestId_profileId", q => q.eq("requestId", requestId).eq("profileId", profileId)).unique();
    const request = await ctx.db.get(requestId);
    if (!entry || !request || entry.answered || !await hasPrayerAccess(ctx, request, entry)) throw Error("Request unavailable.");
    await ctx.db.patch(entry._id, { saved });
    return null;
  }
});

export const changePrayer = mutation({
  args: { ...prayerArgs, action: v.union(v.literal("update"), v.literal("answer"), v.literal("reopen"), v.literal("delete")), note: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { profileId, requestId, action, note }) => {
    const profile = await authorizeSignedInProfile(ctx, profileId);
    assertProfileCanWrite(profile);
    const request = await ctx.db.get(requestId);
    if (!request || request.profileId !== profileId) throw Error("Request unavailable.");
    if (action === "delete") {
      await deletePrayer(ctx, requestId);
      return null;
    }
    requireWritingConsent(profile);
    const answered = action === "answer";
    if (!!request.answeredAt !== (action === "reopen")) throw Error("Prayer status changed.");
    if (action === "update" || (answered && note?.trim())) {
      if (request.updates.length >= 30) throw Error("Update limit reached.");
      await ctx.db.patch(requestId, { updates: [...request.updates, { createdAt: Date.now(), note: prayerText(note || "") }] });
    }
    if (action !== "update") {
      await ctx.db.patch(requestId, { answeredAt: answered ? Date.now() : undefined });
    }
    for (const entry of await prayerEntries(ctx, requestId)) {
      if (action !== "update") await ctx.db.patch(entry._id, { answered });
      if (entry.profileId !== profileId && await hasPrayerAccess(ctx, request, entry)) {
        await notify(ctx, entry.profileId, { kind: answered ? "answered" : action === "reopen" ? "reopened" : "update", requestId });
      }
    }
    return null;
  }
});

export async function queuePostCleanup(ctx: MutationCtx, postId: Id<"communityPosts">, profileId: Id<"profiles">) {
  if (await findActivePostCleanupJob(ctx, postId)) return;
  const now = Date.now();
  const jobId = await ctx.db.insert("cleanupJobs", {
    kind: "post", profileId, postId, phase: "reactions", status: "pending", createdAt: now, updatedAt: now
  });
  await ctx.scheduler.runAfter(0, internal.insights.runCleanupJob, { jobId });
}

// A reply belongs to exactly one shared copy. A later invitation or new
// membership cannot grant access to an earlier conversation.
async function canDiscuss(ctx: QueryCtx, post: Doc<"communityPosts">, viewer: Id<"profiles">) {
  if (post.circleId) {
    const circleId = post.circleId;
    for (const id of new Set([viewer, post.profileId])) {
      const membership = await ctx.db.query("communityMembers")
        .withIndex("by_circle_and_profile", q => q.eq("circleId", circleId).eq("profileId", id)).unique();
      if (!membership || membership._creationTime > post._creationTime) return false;
    }
    if (!await ctx.db.get(circleId) || await findActiveCircleCleanupJob(ctx, circleId)) return false;
  } else {
    const other = post.recipientProfileId;
    if (!other || (viewer !== other && viewer !== post.profileId)) return false;
    const connection = (a: Id<"profiles">, b: Id<"profiles">) => ctx.db.query("communityFriends")
      .withIndex("by_requester_and_recipient", q => q.eq("requesterProfileId", a).eq("recipientProfileId", b)).unique();
    const friend = await connection(post.profileId, other) ?? await connection(other, post.profileId);
    if (!friend || friend.status !== "accepted" || friend._creationTime > post._creationTime || friend.updatedAt > post.createdAt) return false;
  }
  return !await findActivePostCleanupJob(ctx, post._id);
}

export async function discussionState(ctx: QueryCtx, post: Doc<"communityPosts">, viewer: Id<"profiles">, reactions: Doc<"communityReactions">[]) {
  if (!await canDiscuss(ctx, post, viewer)) return { available: false, hasReplies: false };
  const first = await ctx.db.query("communityReplies").withIndex("by_postId", q => q.eq("postId", post._id)).first();
  return {
    available: true, hasReplies: !!first, reactions: reactionSummary(reactions),
    myReactions: reactions.filter(item => item.profileId === viewer).map(item => item.reaction)
  };
}

const threadArgs = { profileId: v.id("profiles"), postId: v.id("communityPosts") };
const replyFields = {
  _id: v.id("communityReplies"), authorName: v.string(), mine: v.boolean(),
  note: v.string(), createdAt: v.number(), editedAt: v.optional(v.number())
};
const noPage = { page: [], isDone: true, continueCursor: "" };

export const receivedPosts = query({
  args: { profileId: v.id("profiles"), circleId: v.optional(v.id("communityCircles")), includeOwn: v.optional(v.boolean()), paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(v.object({
    _id: v.id("communityPosts"), note: v.string(), authorName: v.string(), createdAt: v.number(),
    passageReference: v.optional(v.string()), mine: v.optional(v.boolean()), insight: v.boolean(), hasReplies: v.boolean(),
    reactions: v.object({ amen: v.number(), praying: v.number(), encouraged: v.number() }),
    myReactions: v.array(reactionValidator)
  })),
  handler: async (ctx, { profileId, circleId, includeOwn, paginationOpts }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    const posts = ctx.db.query("communityPosts");
    let scoped;
    if (circleId) {
      const member = await ctx.db.query("communityMembers")
        .withIndex("by_circle_and_profile", q => q.eq("circleId", circleId).eq("profileId", profileId)).unique();
      if (!member) return noPage;
      scoped = posts.withIndex("by_circle_created", q => q.eq("circleId", circleId).gte("createdAt", member.joinedAt));
    } else {
      scoped = posts.withIndex("by_recipient_profile_created", q => q.eq("recipientProfileId", profileId));
    }
    const result = await scoped.order("desc").paginate({ ...paginationOpts, numItems: Math.min(12, paginationOpts.numItems) });
    const visible = [];
    for (const post of result.page) {
      if ((post.profileId !== profileId || (circleId && includeOwn)) && await canDiscuss(ctx, post, profileId)) visible.push(post);
    }
    const page = [];
    for (const post of await enrichPosts(ctx, visible, profileId)) {
      const { _id, note, authorName, createdAt, passageReference, reactions, myReactions } = post;
      const first = await ctx.db.query("communityReplies").withIndex("by_postId", q => q.eq("postId", _id)).first();
      page.push({ _id, note, authorName, createdAt, passageReference, reactions, myReactions,
        ...(includeOwn && circleId ? { mine: post.profileId === profileId } : {}),
        insight: post.source === "studyInsight", hasReplies: !!first });
    }
    return { ...result, page };
  }
});

export const replyContext = query({
  args: threadArgs,
  returns: v.union(v.null(), v.object({
    note: v.string(), audience: v.string(), author: v.string(),
    reactions: v.object({ amen: v.number(), praying: v.number(), encouraged: v.number() })
  })),
  handler: async (ctx, { profileId, postId }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    const post = await ctx.db.get(postId);
    if (!post || !await canDiscuss(ctx, post, profileId)) return null;
    const other = post.profileId === profileId ? post.recipientProfileId : post.profileId;
    const audience = post.circleId
      ? "Members of " + (await ctx.db.get(post.circleId))?.name + " who were in the circle when this was posted"
      : "You and " + (other && (await ctx.db.get(other))?.displayName || "your friend");
    const reactions = await ctx.db.query("communityReactions").withIndex("by_post", q => q.eq("postId", postId)).take(200);
    return { note: post.note, audience, author: post.profileId === profileId ? "You" : post.authorName,
      reactions: reactionSummary(reactions) };
  }
});

export const replies = query({
  args: { ...threadArgs, paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(v.object(replyFields)),
  handler: async (ctx, { profileId, postId, paginationOpts }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    const post = await ctx.db.get(postId);
    if (!post || !await canDiscuss(ctx, post, profileId)) return noPage;
    const result = await ctx.db.query("communityReplies").withIndex("by_postId", q => q.eq("postId", postId))
      .order("desc").paginate({ ...paginationOpts, numItems: Math.min(20, paginationOpts.numItems) });
    return { ...result, page: result.page.map(({ _id, authorName, note, createdAt, editedAt, profileId: author }) =>
      ({ _id, authorName, note, createdAt, editedAt, mine: author === profileId })) };
  }
});

export const saveReply = mutation({
  args: { ...threadArgs, note: v.string(), replyId: v.optional(v.id("communityReplies")) },
  returns: v.id("communityReplies"),
  handler: async (ctx, { profileId, postId, note, replyId }) => {
    const profile = await authorizeSignedInProfile(ctx, profileId);
    assertProfileCanWrite(profile);
    requireWritingConsent(profile);
    const post = await ctx.db.get(postId);
    if (!post || !await canDiscuss(ctx, post, profileId)) throw Error("Conversation unavailable.");
    note = note.trim();
    if (!note || note.length > 1200) throw Error("Use 1–1200 characters.");
    if (replyId) {
      const reply = await ctx.db.get(replyId);
      if (!reply || reply.profileId !== profileId || reply.postId !== postId) throw Error("Reply unavailable.");
      await ctx.db.patch(replyId, { note, editedAt: Date.now() });
      return replyId;
    }
    const recent = await ctx.db.query("communityReplies").withIndex("by_profileId", q => q.eq("profileId", profileId)).order("desc").take(60);
    await enforceRecentLimit(ctx, profileId, recent, "createdAt", { max: 60, windowMs: 3600000, label: "Reply" });
    const id = await ctx.db.insert("communityReplies", {
      profileId, postId, authorName: clampText(profile.displayName, 80) || "Bible student", note, createdAt: Date.now()
    });
    const recipient = post.profileId === profileId ? post.recipientProfileId : post.profileId;
    if (recipient && recipient !== profileId) await notify(ctx, recipient, { kind: "reply", postId, replyId: id });
    return id;
  }
});

export const deleteReply = mutation({
  args: { ...threadArgs, replyId: v.id("communityReplies") },
  returns: v.null(),
  handler: async (ctx, { profileId, postId, replyId }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    const reply = await ctx.db.get(replyId);
    if (!reply || reply.profileId !== profileId || reply.postId !== postId) throw Error("Reply unavailable.");
    await ctx.db.delete(replyId);
    return null;
  }
});

type NoticeState = Doc<"communityNotifications">;
type NoticeSource = NoticeState["recent"][number]["source"];
const categories = {
  invite: "friends", accepted: "friends", post: "posts", reaction: "reactions",
  reply: "replies", prayer: "prayers", update: "prayers", answered: "prayers", reopened: "prayers"
} as const;

function notificationState(ctx: QueryCtx, profileId: Id<"profiles">) {
  return ctx.db.query("communityNotifications").withIndex("by_profileId", q => q.eq("profileId", profileId)).unique();
}

function noticeKey(source: NoticeSource) {
  if ("friendId" in source) return source.friendId;
  if ("requestId" in source) return source.requestId;
  return source.kind + ":" + source.postId;
}

// Resolve the actor of an event, not just the author of the original post.
// A friend's reply in a shared circle can be muted by either preference.
async function noticeOrigin(ctx: QueryCtx, source: NoticeSource) {
  if ("friendId" in source) return null;
  if ("requestId" in source) {
    const request = await ctx.db.get(source.requestId);
    return request && { actor: request.profileId, circleId: request.circleId };
  }
  const post = await ctx.db.get(source.postId);
  if (!post) return null;
  const actor = source.kind === "post" ? post.profileId
    : source.kind === "reaction" ? (await ctx.db.get(source.reactionId))?.profileId
    : (await ctx.db.get(source.replyId))?.profileId;
  return actor && { actor, circleId: post.circleId };
}

async function mutedOrigin(ctx: QueryCtx, viewer: Id<"profiles">, source: NoticeSource) {
  const origin = await noticeOrigin(ctx, source);
  if (!origin) return false;
  const { actor, circleId } = origin;
  if (circleId) {
    const membership = await ctx.db.query("communityMembers")
      .withIndex("by_circle_and_profile", q => q.eq("circleId", circleId).eq("profileId", viewer)).unique();
    if (!membership || membership.alertsMuted) return true;
  }
  const connection = (from: Id<"profiles">, to: Id<"profiles">) => ctx.db.query("communityFriends")
    .withIndex("by_requester_and_recipient", q => q.eq("requesterProfileId", from).eq("recipientProfileId", to)).unique();
  const friend = await connection(viewer, actor) ?? await connection(actor, viewer);
  return friend?.status === "accepted" && (friend.requesterProfileId === viewer ? friend.requesterMuted : friend.recipientMuted);
}

export const setConnectionMute = mutation({
  args: {
    profileId: v.id("profiles"), muted: v.boolean(),
    target: v.union(v.object({ circleId: v.id("communityCircles") }), v.object({ friendId: v.id("communityFriends") }))
  },
  returns: v.null(),
  handler: async (ctx, { profileId, muted, target }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    let actor: Id<"profiles"> | undefined;
    if ("circleId" in target) {
      const membership = await authorizeCircleMember(ctx, target.circleId, profileId);
      await ctx.db.patch(membership._id, { alertsMuted: muted });
    } else {
      actor = await authorizeAcceptedFriend(ctx, profileId, target.friendId);
      const friend = await ctx.db.get(target.friendId);
      // updatedAt marks when this friendship began for conversation access.
      await ctx.db.patch(target.friendId, friend?.requesterProfileId === profileId
        ? { requesterMuted: muted } : { recipientMuted: muted });
    }
    if (muted) {
      const state = await notificationState(ctx, profileId);
      if (state) {
        const recent = [];
        for (const item of state.recent) {
          const origin = await noticeOrigin(ctx, item.source);
          if (origin && ("circleId" in target ? origin.circleId === target.circleId : origin.actor === actor)) continue;
          recent.push(item);
        }
        await ctx.db.patch(state._id, { recent });
      }
    }
    return null;
  }
});

// One bounded inbox per account. Group repeated activity on the same source,
// and never retain muted events for later delivery.
async function notify(ctx: MutationCtx, profileId: Id<"profiles">, source: NoticeSource) {
  const state = await notificationState(ctx, profileId);
  if (state?.muted.includes(categories[source.kind]) || await mutedOrigin(ctx, profileId, source)) return;
  const id = (state?.sequence ?? 0) + 1;
  const previous = state?.recent.filter(item => noticeKey(item.source) !== noticeKey(source)) ?? [];
  const recent = [{ id, createdAt: Date.now(), read: false, source }, ...previous.slice(0, 24)];
  if (state) await ctx.db.patch(state._id, { sequence: id, recent });
  else await ctx.db.insert("communityNotifications", { profileId, sequence: id, muted: [], recent });
}

export const notifyCircle = internalMutation({
  args: { postId: v.id("communityPosts"), cursor: v.union(v.string(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { postId, cursor }): Promise<null> => {
    const post = await ctx.db.get(postId);
    const circleId = post?.circleId;
    if (!post || !circleId || !await canDiscuss(ctx, post, post.profileId)) return null;
    const members = await ctx.db.query("communityMembers").withIndex("by_circle", q => q.eq("circleId", circleId))
      .paginate({ cursor, numItems: 50 });
    for (const member of members.page) {
      if (member.profileId !== post.profileId && member._creationTime <= post._creationTime) {
        await notify(ctx, member.profileId, { kind: "post", postId });
      }
    }
    if (!members.isDone) await ctx.scheduler.runAfter(0, internal.community.notifyCircle, { postId, cursor: members.continueCursor });
    return null;
  }
});

async function visibleNotice(ctx: QueryCtx, viewer: Id<"profiles">, source: NoticeSource): Promise<false | {
  circleId?: Id<"communityCircles">;
  friendProfileId?: Id<"profiles">;
}> {
  if ("friendId" in source) {
    const friend = await ctx.db.get(source.friendId);
    const visible = source.kind === "invite"
      ? friend?.status === "pending" && friend.recipientProfileId === viewer
      : friend?.status === "accepted" && friend.requesterProfileId === viewer;
    return visible ? {} : false;
  }
  if ("requestId" in source) {
    const request = await ctx.db.get(source.requestId);
    if (!request || request.profileId === viewer) return false;
    const entry = await ctx.db.query("prayerInbox").withIndex("by_requestId_profileId",
      q => q.eq("requestId", source.requestId).eq("profileId", viewer)).unique();
    if (!entry || !await hasPrayerAccess(ctx, request, entry)) return false;
    return request.circleId ? { circleId: request.circleId } : { friendProfileId: request.profileId };
  }
  const post = await ctx.db.get(source.postId);
  if (!post || !await canDiscuss(ctx, post, viewer)) return false;
  if (source.kind === "post") {
    if (post.profileId === viewer) return false;
  } else {
    const event = source.kind === "reaction" ? await ctx.db.get(source.reactionId) : await ctx.db.get(source.replyId);
    if (!event || event.postId !== post._id || event.profileId === viewer || !await canDiscuss(ctx, post, event.profileId)) return false;
  }
  // A circle event belongs only to its group, even when the actor is also a friend.
  if (post.circleId) return { circleId: post.circleId };
  return { friendProfileId: post.profileId === viewer ? post.recipientProfileId : post.profileId };
}

const noticeArgs = { profileId: v.id("profiles") };
export const hasUnread = query({
  args: noticeArgs,
  returns: v.boolean(),
  handler: async (ctx, { profileId }) => {
    // The menu can stay mounted through sign-out and profile changes.
    const user = await getAuthUserId(ctx);
    if (!user) return false;
    const profile = await ctx.db.get(profileId);
    if (!profile || profile.authUserId !== user || profile.suspendedAt) return false;
    const state = await notificationState(ctx, profileId);
    for (const item of state?.recent ?? []) {
      if (!item.read && await visibleNotice(ctx, profileId, item.source)) return true;
    }
    return false;
  }
});

export const notifications = query({
  args: noticeArgs,
  returns: v.object({
    privateFirst: v.boolean(),
    muted: v.array(noticeGroup),
    recent: v.array(v.object({
      id: v.number(), createdAt: v.number(), read: v.boolean(),
      kind: v.union(v.literal("invite"), v.literal("accepted"), v.literal("post"), v.literal("reply"),
        v.literal("reaction"), v.literal("prayer"), v.literal("update"), v.literal("answered"), v.literal("reopened")),
      circleId: v.optional(v.id("communityCircles")), friendProfileId: v.optional(v.id("profiles")),
      postId: v.optional(v.id("communityPosts")), requestId: v.optional(prayerId), received: v.optional(v.boolean())
    }))
  }),
  handler: async (ctx, { profileId }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    const state = await notificationState(ctx, profileId);
    const recent = [];
    for (const { source, ...item } of state?.recent ?? []) {
      const scope = await visibleNotice(ctx, profileId, source);
      if (!scope) continue;
      recent.push({ ...item, ...scope, kind: source.kind,
        received: source.kind === "post" || (source.kind === "reply" && (await ctx.db.get(source.postId))?.profileId !== profileId),
        postId: "postId" in source ? source.postId : undefined,
        requestId: "requestId" in source ? source.requestId : undefined });
    }
    return { privateFirst: !!state?.privateFirst, muted: state?.muted ?? [], recent };
  }
});

export const manageNotifications = mutation({
  args: {
    ...noticeArgs,
    action: v.union(
      v.object({ kind: v.literal("privateFirst"), enabled: v.boolean() }),
      v.object({ kind: v.literal("read"), id: v.number() }),
      v.object({ kind: v.union(v.literal("readAll"), v.literal("clear")), through: v.number() }),
      v.object({ kind: v.literal("mute"), group: v.optional(noticeGroup), muted: v.boolean() })
    )
  },
  returns: v.null(),
  handler: async (ctx, { profileId, action }) => {
    assertProfileCanWrite(await authorizeSignedInProfile(ctx, profileId));
    const state = await notificationState(ctx, profileId);
    if (action.kind === "privateFirst") {
      if (state) await ctx.db.patch(state._id, { privateFirst: action.enabled });
      else await ctx.db.insert("communityNotifications", { profileId, sequence: 0, privateFirst: action.enabled, muted: [], recent: [] });
      return null;
    }
    let recent = state?.recent ?? [];
    let muted = state?.muted ?? [];
    if (action.kind === "mute") {
      const groups = new Set(muted);
      for (const group of action.group ? [action.group] : Object.values(categories)) {
        if (action.muted) groups.add(group);
        else groups.delete(group);
      }
      muted = Array.from(groups);
      recent = recent.filter(item => !groups.has(categories[item.source.kind]));
    } else if (action.kind === "clear") {
      recent = recent.filter(item => item.id > action.through);
    } else {
      recent = recent.map(item => (action.kind === "read" ? item.id === action.id : item.id <= action.through)
        ? { ...item, read: true } : item);
    }
    if (state) await ctx.db.patch(state._id, { muted, recent });
    else if (muted.length) await ctx.db.insert("communityNotifications", { profileId, sequence: 0, muted, recent });
    return null;
  }
});
