import { memorySeasons } from "../data/seasonalMemory";
import { requireWritingConsent, requireWriteVersion, privateNote } from "./privateFields";
import { authorizeProfileAccess } from "./profileAccess";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { assertCollectionLimit, assertProfileCanWrite, enforceRecentLimit } from "./security";
import { recordStudyActivity } from "./statisticsModel";
import { v } from "convex/values";

const memoryStatus = v.union(v.literal("new"), v.literal("learning"), v.literal("review"), v.literal("memorized"));
const reviewPreset = v.union(
  v.literal("later-today"),
  v.literal("daily"),
  v.literal("tomorrow"),
  v.literal("two-days"),
  v.literal("three-days"),
  v.literal("four-days"),
  v.literal("five-days"),
  v.literal("six-days"),
  v.literal("next-week"),
  v.literal("fortnightly"),
  v.literal("three-weeks"),
  v.literal("next-month"),
  v.literal("three-months"),
  v.literal("six-months"),
  v.literal("annually")
);
const memoryHistoryEvent = v.union(
  v.literal("added"),
  v.literal("updated"),
  v.literal("reviewed"),
  v.literal("repeated"),
  v.literal("scheduled"),
  v.literal("meditated"),
  v.literal("removed")
);

export const saveVerse = mutation({
  args: {
    preserveNote: v.optional(v.literal(true)),
    journalVersion: v.optional(v.literal(1)),
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    reference: v.string(),
    verseText: v.string(),
    translationName: v.string(),
    note: v.optional(v.string()),
    collections: v.optional(v.array(v.string())),
    localDayKey: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    requireWriteVersion(profile, args.journalVersion);
    if (args.preserveNote && (!profile.journalVerifier || args.note !== undefined)) {
      throw new Error("A note cannot be supplied when preserving private writing.");
    }
    if (args.note) requireWritingConsent(profile);
    assertProfileCanWrite(profile);
    const cleaned = {
      profileId: args.profileId,
      reference: clampText(args.reference, 160),
      verseText: clampText(args.verseText, 5000),
      translationName: clampText(args.translationName, 120),
      privateVersion: profile.journalVerifier ? 1 as const : undefined,
      note: privateNote(!!profile.journalVerifier, args.note, 2000)
    };

    const now = Date.now();
    const selectedCollections = cleanCollections(args.collections || []);
    const existing = await ctx.db
      .query("memoryVerses")
      .withIndex("by_profile_reference", (q) => q.eq("profileId", args.profileId).eq("reference", cleaned.reference))
      .first();

    if (existing) {
      const recentUpdates = await ctx.db
        .query("memoryVerses")
        .withIndex("by_profile_updated", (q) => q.eq("profileId", args.profileId))
        .order("desc")
        .take(80);
      await enforceRecentLimit(ctx, args.profileId, recentUpdates, "updatedAt", { max: 80, windowMs: 60 * 60 * 1000, label: "Memory verse update" });
      await ctx.db.patch(existing._id, {
        verseText: cleaned.verseText,
        translationName: cleaned.translationName,
        privateVersion: cleaned.privateVersion,
        ...(args.preserveNote ? {} : { note: cleaned.note }),
        ...(selectedCollections.length ? { collections: cleanCollections([...(existing.collections || []), ...selectedCollections]) } : {}),
        updatedAt: now
      });
      await insertMemoryHistory(ctx, {
        profileId: args.profileId,
        memoryVerseId: existing._id,
        reference: cleaned.reference,
        event: "updated",
        practiceLevel: existing.practiceLevel,
        reviewCount: existing.reviewCount,
        nextReviewAt: existing.nextReviewAt,
        createdAt: now,
        localDayKey: args.localDayKey
      });
      return existing._id;
    }

    const savedVerses = await ctx.db
      .query("memoryVerses")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .take(501);
    assertCollectionLimit(savedVerses.length, 500, "Saved memory verse");
    const recentNewVerses = await ctx.db
      .query("memoryVerses")
      .withIndex("by_profile_updated", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(40);
    await enforceRecentLimit(ctx, args.profileId, recentNewVerses, "updatedAt", { max: 40, windowMs: 60 * 60 * 1000, label: "New memory verse" });

    return insertNewVerse(ctx, cleaned, selectedCollections, now, args.localDayKey);
  }
});

async function insertNewVerse(
  ctx: MutationCtx,
  verse: { profileId: Id<"profiles">; reference: string; verseText: string; translationName: string; privateVersion?: 1; note?: string },
  collections: string[], now: number, localDayKey?: string
) {
  const memoryVerseId = await ctx.db.insert("memoryVerses", {
    ...verse, ...(collections.length ? { collections } : {}),
    status: "new", practiceLevel: 1, reviewCount: 0, createdAt: now, updatedAt: now
  });
  await insertMemoryHistory(ctx, {
    profileId: verse.profileId, memoryVerseId, reference: verse.reference, event: "added",
    practiceLevel: 1, reviewCount: 0, createdAt: now, localDayKey
  });
  return memoryVerseId;
}

export const list = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    limit: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    const requestedLimit = args.limit ?? 50;
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(500, Math.floor(requestedLimit))) : 50;

    return await ctx.db
      .query("memoryVerses")
      .withIndex("by_profile_updated", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(limit);
  }
});

export const homeSummary = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    dueThrough: v.number()
  },
  returns: v.object({ dueCount: v.number() }),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const verses = await ctx.db.query("memoryVerses")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .take(500);
    return {
      dueCount: verses.filter((verse) => !verse.archivedAt && (!verse.nextReviewAt || verse.nextReviewAt < args.dueThrough)).length
    };
  }
});

export const recordPractice = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.id("memoryVerses"),
    result: v.union(v.literal("again"), v.literal("got-it")),
    practiceLevel: v.number(),
    localDayKey: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const recentHistory = await ctx.db
      .query("memoryHistory")
      .withIndex("by_profile_created", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(240);
    await enforceRecentLimit(ctx, args.profileId, recentHistory, "createdAt", { max: 240, windowMs: 60 * 60 * 1000, label: "Memory practice" });

    const verse = await ctx.db.get(args.memoryVerseId);
    if (!verse || verse.profileId !== args.profileId || verse.archivedAt) return false;

    const now = Date.now();
    const currentPracticeLevel = Math.max(1, Math.min(3, Math.round(args.practiceLevel || 1)));
    const nextPracticeLevel = args.result === "got-it" ? Math.min(3, currentPracticeLevel + 1) : Math.max(1, currentPracticeLevel - 1);
    const status = currentPracticeLevel >= 3 && args.result === "got-it" ? "memorized" : nextPracticeLevel >= 2 ? "review" : "learning";
    const savedReviewDelay = typeof verse.reviewIntervalDays === "number" && verse.reviewIntervalDays > 0
      ? 1000 * 60 * 60 * 24 * verse.reviewIntervalDays
      : null;
    const nextReviewDelay = args.result === "got-it"
      ? savedReviewDelay ?? 1000 * 60 * 60 * 24 * nextPracticeLevel
      : 1000 * 60 * 60 * 4;

    await ctx.db.patch(args.memoryVerseId, {
      status,
      practiceLevel: nextPracticeLevel,
      reviewCount: verse.reviewCount + 1,
      lastReviewedAt: now,
      nextReviewAt: now + nextReviewDelay,
      updatedAt: now
    });
    await insertMemoryHistory(ctx, {
      profileId: args.profileId,
      memoryVerseId: args.memoryVerseId,
      reference: verse.reference,
      event: args.result === "got-it" ? "reviewed" : "repeated",
      practiceLevel: currentPracticeLevel,
      reviewCount: verse.reviewCount + 1,
      nextReviewAt: now + nextReviewDelay,
      createdAt: now,
      localDayKey: args.localDayKey
    });
    await updateMemoryPracticeRhythm(ctx, args.profileId, args.localDayKey, now);
    return true;
  }
});

export const archive = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.id("memoryVerses")
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const verse = await ctx.db.get(args.memoryVerseId);
    if (!verse || verse.profileId !== args.profileId) return false;
    if (!verse.archivedAt) await ctx.db.patch(verse._id, { archivedAt: Date.now(), updatedAt: Date.now() });
    return true;
  }
});

export const restore = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.id("memoryVerses")
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const verse = await ctx.db.get(args.memoryVerseId);
    if (!verse || verse.profileId !== args.profileId) return false;
    if (verse.archivedAt) await ctx.db.patch(verse._id, { archivedAt: undefined, nextReviewAt: Date.now(), updatedAt: Date.now() });
    return true;
  }
});

export const remove = mutation({
  args: {
    preserveNote: v.optional(v.literal(true)),
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.id("memoryVerses")
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);

    const verse = await ctx.db.get(args.memoryVerseId);
    if (!verse || verse.profileId !== args.profileId) return false;

    if (args.preserveNote && verse.note) throw new Error("Unlock before removing a verse with a private note.");
    const history = await ctx.db.query("memoryHistory")
      .withIndex("by_profile_memoryVerse_created", (q) => q.eq("profileId", args.profileId).eq("memoryVerseId", args.memoryVerseId))
      .take(100);
    for (const item of history) await ctx.db.delete(item._id);
    await ctx.db.delete(args.memoryVerseId);
    if (history.length === 100) {
      await ctx.scheduler.runAfter(0, internal.memory.deleteRemovedVerseHistoryBatch, {
        profileId: args.profileId,
        memoryVerseId: args.memoryVerseId
      });
    }
    return true;
  }
});

export const deleteRemovedVerseHistoryBatch = internalMutation({
  args: { profileId: v.id("profiles"), memoryVerseId: v.id("memoryVerses") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const history = await ctx.db.query("memoryHistory")
      .withIndex("by_profile_memoryVerse_created", (q) => q.eq("profileId", args.profileId).eq("memoryVerseId", args.memoryVerseId))
      .take(100);
    for (const item of history) await ctx.db.delete(item._id);
    if (history.length === 100) await ctx.scheduler.runAfter(0, internal.memory.deleteRemovedVerseHistoryBatch, args);
    return null;
  }
});

export const scheduleReview = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.id("memoryVerses"),
    preset: reviewPreset
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);

    const verse = await ctx.db.get(args.memoryVerseId);
    if (!verse || verse.profileId !== args.profileId || verse.archivedAt) return false;

    const now = Date.now();
    const reviewIntervalDays = reviewPresetDays(args.preset);
    const nextReviewAt = now + reviewPresetDelay(args.preset);
    await ctx.db.patch(args.memoryVerseId, {
      status: verse.status === "memorized" ? verse.status : "review",
      nextReviewAt,
      reviewPreset: args.preset,
      ...(reviewIntervalDays > 0 ? { reviewIntervalDays } : {}),
      updatedAt: now
    });
    await insertMemoryHistory(ctx, {
      profileId: args.profileId,
      memoryVerseId: args.memoryVerseId,
      reference: verse.reference,
      event: "scheduled",
      practiceLevel: verse.practiceLevel,
      reviewCount: verse.reviewCount,
      nextReviewAt,
      createdAt: now
    });
    return true;
  }
});

export const updateCollections = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.id("memoryVerses"),
    collections: v.array(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);

    const verse = await ctx.db.get(args.memoryVerseId);
    if (!verse || verse.profileId !== args.profileId) return false;

    const collections = cleanCollections(args.collections);
    const recentUpdates = await ctx.db
      .query("memoryVerses")
      .withIndex("by_profile_updated", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(80);
    await enforceRecentLimit(ctx, args.profileId, recentUpdates, "updatedAt", { max: 80, windowMs: 60 * 60 * 1000, label: "Memory collection update" });

    await ctx.db.patch(args.memoryVerseId, {
      collections,
      updatedAt: Date.now()
    });
    return true;
  }
});

export const createCollection = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    name: v.string(),
    memoryVerseIds: v.optional(v.array(v.id("memoryVerses"))),
    seasonal: v.optional(v.object({
      append: v.optional(v.boolean()),
      single: v.optional(v.union(v.literal("all"), v.literal("existing"), v.literal("new"))),
      season: v.union(v.literal("advent"), v.literal("christmas"), v.literal("holyWeek"), v.literal("easter")),
      translation: v.union(v.literal("bsb"), v.literal("web"), v.literal("kjv")),
      passages: v.array(v.object({ reference: v.string(), text: v.string() })),
      localDayKey: v.string()
    }))
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const seasonal = args.seasonal;
    const destination = seasonal?.single;
    const append = seasonal?.append;
    if (append && destination) throw new Error("Choose one seasonal save mode.");
    const create = !append && (!destination || destination === "new");
    const name = args.name.trim().replace(/\s+/g, " ");
    if (destination === "all" ? !!name : !name || name.length > 40 || ["all verses", "due for review"].includes(name.toLowerCase())) {
      throw new Error("Choose a collection name of up to 40 characters.");
    }
    const preferences = profile.uiPreferences || {};
    const savedNames = Array.isArray(preferences.memoryCollectionNames) ? preferences.memoryCollectionNames : [];
    const verses = await ctx.db.query("memoryVerses")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .take(501);
    if (verses.length > 500) throw new Error("Saved memory verse limit reached.");
    const names = new Set([...savedNames, ...verses.flatMap(verse => verse.collections ?? [])]);
    if (create) {
      if ([...names].some(existing => existing.toLowerCase() === name.toLowerCase())) {
        throw new Error("A collection with that name already exists.");
      }
      assertCollectionLimit(savedNames.length, 80, "Memory collection");
    } else if ((append || destination === "existing") && !names.has(name)) {
      throw new Error("Collection no longer available.");
    }
    const selectedIds = Array.from(new Set(args.memoryVerseIds || []));
    if (selectedIds.length > 50) throw new Error("Choose up to 50 saved verses for one collection.");
    const selected = selectedIds.map((id) => verses.find((verse) => verse._id === id));
    // Resolve references inside the transaction. A second device may have
    // saved, annotated or archived a passage since the preview was loaded.
    const additions: { reference: string; text: string }[] = [];
    if (seasonal) {
      if (args.memoryVerseIds) throw new Error("Choose one collection source.");
      const readings = memorySeasons[seasonal.season].readings;
      if (seasonal.passages.length !== (destination ? 1 : readings.length)) throw new Error("Incomplete seasonal collection.");
      requireWriteVersion(profile, profile.journalVerifier ? 1 : undefined);
      let alreadyIncluded = false;
      for (const [index, passage] of seasonal.passages.entries()) {
        const { reference } = passage;
        const valid = destination ? readings.some(item => item.reference === reference) : readings[index].reference === reference;
        if (!valid || !passage.text.trim() || passage.text.length > 5000) {
          throw new Error("Invalid seasonal reading.");
        }
        const match = verses.find(verse => verse.reference === reference);
        if (!match) additions.push(passage);
        else if (!match.archivedAt) {
          // A second device may have completed this save already.
          if (destination === "all" || match.collections?.includes(name)) {
            alreadyIncluded = true;
            continue;
          }
          selected.push(match);
        }
      }
      if (!selected.length && !additions.length) {
        if (alreadyIncluded) return name;
        throw new Error("All passages are archived.");
      }
      if (additions.length) {
        assertCollectionLimit(verses.length + additions.length - 1, 500, "Saved memory verse");
        await enforceRecentLimit(ctx, args.profileId, verses, "updatedAt", {
          max: 41 - additions.length, windowMs: 60 * 60 * 1000, label: "New memory verse"
        });
      }
    }
    if (selected.some((verse) => !verse || verse.archivedAt)) {
      throw new Error("One of the selected verses is no longer in All Verses. Refresh and try again.");
    }
    if (selected.some((verse) => verse && (verse.collections || []).length >= 8)) {
      throw new Error("A selected verse already belongs to the maximum of 8 collections.");
    }
    const order = Array.isArray(preferences.memoryCollectionOrder) ? preferences.memoryCollectionOrder : [];
    const now = Date.now();
    if (seasonal) {
      const translationName = { bsb: "Berean Standard Bible", web: "World English Bible", kjv: "King James Version" }[seasonal.translation];
      for (const { reference, text } of additions) {
        await insertNewVerse(ctx, {
          profileId: args.profileId, reference, verseText: text.trim(), translationName,
          privateVersion: profile.journalVerifier ? 1 : undefined
        }, name ? [name] : [], now, seasonal.localDayKey);
      }
    }
    for (const verse of selected) {
      if (!verse) continue;
      await ctx.db.patch(verse._id, {
        collections: cleanCollections([...(verse.collections || []), name]),
        updatedAt: now
      });
    }
    if (!create) return name;
    await ctx.db.patch(args.profileId, {
      uiPreferences: {
        ...preferences,
        memoryCollectionNames: [...savedNames, name],
        memoryCollectionOrder: [...order.filter((existing) => existing !== name), name].slice(0, 80)
      },
      updatedAt: now
    });
    return name;
  }
});

export const renameCollection = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    oldName: v.string(),
    newName: v.string(),
    order: v.array(v.string())
  },
  returns: v.object({ renamedCount: v.number() }),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const oldName = args.oldName.trim().replace(/\s+/g, " ");
    const newName = args.newName.trim().replace(/\s+/g, " ");
    if (!oldName || !newName || newName.length > 40 || ["all verses", "due for review"].includes(newName.toLowerCase())) {
      throw new Error("Choose a collection name of up to 40 characters.");
    }

    const verses = await ctx.db.query("memoryVerses")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .take(501);
    assertCollectionLimit(verses.length, 500, "Saved memory verse");
    const preferences = profile.uiPreferences || {};
    const savedNames = Array.isArray(preferences.memoryCollectionNames) ? preferences.memoryCollectionNames : [];
    const matching = verses.filter((verse) => (verse.collections || []).includes(oldName));
    if (!savedNames.includes(oldName) && !matching.some((verse) => !verse.archivedAt)) throw new Error("Collection no longer exists.");
    if (savedNames.some((name) => name !== oldName && name.toLowerCase() === newName.toLowerCase()) ||
      verses.some((verse) => (verse.collections || []).some((name) => name !== oldName && name.toLowerCase() === newName.toLowerCase()))) {
      throw new Error("A collection with that name already exists.");
    }

    const nextSavedNames = savedNames.map((name) => name === oldName ? newName : name);
    const activeNames = new Set(verses.filter((verse) => !verse.archivedAt)
      .flatMap((verse) => verse.collections || [])
      .map((name) => name === oldName ? newName : name));
    nextSavedNames.forEach((name) => activeNames.add(name));
    const order = Array.from(new Set(args.order
      .map((name) => name === oldName ? newName : name.trim())
      .filter((name) => activeNames.has(name)))).slice(0, 80);
    const now = Date.now();
    for (const verse of matching) {
      await ctx.db.patch(verse._id, {
        collections: cleanCollections((verse.collections || []).map((name) => name === oldName ? newName : name))
      });
    }
    await ctx.db.patch(args.profileId, {
      uiPreferences: {
        ...preferences,
        memoryCollectionNames: nextSavedNames,
        memoryCollectionOrder: order,
        ...(preferences.memoryCollectionFilter === oldName ? { memoryCollectionFilter: newName } : {})
      },
      updatedAt: now
    });
    return { renamedCount: matching.length };
  }
});

export const deleteCollection = mutation({
  args: {
    preserveNote: v.optional(v.literal(true)),
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    name: v.string(),
    mode: v.union(v.literal("keep-verses"), v.literal("delete-exclusive-verses")),
    expectedVerseIds: v.array(v.id("memoryVerses")),
    expectedExclusiveIds: v.array(v.id("memoryVerses"))
  },
  returns: v.object({ keptCount: v.number(), deletedCount: v.number() }),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const name = args.name.trim();
    if (!name || ["all verses", "due for review"].includes(name.toLowerCase())) {
      throw new Error("That collection cannot be deleted.");
    }
    const preferences = profile.uiPreferences || {};
    const savedNames = Array.isArray(preferences.memoryCollectionNames) ? preferences.memoryCollectionNames : [];
    const verses = await ctx.db.query("memoryVerses")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .take(501);
    assertCollectionLimit(verses.length, 500, "Saved memory verse");
    const matching = verses.filter((verse) => (verse.collections || []).includes(name));
    if (!savedNames.includes(name) && matching.length === 0) throw new Error("Collection no longer exists.");
    const exclusive = matching.filter((verse) => (verse.collections || []).filter((collection) => collection !== name).length === 0);
    const sameIds = (actual: Id<"memoryVerses">[], expected: Id<"memoryVerses">[]) => {
      if (actual.length !== expected.length) return false;
      const actualSorted = actual.map(String).sort();
      const expectedSorted = expected.map(String).sort();
      return actualSorted.every((id, index) => id === expectedSorted[index]);
    };
    if (!sameIds(matching.map((verse) => verse._id), args.expectedVerseIds) ||
      !sameIds(exclusive.map((verse) => verse._id), args.expectedExclusiveIds)) {
      throw new Error("This collection changed. Review its verses and try again.");
    }

    const now = Date.now();
    let deletedCount = 0;
    for (const verse of matching) {
      const remaining = (verse.collections || []).filter((collection) => collection !== name);
      if (args.mode === "delete-exclusive-verses" && remaining.length === 0) {
        if (args.preserveNote && verse.note) throw new Error("Unlock before removing verses with private notes.");
        await ctx.db.delete(verse._id);
        await ctx.scheduler.runAfter(0, internal.memory.deleteRemovedVerseHistoryBatch, {
          profileId: args.profileId,
          memoryVerseId: verse._id
        });
        deletedCount += 1;
      } else {
        await ctx.db.patch(verse._id, { collections: remaining, updatedAt: now });
      }
    }
    await ctx.db.patch(args.profileId, {
      uiPreferences: {
        ...preferences,
        memoryCollectionNames: savedNames.filter((savedName) => savedName !== name),
        memoryCollectionOrder: (Array.isArray(preferences.memoryCollectionOrder) ? preferences.memoryCollectionOrder : []).filter((savedName) => savedName !== name),
        ...(preferences.memoryCollectionFilter === name ? { memoryCollectionFilter: "all" } : {})
      },
      updatedAt: now
    });
    return { keptCount: matching.length - deletedCount, deletedCount };
  }
});

export const listHistory = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.optional(v.id("memoryVerses")),
    limit: v.optional(v.number())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const limit = Math.max(1, Math.min(args.limit ?? 80, 150));

    if (args.memoryVerseId) {
      return await ctx.db
        .query("memoryHistory")
        .withIndex("by_profile_memoryVerse_created", (q) =>
          q.eq("profileId", args.profileId).eq("memoryVerseId", args.memoryVerseId)
        )
        .order("desc")
        .take(limit);
    }

    return await ctx.db
      .query("memoryHistory")
      .withIndex("by_profile_created", (q) => q.eq("profileId", args.profileId))
      .order("desc")
      .take(limit);
  }
});

export const recordHistoryEvent = mutation({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles"),
    memoryVerseId: v.id("memoryVerses"),
    event: memoryHistoryEvent,
    practiceLevel: v.optional(v.number()),
    localDayKey: v.optional(v.string())
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const profile = await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    assertProfileCanWrite(profile);
    const verse = await ctx.db.get(args.memoryVerseId);
    if (!verse || verse.profileId !== args.profileId) return false;

    await insertMemoryHistory(ctx, {
      profileId: args.profileId,
      memoryVerseId: args.memoryVerseId,
      reference: verse.reference,
      event: args.event,
      practiceLevel: args.practiceLevel ?? verse.practiceLevel,
      reviewCount: verse.reviewCount,
      nextReviewAt: verse.nextReviewAt,
      createdAt: Date.now(),
      localDayKey: args.localDayKey
    });
    if (args.event === "reviewed" || args.event === "repeated") {
      await updateMemoryPracticeRhythm(ctx, args.profileId, args.localDayKey, Date.now());
    }
    return true;
  }
});

export const stats = query({
  args: {
    clientKey: v.optional(v.string()),
    profileId: v.id("profiles")
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    await authorizeProfileAccess(ctx, args.profileId, args.clientKey);
    const memoryStats = await ctx.db
      .query("memoryStats")
      .withIndex("by_profile", (q) => q.eq("profileId", args.profileId))
      .first();

    return {
      currentPracticeRhythm: memoryStats?.currentPracticeRhythm ?? 0,
      bestPracticeRhythm: memoryStats?.bestPracticeRhythm ?? 0,
      lastPracticeDayKey: memoryStats?.lastPracticeDayKey,
      updatedAt: memoryStats?.updatedAt ?? 0
    };
  }
});

async function insertMemoryHistory(
  ctx: MutationCtx,
  event: {
    profileId: Id<"profiles">;
    memoryVerseId?: Id<"memoryVerses">;
    reference: string;
    event: "added" | "updated" | "reviewed" | "repeated" | "scheduled" | "meditated" | "removed";
    practiceLevel?: number;
    reviewCount?: number;
    nextReviewAt?: number;
    createdAt: number;
    localDayKey?: string;
  }
) {
  await ctx.db.insert("memoryHistory", {
    profileId: event.profileId,
    memoryVerseId: event.memoryVerseId,
    reference: clampText(event.reference, 160),
    event: event.event,
    practiceLevel: event.practiceLevel,
    reviewCount: event.reviewCount,
    nextReviewAt: event.nextReviewAt,
    createdAt: event.createdAt
  });
  const increments = event.event === "added"
    ? { memorySaved: 1 }
    : event.event === "reviewed"
      ? { memoryReviews: 1 }
      : event.event === "meditated"
        ? { memoryMeditations: 1 }
        : null;
  if (increments) {
    await recordStudyActivity(ctx, {
      profileId: event.profileId,
      timestamp: event.createdAt,
      localDayKey: event.localDayKey,
      increments
    });
  }
}

async function updateMemoryPracticeRhythm(ctx: MutationCtx, profileId: Id<"profiles">, localDayKey: string | undefined, now: number) {
  const dayKey = cleanLocalDayKey(localDayKey) || dayKeyFromTimestamp(now);
  const existing = await ctx.db
    .query("memoryStats")
    .withIndex("by_profile", (q) => q.eq("profileId", profileId))
    .first();

  if (!existing) {
    const seed = await recentPracticeRhythmSeed(ctx, profileId);
    const currentPracticeRhythm = Math.max(1, seed.current);
    const bestPracticeRhythm = Math.max(1, seed.longest, currentPracticeRhythm);
    await ctx.db.insert("memoryStats", {
      profileId,
      currentPracticeRhythm,
      bestPracticeRhythm,
      lastPracticeDayKey: dayKey,
      updatedAt: now
    });
    return;
  }

  if (existing.lastPracticeDayKey === dayKey) {
    await ctx.db.patch(existing._id, {
      bestPracticeRhythm: Math.max(existing.bestPracticeRhythm || 0, existing.currentPracticeRhythm || 1),
      updatedAt: now
    });
    return;
  }

  const diffDays = dayKeyDifference(existing.lastPracticeDayKey, dayKey);
  if (diffDays < 0) {
    await ctx.db.patch(existing._id, { updatedAt: now });
    return;
  }
  const nextCurrent = diffDays === 1 ? (existing.currentPracticeRhythm || 0) + 1 : 1;
  await ctx.db.patch(existing._id, {
    currentPracticeRhythm: nextCurrent,
    bestPracticeRhythm: Math.max(existing.bestPracticeRhythm || 0, nextCurrent),
    lastPracticeDayKey: dayKey,
    updatedAt: now
  });
}

function cleanLocalDayKey(value: string | undefined) {
  const cleaned = clampText(value, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(cleaned) ? cleaned : "";
}

function dayKeyFromTimestamp(timestamp: number) {
  const date = new Date(timestamp);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function dayKeyDifference(previousDayKey: string | undefined, nextDayKey: string) {
  const previousTime = dayKeyToUtcTime(previousDayKey);
  const nextTime = dayKeyToUtcTime(nextDayKey);
  if (!Number.isFinite(previousTime) || !Number.isFinite(nextTime)) return 0;
  return Math.round((nextTime - previousTime) / (1000 * 60 * 60 * 24));
}

function dayKeyToUtcTime(dayKey: string | undefined) {
  const cleaned = cleanLocalDayKey(dayKey);
  if (!cleaned) return Number.NaN;
  const [year, month, day] = cleaned.split("-").map((part) => Number(part));
  return Date.UTC(year, month - 1, day);
}

async function recentPracticeRhythmSeed(ctx: MutationCtx, profileId: Id<"profiles">) {
  const history = await ctx.db
    .query("memoryHistory")
    .withIndex("by_profile_created", (q) => q.eq("profileId", profileId))
    .order("desc")
    .take(500);
  const dayKeys = Array.from(
    new Set(
      history
        .filter((event) => event.event === "reviewed" || event.event === "repeated")
        .map((event) => dayKeyFromTimestamp(event.createdAt))
    )
  );
  return buildPracticeRhythmFromDayKeys(dayKeys);
}

function buildPracticeRhythmFromDayKeys(dayKeys: string[]) {
  if (!dayKeys.length) return { current: 0, longest: 0 };
  const days = dayKeys
    .map(dayKeyToUtcTime)
    .filter((time) => Number.isFinite(time))
    .sort((a, b) => a - b);
  if (!days.length) return { current: 0, longest: 0 };

  let longest = 1;
  let currentRun = 1;
  for (let index = 1; index < days.length; index += 1) {
    const diffDays = Math.round((days[index] - days[index - 1]) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) currentRun += 1;
    else if (diffDays > 1) currentRun = 1;
    longest = Math.max(longest, currentRun);
  }

  const today = dayKeyToUtcTime(dayKeyFromTimestamp(Date.now()));
  const yesterday = today - 1000 * 60 * 60 * 24;
  const lastDay = days[days.length - 1];
  return { current: lastDay === today || lastDay === yesterday ? currentRun : 0, longest };
}

function reviewPresetDelay(preset: ReviewPreset) {
  const hour = 1000 * 60 * 60;
  const day = hour * 24;

  if (preset === "later-today") return hour * 4;
  return day * reviewPresetDays(preset);
}

function reviewPresetDays(preset: ReviewPreset) {
  if (preset === "daily" || preset === "tomorrow") return 1;
  if (preset === "two-days") return 2;
  if (preset === "three-days") return 3;
  if (preset === "four-days") return 4;
  if (preset === "five-days") return 5;
  if (preset === "six-days") return 6;
  if (preset === "next-week") return 7;
  if (preset === "fortnightly") return 14;
  if (preset === "three-weeks") return 21;
  if (preset === "three-months") return 90;
  if (preset === "six-months") return 180;
  if (preset === "annually") return 365;
  if (preset === "later-today") return 0;
  return 30;
}

type ReviewPreset =
  | "later-today"
  | "daily"
  | "tomorrow"
  | "two-days"
  | "three-days"
  | "four-days"
  | "five-days"
  | "six-days"
  | "next-week"
  | "fortnightly"
  | "three-weeks"
  | "next-month"
  | "three-months"
  | "six-months"
  | "annually";

function clampText(value: string | undefined, maxLength: number) {
  return (value || "").trim().slice(0, maxLength);
}

function clampOptionalText(value: string | undefined, maxLength: number) {
  const cleaned = clampText(value, maxLength);
  return cleaned || undefined;
}

function cleanCollections(collections: string[]) {
  return Array.from(
    new Set(
      collections
        .map((collection) => clampText(collection, 40).replace(/\s+/g, " "))
        .filter(Boolean)
    )
  ).slice(0, 8);
}
