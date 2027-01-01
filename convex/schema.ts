import { noticeGroup, noticeRecord } from "./communityNoticeModel";
import { journalDaily } from "./journalMetrics";
import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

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

const scriptureInsertSettings = v.object({
  disabled: v.boolean(),
  bold: v.boolean(),
  italic: v.boolean(),
  color: v.string(),
  highlightColor: v.optional(v.string()),
  referencePosition: v.union(v.literal("front"), v.literal("end"))
});

const uiPreferenceValue = v.union(v.boolean(), v.string(), v.array(v.string()));
const uiPreferences = v.record(v.string(), uiPreferenceValue);
const bibleReaderHistoryItem = v.object({
  book: v.string(),
  chapter: v.number(),
  reference: v.string(),
  translation: v.union(v.literal("bsb"), v.literal("web"), v.literal("kjv")),
  updatedAt: v.string()
});
const bibleBookmark = v.object({
  id: v.string(),
  book: v.string(),
  chapter: v.number(),
  startVerse: v.optional(v.number()),
  endVerse: v.optional(v.number()),
  reference: v.string(),
  bookmarked: v.optional(v.boolean()),
  note: v.optional(v.string()),
  createdAt: v.string()
});
const bibleReadingPlanDay = v.object({
  day: v.number(),
  title: v.string(),
  reference: v.string(),
  readerBook: v.string(),
  readerChapter: v.number(),
  studyReference: v.string(),
  context: v.optional(v.string()),
  devotional: v.optional(v.object({
    title: v.string(),
    body: v.string(),
    source: v.optional(v.string())
  })),
  observationQuestion: v.optional(v.string()),
  reflectionQuestion: v.optional(v.string()),
  reflectionPrompt: v.optional(v.string()),
  prayer: v.optional(v.string()),
  prayerPrompt: v.optional(v.string()),
  gentleAction: v.optional(v.string()),
  studyMethod: v.optional(v.string()),
  careNote: v.optional(v.string())
});
const customBibleReadingPlan = v.object({
  id: v.string(),
  title: v.string(),
  description: v.string(),
  source: v.literal("custom"),
  category: v.optional(v.string()),
  days: v.array(bibleReadingPlanDay)
});
const bibleReadingPlanProgress = v.object({
  activePlanId: v.string(),
  followedPlanIds: v.optional(v.array(v.string())),
  completedDays: v.array(v.string()),
  customPlans: v.array(customBibleReadingPlan),
  startDates: v.optional(v.record(v.string(), v.string())),
  completedPlanDates: v.optional(v.record(v.string(), v.string())),
  completionCounts: v.optional(v.record(v.string(), v.number())),
  acknowledgedCareNotes: v.optional(v.array(v.string())),
  updatedAt: v.optional(v.number())
});
const bibleReaderState = v.object({
  translation: v.optional(v.union(v.literal("bsb"), v.literal("web"), v.literal("kjv"))),
  position: v.optional(v.object({ book: v.string(), chapter: v.number() })),
  history: v.optional(v.array(bibleReaderHistoryItem)),
  readChapters: v.optional(v.record(v.string(), v.array(v.number()))),
  bookmarks: v.optional(v.array(bibleBookmark)),
  readingPlanProgress: v.optional(bibleReadingPlanProgress)
});

export default defineSchema({
  ...authTables,
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    emailVerificationRequiredAt: v.optional(v.number()),
    emailVerificationGraceStartedAt: v.optional(v.number()),
    emailVerificationNoticeStageDismissed: v.optional(v.number()),
    emailVerificationCodeDigest: v.optional(v.string()),
    emailVerificationCodeExpiresAt: v.optional(v.number()),
    emailVerificationCodeSentAt: v.optional(v.number()),
    emailVerificationCodeAttempts: v.optional(v.number()),
    emailVerificationPendingAddress: v.optional(v.string()),
    emailVerificationPendingOriginAddress: v.optional(v.string()),
    emailVerificationRequestWindowStartedAt: v.optional(v.number()),
    emailVerificationRequestCount: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    termsAcceptedAt: v.optional(v.number()),
    termsVersion: v.optional(v.string())
  })
    .index("email", ["email"])
    .index("phone", ["phone"]),
  journalAdoptionDaily: defineTable(journalDaily.extend({ scanningSince: v.optional(v.number()) }))
    .index("by_day", ["day"]),
  profiles: defineTable({
    lastWebCountry: v.optional(v.string()),
    webCountryRecordedAt: v.optional(v.number()),
    journalSignupDay: v.optional(v.string()),
    recommendJournalSetup: v.optional(v.boolean()),
    writingConsent: v.optional(v.object({ allowed: v.boolean(), version: v.string(), changedAt: v.number() })),
    journalCheck: v.optional(v.object({
      table: v.union(v.literal("sessions"), v.literal("drafts"), v.literal("done")),
      cursor: v.union(v.string(), v.null())
    })),
    pendingPasswordReplacement: v.optional(v.object({
      binding: v.string(), verifier: v.string(), envelope: v.string(), registrationRecord: v.string(),
      challenge: v.string(), state: v.string(), expires: v.number()
    })),
    privateLogin: v.optional(v.object({
      registrationRecord: v.string(), envelope: v.string(), binding: v.string(), primary: v.optional(v.boolean()),
      attempts: v.optional(v.array(v.number())),
      requests: v.optional(v.array(v.object({ challenge: v.string(), state: v.string(), expires: v.number() })))
    })),
    journalVerifier: v.optional(v.string()),
    journalReady: v.optional(v.boolean()),
    legacyNotesSealed: v.optional(v.boolean()),
    authUserId: v.optional(v.id("users")),
    clientKey: v.string(),
    recoveryDigest: v.optional(v.string()),
    displayName: v.string(),
    username: v.optional(v.string()),
    normalizedUsername: v.optional(v.string()),
    accountLoginKind: v.optional(v.union(v.literal("email"), v.literal("username"), v.literal("oauth"))),
    friendCode: v.optional(v.string()),
    circleJoinAttemptWindowStartedAt: v.optional(v.number()),
    circleJoinFailedAttempts: v.optional(v.number()),
    friendInviteLookupWindowStartedAt: v.optional(v.number()),
    friendInviteLookupCount: v.optional(v.number()),
    weeklyGoal: v.optional(v.string()),
    accountabilityPartner: v.optional(v.string()),
    preferredMethodId: v.optional(v.string()),
    appearanceMode: v.optional(v.union(v.literal("light"), v.literal("dark"))),
    scriptureInsertSettings: v.optional(scriptureInsertSettings),
    uiPreferences: v.optional(uiPreferences),
    bibleReaderState: v.optional(bibleReaderState),
    memoryMilestoneGoalIds: v.optional(v.array(v.string())),
    suspendedAt: v.optional(v.number()),
    suspendedBy: v.optional(v.id("users")),
    suspensionReason: v.optional(v.string()),
    securityReviewedAt: v.optional(v.number()),
    securityReviewedBy: v.optional(v.id("users")),
    securityReviewNote: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    lastSeenAt: v.optional(v.number()),
    retentionGraceStartedAt: v.optional(v.number())
  })
    .index("by_auth_user_id", ["authUserId"])
    .index("by_client_key", ["clientKey"])
    .index("by_recovery_digest", ["recoveryDigest"])
    .index("by_normalized_username", ["normalizedUsername"])
    .searchIndex("search_display_name", { searchField: "displayName" })
    .index("by_friend_code", ["friendCode"])
    .index("by_updated_at", ["updatedAt"])
    .index("by_suspended_at", ["suspendedAt"])
    .index("by_auth_user_and_updated_at", ["authUserId", "updatedAt"]),
  sessions: defineTable({
    journalArchived: v.optional(v.literal(true)),
    privateVersion: v.optional(v.literal(1)),
    sealedStudy: v.optional(v.string()),
    profileId: v.id("profiles"),
    passage: v.string(),
    methodId: v.string(),
    methodName: v.string(),
    shareNote: v.optional(v.string()),
    skippedStepTitles: v.optional(v.array(v.string())),
    skippedStepIds: v.optional(v.array(v.string())),
    methodState: v.optional(studyMethodState),
    passageMarkups: v.optional(v.array(passageMarkup)),
    reviewStatus: v.optional(v.union(v.literal("scheduled"), v.literal("reviewed"))),
    reviewAt: v.optional(v.number()),
    reviewedAt: v.optional(v.number()),
    reviewNote: v.optional(v.string()),
    minutes: v.number(),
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
    answers: v.array(
      v.object({
        stepId: v.optional(v.string()),
        stepTitle: v.string(),
        answer: v.string()
      })
    ),
    completedAt: v.number()
  })
    .index("by_profileId_and_journalArchived_and_completedAt", ["profileId", "journalArchived", "completedAt"])
    .index("by_private_version", ["profileId", "privateVersion"])
    .index("by_profile", ["profileId"])
    .index("by_profile_completed", ["profileId", "completedAt"])
    .index("by_profile_review_status_and_review_at", ["profileId", "reviewStatus", "reviewAt"]),
  drafts: defineTable({
    journalArchived: v.optional(v.literal(true)),
    privateVersion: v.optional(v.literal(1)),
    sealedStudy: v.optional(v.string()),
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
    answers: v.array(
      v.object({
        stepId: v.optional(v.string()),
        stepTitle: v.string(),
        answer: v.string()
      })
    ),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_profileId_and_journalArchived_and_updatedAt", ["profileId", "journalArchived", "updatedAt"])
    .index("by_private_version", ["profileId", "privateVersion"])
    .index("by_profile", ["profileId"])
    .index("by_profile_updated", ["profileId", "updatedAt"])
    .index("by_profile_passage_method", ["profileId", "passage", "methodId"]),
  personalEntries: defineTable({
    profileId: v.id("profiles"),
    note: v.string(),
    privateVersion: v.optional(v.literal(1)),
    journalArchived: v.optional(v.literal(true)),
    revision: v.number(),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_profile", ["profileId"])
    .index("by_private_version", ["profileId", "privateVersion"])
    .index("by_profileId_and_journalArchived_and_createdAt", ["profileId", "journalArchived", "createdAt"]),
  checkins: defineTable({
    journalArchived: v.optional(v.literal(true)),
    privateVersion: v.optional(v.literal(1)),
    profileId: v.id("profiles"),
    mood: v.string(),
    note: v.string(),
    sentAt: v.optional(v.number()),
    createdAt: v.number()
  })
    .index("by_profileId_and_journalArchived_and_createdAt", ["profileId", "journalArchived", "createdAt"])
    .index("by_private_version", ["profileId", "privateVersion"])
    .index("by_profile", ["profileId"])
    .index("by_profile_created", ["profileId", "createdAt"]),
  communityCircles: defineTable({
    name: v.string(),
    inviteCode: v.string(),
    ownerProfileId: v.id("profiles"),
    ownerAuthUserId: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_invite_code", ["inviteCode"])
    .index("by_owner_profile", ["ownerProfileId"]),
  communityMembers: defineTable({
    alertsMuted: v.optional(v.boolean()),
    circleId: v.id("communityCircles"),
    profileId: v.id("profiles"),
    authUserId: v.id("users"),
    role: v.union(v.literal("owner"), v.literal("member")),
    joinedAt: v.number()
  })
    .index("by_profile", ["profileId"])
    .index("by_circle", ["circleId"])
    .index("by_circle_and_profile", ["circleId", "profileId"]),
  communityFriends: defineTable({
    requesterMuted: v.optional(v.boolean()),
    recipientMuted: v.optional(v.boolean()),
    requesterProfileId: v.id("profiles"),
    recipientProfileId: v.id("profiles"),
    requesterAuthUserId: v.id("users"),
    recipientAuthUserId: v.id("users"),
    status: v.union(v.literal("pending"), v.literal("accepted")),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_requester", ["requesterProfileId"])
    .index("by_recipient", ["recipientProfileId"])
    .index("by_requester_and_recipient", ["requesterProfileId", "recipientProfileId"])
    .index("by_requester_created", ["requesterProfileId", "createdAt"])
    .index("by_requester_and_status", ["requesterProfileId", "status"])
    .index("by_recipient_and_status", ["recipientProfileId", "status"]),
  prayerRequests: defineTable({
    profileId: v.id("profiles"),
    circleId: v.optional(v.id("communityCircles")),
    authorMembership: v.optional(v.id("communityMembers")),
    note: v.string(),
    createdAt: v.number(),
    answeredAt: v.optional(v.number()),
    updates: v.array(v.object({ note: v.string(), createdAt: v.number() }))
  })
    .index("by_profileId", ["profileId"])
    .index("by_circleId", ["circleId"]),
  prayerInbox: defineTable({
    requestId: v.id("prayerRequests"),
    profileId: v.id("profiles"),
    friendship: v.optional(v.id("communityFriends")),
    membership: v.optional(v.id("communityMembers")),
    saved: v.boolean(),
    answered: v.boolean()
  })
    .index("by_requestId_profileId", ["requestId", "profileId"])
    .index("by_profileId_answered", ["profileId", "answered"])
    .index("by_profileId_answered_saved", ["profileId", "answered", "saved"]),
  communityPosts: defineTable({
    journalArchived: v.optional(v.literal(true)),
    circleId: v.optional(v.id("communityCircles")),
    recipientProfileId: v.optional(v.id("profiles")),
    checkinId: v.optional(v.id("checkins")),
    source: v.optional(v.union(v.literal("checkin"), v.literal("studyInsight"))),
    profileId: v.id("profiles"),
    authorName: v.string(),
    note: v.string(),
    passageReference: v.optional(v.string()),
    createdAt: v.number()
  })
    .index("by_profileId_and_journalArchived_and_checkinId_and_createdAt", ["profileId", "journalArchived", "checkinId", "createdAt"])
    .index("by_circle_created", ["circleId", "createdAt"])
    .index("by_recipient_profile_created", ["recipientProfileId", "createdAt"])
    .index("by_profile_created", ["profileId", "createdAt"])
    .index("by_checkin_id", ["checkinId"])
    .index("by_profile_and_recipient_profile_and_created", ["profileId", "recipientProfileId", "createdAt"])
    .index("by_recipient_profile_and_profile_and_created", ["recipientProfileId", "profileId", "createdAt"]),
  communityNotifications: defineTable({
    privateFirst: v.optional(v.boolean()),
    profileId: v.id("profiles"),
    muted: v.array(noticeGroup),
    sequence: v.number(),
    recent: v.array(noticeRecord)
  }).index("by_profileId", ["profileId"]),
  communityReplies: defineTable({
    postId: v.id("communityPosts"),
    profileId: v.id("profiles"),
    authorName: v.string(),
    note: v.string(),
    createdAt: v.number(),
    editedAt: v.optional(v.number())
  })
    .index("by_postId", ["postId"])
    .index("by_profileId", ["profileId"]),
  communityReactions: defineTable({
    postId: v.id("communityPosts"),
    profileId: v.id("profiles"),
    reaction: v.union(v.literal("amen"), v.literal("praying"), v.literal("encouraged")),
    createdAt: v.number()
  })
    .index("by_post", ["postId"])
    .index("by_profile", ["profileId"])
    .index("by_profile_created", ["profileId", "createdAt"])
    .index("by_post_and_profile_and_reaction", ["postId", "profileId", "reaction"]),
  memoryVerses: defineTable({
    privateVersion: v.optional(v.literal(1)),
    profileId: v.id("profiles"),
    reference: v.string(),
    verseText: v.string(),
    translationName: v.string(),
    note: v.optional(v.string()),
    collections: v.optional(v.array(v.string())),
    status: v.union(v.literal("new"), v.literal("learning"), v.literal("review"), v.literal("memorized")),
    practiceLevel: v.number(),
    reviewCount: v.number(),
    lastReviewedAt: v.optional(v.number()),
    nextReviewAt: v.optional(v.number()),
    reviewPreset: v.optional(v.string()),
    reviewIntervalDays: v.optional(v.number()),
    archivedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_private_version", ["profileId", "privateVersion"])
    .index("by_profile", ["profileId"])
    .index("by_profile_updated", ["profileId", "updatedAt"])
    .index("by_profile_reference", ["profileId", "reference"]),
  memoryHistory: defineTable({
    profileId: v.id("profiles"),
    memoryVerseId: v.optional(v.id("memoryVerses")),
    reference: v.string(),
    event: v.union(
      v.literal("added"),
      v.literal("updated"),
      v.literal("reviewed"),
      v.literal("repeated"),
      v.literal("scheduled"),
      v.literal("meditated"),
      v.literal("removed")
    ),
    practiceLevel: v.optional(v.number()),
    reviewCount: v.optional(v.number()),
    nextReviewAt: v.optional(v.number()),
    createdAt: v.number()
  })
    .index("by_profile_created", ["profileId", "createdAt"])
    .index("by_profile_memoryVerse_created", ["profileId", "memoryVerseId", "createdAt"]),
  memoryStats: defineTable({
    profileId: v.id("profiles"),
    currentPracticeRhythm: v.number(),
    bestPracticeRhythm: v.number(),
    lastPracticeDayKey: v.optional(v.string()),
    updatedAt: v.number()
  })
    .index("by_profile", ["profileId"]),
  studyStats: defineTable({
    profileId: v.id("profiles"),
    sessionCount: v.number(),
    minutes: v.number(),
    currentStreak: v.number(),
    bestStreak: v.number(),
    lastActiveDayKey: v.optional(v.string()),
    migrationStatus: v.union(v.literal("pending"), v.literal("backfilling"), v.literal("ready")),
    migrationPhase: v.optional(v.union(v.literal("sessions"), v.literal("checkins"), v.literal("memoryHistory"), v.literal("usageEvents"))),
    migrationCursor: v.optional(v.string()),
    migrationThroughAt: v.optional(v.number()),
    updatedAt: v.number()
  }).index("by_profile", ["profileId"]),
  studyDailyStats: defineTable({
    profileId: v.id("profiles"),
    dayKey: v.string(),
    studiesCompleted: v.number(),
    planReadingsCompleted: v.number(),
    planReadingsOpened: v.number(),
    chaptersRead: v.number(),
    bibleSearches: v.number(),
    memoryReviews: v.number(),
    memoryMeditations: v.number(),
    memorySaved: v.number(),
    worksheetsPrinted: v.number(),
    memoryCardsPrinted: v.number(),
    encouragementsShared: v.number(),
    bookmarksSaved: v.number(),
    updatedAt: v.number()
  })
    .index("by_profile_and_day_key", ["profileId", "dayKey"]),
  bibleReaderStates: defineTable({
    profileId: v.id("profiles"),
    translation: v.optional(v.union(v.literal("bsb"), v.literal("web"), v.literal("kjv"))),
    position: v.optional(v.object({ book: v.string(), chapter: v.number() })),
    history: v.optional(v.array(bibleReaderHistoryItem)),
    readChapters: v.optional(v.record(v.string(), v.array(v.number()))),
    activePlanId: v.optional(v.string()),
    followedPlanIds: v.optional(v.array(v.string())),
    startDates: v.optional(v.record(v.string(), v.string())),
    completedPlanDates: v.optional(v.record(v.string(), v.string())),
    completionCounts: v.optional(v.record(v.string(), v.number())),
    acknowledgedCareNotes: v.optional(v.array(v.string())),
    bookmarksMigrated: v.optional(v.boolean()),
    plansMigrated: v.optional(v.boolean()),
    revision: v.number(),
    updatedAt: v.number()
  }).index("by_profile", ["profileId"]),
  bibleBookmarks: defineTable({
    privateVersion: v.optional(v.literal(1)),
    profileId: v.id("profiles"),
    bookmarkId: v.string(),
    book: v.string(),
    chapter: v.number(),
    startVerse: v.optional(v.number()),
    endVerse: v.optional(v.number()),
    reference: v.string(),
    bookmarked: v.optional(v.boolean()),
    note: v.optional(v.string()),
    createdAt: v.string(),
    updatedAt: v.number()
  })
    .index("by_private_version", ["profileId", "privateVersion"])
    .index("by_profile", ["profileId"])
    .index("by_profile_and_bookmark_id", ["profileId", "bookmarkId"]),
  bibleVerseHighlights: defineTable({
    profileId: v.id("profiles"),
    book: v.string(),
    chapter: v.number(),
    verse: v.number(),
    color: v.union(v.literal("gold"), v.literal("blue"), v.literal("green")),
    updatedAt: v.number()
  })
    .index("by_profile", ["profileId"])
    .index("by_profileId_and_color", ["profileId", "color"])
    .index("by_profile_and_book_and_chapter_and_verse", ["profileId", "book", "chapter", "verse"]),
  customBibleReadingPlans: defineTable({
    profileId: v.id("profiles"),
    planId: v.string(),
    title: v.string(),
    description: v.string(),
    source: v.literal("custom"),
    category: v.optional(v.string()),
    days: v.array(bibleReadingPlanDay),
    updatedAt: v.number()
  })
    .index("by_profile", ["profileId"])
    .index("by_profile_and_plan_id", ["profileId", "planId"]),
  bibleReadingPlanCompletions: defineTable({
    profileId: v.id("profiles"),
    planId: v.string(),
    completedDays: v.array(v.number()),
    updatedAt: v.number()
  })
    .index("by_profile", ["profileId"])
    .index("by_profile_and_plan_id", ["profileId", "planId"]),
  feedback: defineTable({
    profileId: v.id("profiles"),
    category: v.union(v.literal("bug"), v.literal("confusing"), v.literal("suggestion"), v.literal("encouragement"), v.literal("other")),
    message: v.string(),
    tab: v.optional(v.string()),
    device: v.optional(v.string()),
    status: v.union(v.literal("new"), v.literal("reviewed"), v.literal("actioned"), v.literal("ignored")),
    adminNote: v.optional(v.string()),
    createdAt: v.number()
  })
    .index("by_profile_created", ["profileId", "createdAt"])
    .index("by_status_created", ["status", "createdAt"])
    .index("by_category_and_created_at", ["category", "createdAt"])
    .index("by_tab_and_created_at", ["tab", "createdAt"])
    .index("by_status_and_category_and_created_at", ["status", "category", "createdAt"])
    .index("by_status_and_tab_and_created_at", ["status", "tab", "createdAt"])
    .index("by_category_and_tab_and_created_at", ["category", "tab", "createdAt"])
    .index("by_status_and_category_and_tab_and_created_at", ["status", "category", "tab", "createdAt"])
    .index("by_created", ["createdAt"]),
  usageEvents: defineTable({
    profileId: v.id("profiles"),
    eventType: v.string(),
    reference: v.optional(v.string()),
    methodId: v.optional(v.string()),
    methodName: v.optional(v.string()),
    translation: v.optional(v.string()),
    tab: v.optional(v.string()),
    book: v.optional(v.string()),
    chapter: v.optional(v.number()),
    createdAt: v.number(),
    expiresAt: v.optional(v.number())
  })
    .index("by_profile_created", ["profileId", "createdAt"])
    .index("by_event_type_created", ["eventType", "createdAt"])
    .index("by_created", ["createdAt"])
    .index("by_expires_at", ["expiresAt"]),
  usageAnalyticsDaily: defineTable({
    dayKey: v.string(),
    dimensionKey: v.string(),
    eventType: v.string(),
    methodId: v.optional(v.string()),
    translation: v.optional(v.string()),
    tab: v.optional(v.string()),
    book: v.optional(v.string()),
    count: v.number(),
    updatedAt: v.number()
  })
    .index("by_dimension_key", ["dimensionKey"])
    .index("by_day_key", ["dayKey"])
    .index("by_event_type_and_day_key", ["eventType", "dayKey"]),
  publicAnalyticsEvents: defineTable({
    eventType: v.union(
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
    ),
    pagePath: v.optional(v.string()),
    source: v.optional(v.string()),
    ctaTarget: v.optional(v.string()),
    methodId: v.optional(v.string()),
    funnelId: v.optional(v.string()),
    createdAt: v.number(),
    expiresAt: v.optional(v.number())
  })
    .index("by_created", ["createdAt"])
    .index("by_event_type_created", ["eventType", "createdAt"])
    .index("by_page_path_created", ["pagePath", "createdAt"])
    .index("by_expires_at", ["expiresAt"]),
  publicAnalyticsDaily: defineTable({
    dayKey: v.string(),
    dimensionKey: v.string(),
    eventType: v.union(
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
    ),
    pagePath: v.optional(v.string()),
    source: v.optional(v.string()),
    ctaTarget: v.optional(v.string()),
    methodId: v.optional(v.string()),
    count: v.number(),
    updatedAt: v.number()
  })
    .index("by_dimension_key", ["dimensionKey"])
    .index("by_day_key", ["dayKey"]),
  reliabilityEvents: defineTable({
    kind: v.union(v.literal("client_error"), v.literal("provider_request")),
    surface: v.optional(v.string()),
    provider: v.string(),
    operation: v.string(),
    outcome: v.union(v.literal("success"), v.literal("error"), v.literal("timeout")),
    durationMs: v.optional(v.number()),
    errorCode: v.optional(v.union(v.literal("network"), v.literal("http_4xx"), v.literal("http_5xx"), v.literal("timeout"), v.literal("unknown"))),
    createdAt: v.number(),
    expiresAt: v.number()
  })
    .index("by_created", ["createdAt"])
    .index("by_expires_at", ["expiresAt"])
    .index("by_provider_created", ["provider", "createdAt"]),
  reliabilityDaily: defineTable({
    dayKey: v.string(),
    dimensionKey: v.string(),
    kind: v.union(v.literal("client_error"), v.literal("provider_request")),
    surface: v.optional(v.string()),
    provider: v.string(),
    operation: v.string(),
    outcome: v.union(v.literal("success"), v.literal("error"), v.literal("timeout")),
    errorCode: v.optional(v.union(v.literal("network"), v.literal("http_4xx"), v.literal("http_5xx"), v.literal("timeout"), v.literal("unknown"))),
    count: v.number(),
    durationCount: v.number(),
    durationSumMs: v.number(),
    durationLt250: v.number(),
    durationLt1000: v.number(),
    durationLt3000: v.number(),
    durationLt8000: v.number(),
    durationGte8000: v.number(),
    updatedAt: v.number()
  })
    .index("by_dimension_key", ["dimensionKey"])
    .index("by_day_key", ["dayKey"]),
  adminNotificationState: defineTable({
    key: v.string(),
    profileId: v.optional(v.id("profiles")),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    triggeredAt: v.number()
  })
    .index("by_key", ["key"])
    .index("by_profile", ["profileId"]),
  accountDeletionRequests: defineTable({
    profileId: v.id("profiles"),
    authUserId: v.optional(v.id("users")),
    displayName: v.string(),
    email: v.optional(v.string()),
    note: v.optional(v.string()),
    status: v.union(v.literal("pending"), v.literal("cancelled"), v.literal("approved")),
    requestedAt: v.number(),
    reviewedAt: v.optional(v.number()),
    reviewedBy: v.optional(v.id("users")),
    completedAt: v.optional(v.number())
  })
    .index("by_profile_status", ["profileId", "status"])
    .index("by_status_requested", ["status", "requestedAt"])
    .index("by_status_and_completed_at_and_requested_at", ["status", "completedAt", "requestedAt"]),
  cleanupJobs: defineTable({
    kind: v.union(v.literal("profile"), v.literal("circle"), v.literal("post")),
    profileId: v.optional(v.id("profiles")),
    authUserId: v.optional(v.id("users")),
    circleId: v.optional(v.id("communityCircles")),
    postId: v.optional(v.id("communityPosts")),
    deletionRequestId: v.optional(v.id("accountDeletionRequests")),
    requestedBy: v.optional(v.id("users")),
    cleanupReason: v.optional(v.union(v.literal("automatic_empty_local"), v.literal("admin_empty_local"))),
    phase: v.string(),
    status: v.union(v.literal("pending"), v.literal("running"), v.literal("complete"), v.literal("failed")),
    attempts: v.optional(v.number()),
    lastError: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_status_and_created_at", ["status", "createdAt"])
    .index("by_profile_and_status", ["profileId", "status"])
    .index("by_deletion_request_id", ["deletionRequestId"])
    .index("by_circle_and_status", ["circleId", "status"])
    .index("by_post_and_status", ["postId", "status"]),
  adminGuestCleanupRuns: defineTable({
    adminUserId: v.id("users"),
    actorLabel: v.string(),
    status: v.union(v.literal("running"), v.literal("completed"), v.literal("failed")),
    scanned: v.number(),
    queued: v.number(),
    removed: v.number(),
    kept: v.number(),
    failed: v.number(),
    pendingJobIds: v.array(v.id("cleanupJobs")),
    cursor: v.optional(v.string()),
    scanDone: v.boolean(),
    error: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_created_at", ["createdAt"])
    .index("by_status", ["status"]),
  adminAuditLog: defineTable({
    adminUserId: v.id("users"),
    action: v.string(),
    targetProfileId: v.optional(v.id("profiles")),
    targetUserId: v.optional(v.id("users")),
    targetEmail: v.optional(v.string()),
    actorLabel: v.optional(v.string()),
    targetLabel: v.optional(v.string()),
    details: v.optional(v.string()),
    createdAt: v.number()
  })
    .index("by_created", ["createdAt"])
    .index("by_action_and_created_at", ["action", "createdAt"])
    .index("by_admin_created", ["adminUserId", "createdAt"]),
  securityEvents: defineTable({
    profileId: v.id("profiles"),
    eventType: v.string(),
    details: v.optional(v.string()),
    createdAt: v.number()
  })
    .index("by_profile_created", ["profileId", "createdAt"])
    .index("by_event_type_created", ["eventType", "createdAt"])
    .index("by_created", ["createdAt"])
});
