import { JournalContext, PilotServicesContext } from "./journalContext";
import { useCallback, useMemo, useContext } from "react";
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
function useJournalPage(profileId: Id<"profiles"> | null, archived: boolean, source: "sessions" | "drafts" | "checkins" | "communityPosts") {
  const services = useContext(PilotServicesContext);
  const key = useContext(JournalContext);
  const enabled = !!profileId && !services?.unlockScreen;
  const size = source === "sessions" || source === "drafts" ? 12 : 50;
  const page = usePaginatedQuery(api.study.journalPage, enabled
    ? credentialArgs(api.study.journalPage, { profileId, archived, source })
    : "skip", { initialNumItems: size });
  const decode = services?.decryptRead;
  const rows = useMemo(() => {
    if (!enabled) return [];
    const name = source === "sessions" ? "study:recentSessions" : source === "drafts" ? "study:recentDrafts" : "accountability:recentCheckins";
    return decode ? decode(key, name, page.results) : page.results;
  }, [enabled, source, key, decode, page.results]);
  return { rows, status: page.status, next: () => page.loadMore(size) };
}

export function useJournalPages(profileId: Id<"profiles"> | null, archived: boolean) {
  const sessions = useJournalPage(profileId, archived, "sessions");
  const drafts = useJournalPage(profileId, archived, "drafts");
  const checkins = useJournalPage(profileId, archived, "checkins");
  const posts = useJournalPage(profileId, archived, "communityPosts");
  const pages = [sessions, drafts, checkins, posts];
  return {
    sessions: sessions.rows,
    drafts: drafts.rows,
    checkins: [...checkins.rows, ...posts.rows].sort((a, b) => b.createdAt - a.createdAt),
    loading: pages.some(p => p.status === "LoadingFirstPage" || p.status === "LoadingMore"),
    loadMore: pages.some(p => p.status === "CanLoadMore")
      ? () => pages.forEach(p => { if (p.status === "CanLoadMore") p.next(); })
      : undefined
  };
}
