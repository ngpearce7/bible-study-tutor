import {
  communityReferences,
  type CommunityReference,
} from "./communityScripture";

type Writing = {
  title?: string;
  passage?: string;
  passageReference?: string;
  note?: string;
  shareNote?: string;
  reviewNote?: string;
  answers?: { answer: string; stepTitle?: string }[];
  coachingMoments?: { nextRevision: string }[];
  passageMarkups?: { reference?: string; note?: string }[];
};

// Display rich study answers as text only, without linking hidden HTML attributes.
export function answerText(text: string) {
  return text
    .replace(/<br\s*\/?>|<\/(?:p|li|div|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

// Scan each field separately. Never assemble a citation across field boundaries.
export function journalReferences(row: Writing) {
  const refs = new Map<string, CommunityReference>();
  const fields = [
    row.passageReference,
    row.passage,
    row.title,
    row.note,
    row.shareNote,
    row.reviewNote,
    ...(row.answers ?? []).map((a) => answerText(a.answer)),
    ...(row.coachingMoments ?? []).map((a) => a.nextRevision),
    ...(row.passageMarkups ?? []).flatMap((m) => [m.reference, m.note]),
  ];
  for (const field of fields) {
    if (!field) continue;
    for (const { passage } of communityReferences(field))
      refs.set(passage.reference, passage);
  }
  return [...refs.values()];
}

export function overlaps(a: CommunityReference, b: CommunityReference) {
  return (
    a.book === b.book &&
    a.chapter === b.chapter &&
    (a.start ?? 1) <= (b.end ?? b.start ?? Infinity) &&
    (b.start ?? 1) <= (a.end ?? a.start ?? Infinity)
  );
}

export type HistoryRow = Writing & {
  _id: string;
  createdAt?: number;
  completedAt?: number;
  updatedAt?: number;
  methodId?: string;
  methodName?: string;
  mood?: string;
  reviewStatus?: string;
  itemType?: string;
};
export function connectedHistory(
  ref: CommunityReference,
  pages: {
    sessions: HistoryRow[];
    drafts: HistoryRow[];
    personalEntries: HistoryRow[];
    checkins: HistoryRow[];
  },
  cache = new WeakMap<HistoryRow, CommunityReference[]>(),
) {
  const items = [
    ...pages.sessions.map((row) => ({
      row,
      kind:
        row.methodId === "memory-meditation" ||
        row.methodName === "Memory Meditation"
          ? "Memory meditation"
          : "Study",
    })),
    ...pages.drafts.map((row) => ({ row, kind: "Draft" })),
    ...pages.personalEntries.map((row) => ({ row, kind: "Personal" })),
    ...pages.checkins.map((row) => ({
      row,
      kind:
        row.mood === "Highlight reflection"
          ? "Reflection"
          : row.itemType === "communityPost"
            ? "Community post"
            : "Encouragement",
    })),
  ];
  return items
    .flatMap(({ row, kind }) => {
      const refs = cache.get(row) ?? journalReferences(row);
      cache.set(row, refs);
      const match = refs.find((r) => overlaps(ref, r));
      if (!match) return [];
      const marks =
        row.passageMarkups?.filter((m) =>
          communityReferences(m.reference ?? "").some((r) =>
            overlaps(ref, r.passage),
          ),
        ) ?? [];
      return [
        {
          row,
          kind,
          marks,
          date: row.completedAt || row.updatedAt || row.createdAt || 0,
          title:
            row.title || row.passageReference || row.passage || match.reference,
        },
      ];
    })
    .sort((a, b) => b.date - a.date);
}

type StudyMemory = {
  _id: string;
  profileId: string;
  reference: string;
  updatedAt: number;
  archivedAt?: number;
  verseText: string;
  translationName: string;
  note?: string;
};

export function relatedStudyHistory(
  passage: CommunityReference,
  pages: Parameters<typeof connectedHistory>[1],
  profileId: string,
  currentDraftId: string | undefined,
  memory: StudyMemory[],
  cache?: WeakMap<HistoryRow, CommunityReference[]>,
) {
  const mine = (row: HistoryRow & {profileId?:string; journalArchived?:boolean}) =>
    row.profileId === profileId && !row.journalArchived;
  const items = connectedHistory(passage,{
    sessions: pages.sessions.filter(mine),
    drafts: pages.drafts.filter(row=>mine(row)&&row._id!==currentDraftId),
    personalEntries: pages.personalEntries.filter(mine),
    checkins: pages.checkins.filter(row=>mine(row)&&row.mood==="Highlight reflection")
  },cache);
  for(const verse of memory){
    if(verse.profileId!==profileId || verse.archivedAt || !communityReferences(verse.reference).some(r=>overlaps(passage,r.passage))) continue;
    items.push({
      kind:"Memory",date:verse.updatedAt,title:verse.reference+" · "+verse.translationName,marks:[],
      row:{_id:verse._id,note:[verse.verseText,verse.note].filter(Boolean).join("\n\n")}
    });
  }
  return items.sort((a,b)=>b.date-a.date);
}
