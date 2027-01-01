import { JournalContext, PilotServicesContext } from "./journalContext";
import { personalCard } from "./personalEntry";
import { includesJournalSource, type JournalFilter, type JournalSource } from "./journalHistory";
import { useCallback, useEffect, useMemo, useContext } from "react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { usePaginatedQuery, useMutation as useConvexMutation, useQuery as useConvexQuery } from "convex/react";
import { getFunctionName, type FunctionReference, type FunctionArgs } from "convex/server";
import { getCachedDeviceKey } from "./deviceKey";
import { skipWhileLocked, lockedReaderState } from "./journalAccess";
import { guestFunctions } from "./guestFunctions";

function credentialArgs<F extends FunctionReference<"query" | "mutation">, A extends object>(reference: F, args: A) {
  if (!guestFunctions.has(getFunctionName(reference))) return args;
  const clientKey = getCachedDeviceKey();
  if (!clientKey) throw new Error("Device profile is still connecting");
  return { ...args, clientKey };
}

/** Centralize credential transport so no individual guest endpoint omits it. */
export const useQuery: typeof useConvexQuery = (reference, ...args) => {
  const name = getFunctionName(reference);
  const services = useContext(PilotServicesContext);
  const locked = !!services?.unlockScreen;
  const supplied = locked && skipWhileLocked(name) ? "skip" : args[0];
  const forwarded = [supplied === "skip" ? "skip" : credentialArgs(reference, supplied || {})] as typeof args;
  const key = useContext(JournalContext);
  const decryptRead = services?.decryptRead;
  const value = useConvexQuery(reference, ...forwarded);
  return useMemo(() => {
    if (locked && skipWhileLocked(name)) return undefined;
    if (locked && name === "accountability:bibleReaderState" && value) return lockedReaderState(value);
    return decryptRead ? decryptRead(key, name, value) : value;
  }, [key, name, value, decryptRead, locked]);
};

export function useMutation<F extends FunctionReference<"mutation">>(reference: F, consent?: (id: string, automatic: boolean) => Promise<void>) {
  const mutate = useConvexMutation(reference);
  const functionName = getFunctionName(reference);
  const key = useContext(JournalContext);
  const services = useContext(PilotServicesContext);
  const encryptWrite = services?.encryptWrite;
  const locked = !!services?.unlockScreen;
  return useCallback(async (args: FunctionArgs<F>) => {
    if (locked && (functionName === "journal:savePersonalEntry" || functionName === "journal:deletePersonalEntry")) throw Error("Unlock your journal first.");
    if (locked && functionName === "study:setJournalArchived") throw Error("Unlock your journal to change the archive.");
    if (locked && functionName === "accountability:saveBibleReaderState") {
      if ("bookmarks" in args.state) throw Error("Unlock your journal to change bookmarks.");
      return mutate(credentialArgs(reference, { ...args, journalVersion: 1 }));
    }
    if (locked && functionName === "memory:saveVerse") {
      if (args.note) throw Error("Unlock your journal before saving writing.");
      return mutate(credentialArgs(reference, { ...args, note: undefined, journalVersion: 1, preserveNote: true }));
    }
    if (locked && (functionName === "memory:remove" || functionName === "memory:deleteCollection")) {
      return mutate(credentialArgs(reference, { ...args, preserveNote: true }));
    }
    if (locked && consent) throw Error("Unlock your journal before saving writing.");
    if (consent) {
      const requiresChoice = functionName === "memory:saveVerse" ? !!args.note
        : functionName === "study:completeStudyReview" ? !!args.reviewNote
        : functionName === "accountability:saveBibleReaderState" ? args.state.bookmarks?.some((b: { note?: string }) => b.note)
        : true;
      if (requiresChoice) await consent(args.profileId, functionName === "study:saveDraft");
    }
    try {
      const protectedArgs = encryptWrite ? encryptWrite(key, functionName, args) as FunctionArgs<F> : args;
      return mutate(credentialArgs(reference, protectedArgs));
    } catch (error) { return Promise.reject(error); }
  }, [mutate, functionName, key, consent, encryptWrite, locked]);
}

// Paginated Journal reads use the same device credential, lock and decryption
// rules as the original recent lists. Never retain plaintext in component state.
function useJournalPage<S extends JournalSource>(profileId: Id<"profiles"> | null, archived: boolean, source: S, scan: boolean, reviewsOnly = false) {
  const services = useContext(PilotServicesContext);
  const key = useContext(JournalContext);
  const enabled = !!profileId && !services?.unlockScreen;
  const size = source === "checkins" || source === "communityPosts" ? 50 : 12;
  const page = usePaginatedQuery(api.study.journalPage, enabled
    ? credentialArgs(api.study.journalPage, { profileId, archived, source })
    : "skip", { initialNumItems: size });
  // Page on demand, independently of other sources. Convex invalidates the
  // subscription when the profile, lock or archive scope changes.
  useEffect(() => {
    if (enabled && scan && page.status === "CanLoadMore") page.loadMore(size);
  }, [enabled, scan, page.status, page.loadMore, size]);
  const decode = services?.decryptRead;
  // A page append reuses earlier document objects. Decode only new or changed
  // rows, and drop the cache on lock, scope change, or key rotation.
  type Row = Extract<(typeof page.results)[number], { _id: Id<S> }>;
  const decoded = useMemo(() => new WeakMap<object, Row>(), [profileId, key, enabled, decode, archived, source]);
  const rows = useMemo(() => {
    if (!enabled) return [];
    const name = source === "personalEntries" ? "journal:personalEntries" : source === "sessions" ? "study:recentSessions" : source === "drafts" ? "study:recentDrafts" : "accountability:recentCheckins";
    // journalPage returns a union, narrowed by the source requested above.
    const records = (reviewsOnly ? page.results.filter(row => "reviewStatus" in row && row.reviewStatus === "scheduled") : page.results) as Row[];
    if (!decode || !key) return records;
    return records.map(row => {
      if (!decoded.has(row)) decoded.set(row, decode(key, name, [row])[0]);
      return decoded.get(row)!;
    });
  }, [enabled, source, key, decode, decoded, reviewsOnly, page.results]);
  return { rows, source, status: page.status };
}

export function useJournalPages(
  profileId: Id<"profiles"> | null, archived: boolean, filter: JournalFilter = "all",
  scan = false, reviewOverflow = false
) {
  const include = (source: JournalSource) => includesJournalSource(filter, source);
  const sessions = useJournalPage(profileId, archived, "sessions", scan && include("sessions"));
  const drafts = useJournalPage(profileId, archived, "drafts", scan && include("drafts"));
  const checkins = useJournalPage(profileId, archived, "checkins", scan && include("checkins"));
  const posts = useJournalPage(profileId, archived, "communityPosts", scan && include("communityPosts"));
  const personal = useJournalPage(profileId, archived, "personalEntries", scan && include("personalEntries"));
  const personalEntries = useMemo(() => personal.rows.map(personalCard), [personal.rows]);
  const olderReviews = useJournalPage(reviewOverflow ? profileId : null, true, "sessions", reviewOverflow, true);
  const relevant = [sessions, drafts, checkins, posts, personal].filter(p => include(p.source));
  if (reviewOverflow) relevant.push(olderReviews);
  const more = relevant.filter(p => p.status === "CanLoadMore");
  return {
    personalEntries,
    sessions: sessions.rows,
    drafts: drafts.rows,
    archivedReviews: olderReviews.rows,
    checkins: [...checkins.rows, ...posts.rows].sort((a, b) => b.createdAt - a.createdAt),
    loading: !!profileId && relevant.some(p => p.status === "LoadingFirstPage" || p.status === "LoadingMore"
      || (scan && p.status === "CanLoadMore")),
    pinsComplete: [sessions, checkins, posts, personal].every(p => p.status === "Exhausted"),
    highlightsComplete: [sessions, drafts].every(p => p.status === "Exhausted"),
    hasMore: more.length > 0
  };
}
