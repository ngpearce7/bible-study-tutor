import { expect, test } from "vitest";
import { getContextHelp, type ContextHelpContext } from "./help";
import { getHelpGuide, helpGuides, type HelpGuideId } from "./helpGuides";
import { methods } from "./methods";

test("study help follows every method's actual step rather than its number", () => {
  for (const method of methods) for (const step of method.steps) {
    const help = getContextHelp("study", { studyPhase: "study", studyMethodName: method.short, studyStepDetails: step });
    expect(help.title).toContain(step.title);
    expect(help.summary).toBe(step.action);
    expect(help.tips).toContain(step.prompt);
    expect(help.tips).toEqual(expect.arrayContaining(step.checklist));
    expect(help.tips.some(tip => tip.includes(step.output))).toBe(true);
  }
});
test("memory help distinguishes reading, partial recall, full recall, and completion", () => {
  const help = (level: number, done = false) => getContextHelp("memory", { memoryPracticing: true, memoryPracticeLevel: level, memoryPracticeAllCorrect: done });
  expect(help(1).summary).toContain("Read");
  expect(help(2).summary).toContain("alternating");
  expect(help(3).summary).toContain("every word");
  expect(help(2, true).title).toBe("Continue to step 3");
  expect(help(3, true).title).toBe("Finish this verse");
});
test("plan help follows the clicked section, not just whether a plan exists", () => {
  expect(getContextHelp("plans", { planView: "browse", planTitle: "John" }).title).toBe("Choose a reading plan");
  expect(getContextHelp("plans", { planView: "current", planTitle: "John" }).summary).toContain("John");
  expect(getContextHelp("plans", { planView: "current" }).summary).toContain("do not have a current plan");
});
test("review and saved study help override the active step", () => {
  expect(getContextHelp("study", { studyPhase: "review", studyStepDetails: methods[0].steps[0] }).title).toBe("Study review help");
  expect(getContextHelp("study", { studyPhase: "saved" }).title).toBe("Your saved study");
});

const links: [string, ContextHelpContext, HelpGuideId][] = [
  ["bible", {}, "read-chapter"],
  ["bible", { bibleSearchOpen: true }, "scripture-search"],
  ["bible", { bibleSearchOpen: true, selectedBibleVerseCount: 2 }, "verse-actions"],
  ["study", { studyPhase: "study", studyStepDetails: methods[0].steps[0] }, "guided-study"],
  ["study", { studyPhase: "review" }, "guided-study"],
  ["study", { studyPhase: "saved" }, "saved-studies"],
  ["plans", { planView: "browse", planTitle: "John" }, "start-plan"],
  ["plans", { planView: "current", planTitle: "John" }, "plan-progress"],
  ["plans", { planView: "current" }, "start-plan"],
  ["methods", {}, "methods"],
  ["methods", { methodsView: "finder" }, "methods"],
  ["methods", { methodsView: "suggestions" }, "methods"],
  ["methods", { methodsView: "compare" }, "compare-methods"],
  ["methods", { methodsView: "example" }, "method-example"],
  ["memory", { memoryView: "browse", memoryCollectionsHome: false }, "collections"],
  ["memory", { memoryView: "history" }, "memory-history"],
  ["memory", { memoryView: "archive" }, "memory-archive"],
  ["memory", { memoryView: "browse", memoryCollectionsHome: false, memoryFiltering: true }, "memory-filters"],
  ["memory", { memoryPracticing: true, memoryPracticeAllCorrect: true, memoryPracticeLevel: 3, memorySaveFailed: true }, "memory-continue"],
  ["memory", { memoryView: "history", memoryPracticing: true }, "practice"],
  ["memory", { memoryMeditating: true, memoryPracticing: true }, "meditation"],
  ["journal", { journalFilter: "pinned" }, "pin-entry"],
  ["journal", { journalView: "calendar" }, "saved-studies"],
  ["journal", { journalView: "scripture" }, "saved-studies"],
  ["accountability", { communityView: "history" }, "community-overview"],
  ["resources", {}, "resources"],
  ["account", { signedIn: false }, "guest-account"],
  ["account", { signedIn: true }, "saved-data"],
  ["account", { signedIn: true, accountPrivacyOpen: true }, "encryption"],
  ["account", { signedIn: true, accountPrivacyOpen: true, journalLocked: true }, "unlock-journal"]
];

test.each(links)("Full help from %s with %j opens %s", (tab, context, expected) => {
  expect(getHelpGuide(getContextHelp(tab, context).guideId)?.id).toBe(expected);
});

test("article links are unique and unmapped screens fall back to the full guide", () => {
  expect(new Set(helpGuides.map(guide => guide.id)).size).toBe(helpGuides.length);
  expect(getHelpGuide(getContextHelp("admin").guideId)).toBeUndefined();
  expect(getHelpGuide(getContextHelp("unknown").guideId)).toBeUndefined();
});

test("Community help links to each feature from every view", () => {
  for (const communityView of ["connections", "history", "encourage"]) {
    const help = getContextHelp("accountability", { communityView, signedIn: true });
    expect(help.related?.map(link => getHelpGuide(link.id)?.id)).toEqual([
      "community-privacy", "community-friends", "community-invites",
      "community-circles", "community-replies", "community-prayers", "community-notifications", "community-scripture", "share-insight"
    ]);
  }
});

test("practice guidance matches the controls on the current device", () => {
  const context = { memoryPracticing: true, memoryPracticeLevel: 2, memoryReviewSet: true };
  const mobile = getContextHelp("memory", { ...context, phoneLayout: true });
  const desktop = getContextHelp("memory", context);
  expect(mobile.tips.join(" ")).toContain("Check answers");
  expect(mobile.tips.join(" ")).toContain("End review");
  expect(desktop.tips.join(" ")).not.toContain("Check answers");
  expect(desktop.tips.join(" ")).toContain("Stop");
});

test("Memory shortcuts resolve to distinct articles for the current screen", () => {
  for (const [tab, context] of links) {
    if (tab !== "memory") continue;
    const help = getContextHelp(tab, context);
    for (const link of help.related ?? []) {
      expect(link.id).not.toBe(help.guideId);
      expect(getHelpGuide(link.id)?.target).toBe("memory");
    }
  }
});

test("Bible help follows the reader state and links to illustrated guides", () => {
  const reader = getContextHelp("bible");
  const search = getContextHelp("bible", { bibleSearchOpen: true });
  const selection = getContextHelp("bible", { bibleSearchOpen: true, selectedBibleVerseCount: 2 });
  expect(search.related?.[0].id).toBe("bible-search-empty");
  expect(selection.related?.map(link => link.id)).toContain("original-language");
  const ids = [reader, search, selection].flatMap(help => [
    help.guideId, ...(help.related ?? []).map(link => link.id)
  ]);
  for (const guide of helpGuides.filter(item => item.topic === "Bible")) {
    expect(ids).toContain(guide.id);
    expect(guide.preview).toBeTruthy();
  }
});
