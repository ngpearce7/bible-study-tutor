import { expect, test } from "vitest";
import { findHelpGuides, helpGuides, helpTopics } from "./helpGuides";

test("each guide has a unique accordion title and a browsable category", () => {
  expect(new Set(helpGuides.map(item => item.title)).size).toBe(helpGuides.length);
  for (const topic of helpTopics) {
    const guides = findHelpGuides(topic, "");
    expect(guides.length).toBeGreaterThan(0);
    expect(guides.every(item => item.topic === topic ||
      (topic === "Privacy" && item.privacy) ||
      (topic === "Troubleshooting" && item.fix))).toBe(true);
  }
  expect(findHelpGuides("Troubleshooting", "").some(item => item.title.includes("saved verse"))).toBe(true);
  expect(findHelpGuides("All", "")).toEqual(helpGuides);
});

test.each([
  ["accept friend request", "add a friend"],
  ["QR code not working", "invitation link"],
  ["who can see my posts", "Community posts"],
  ["How do I insert a Bible verse?", "insert Scripture"],
  ["where did my notes go", "saved studies"],
  ["color", "colour"],
  ["memorize", "memorise"],
  ["locked journal", "unlock"],
  ["Catch me up", "catch up"],
  ["privacy", "encryption protect"],
  ["how do I set up encryption", "set up journal encryption"],
  ["passkey", "set up or remove"],
  ["recovery key", "find my journal recovery key"],
  ["forgot password", "forgot my account password"],
  ["writing sync", "turn writing sync"],
  ["lock journal", "lock my journal or change"],
  ["encryption", "encryption protect"],
  ["turn off encryption", "turn off journal encryption"],
  ["turn on encryption", "set up journal encryption"],
  ["enable encryption", "set up journal encryption"],
  ["lost recovery key", "find my journal recovery key"],
  ["passkey not working", "passkey verification"],
  ["hide popup", "without inserting"],
  ["customize note starters", "Note starters"],
  ["change highlight color", "highlighter colour"],
  ["turn off sync", "turn writing sync"],
  ["  PRINT   cards ", "print memory cards"]
])("searches all topics from any category for %s", (query, title) => {
  expect(findHelpGuides("Seasons", query)[0]?.title).toContain(title);
});

test("clearing search restores the filter and unknown queries return no answers", () => {
  expect(findHelpGuides("Popular", "xyzzy")).toEqual([]);
  expect(findHelpGuides("Popular", "  ")).toEqual(helpGuides.filter(item => item.popular));
});

test("visual walkthroughs cover every topic and follow the written steps", async () => {
  const { walkthroughs } = await import("./helpWalkthroughs");
  const illustrated = helpGuides.filter(guide => guide.preview);
  expect(new Set(illustrated.map(guide => guide.topic))).toEqual(new Set(helpTopics));
  expect(illustrated.map(guide => guide.preview).sort()).toEqual(Object.keys(walkthroughs).sort());
  for (const guide of illustrated) {
    expect(walkthroughs[guide.preview!], guide.title).toHaveLength(guide.steps.length);
  }
});

test("walkthroughs explain the highlighted action without sending readers back to Help", async () => {
  const { walkthroughs } = await import("./helpWalkthroughs");
  for (const guide of helpGuides) {
    if (!guide.preview) continue;
    walkthroughs[guide.preview].forEach((frame, index) => {
      const step = guide.steps[index];
      expect(step, guide.title).not.toMatch(/\bHelp\b/);
      expect(frame.focus, guide.title).not.toBe("Help");
      expect(step.toLowerCase(), guide.title).toContain(frame.focus.toLowerCase());
    });
  }
});

test.each([
  ["blank page after passkey unlock", "blank-screen"],
  ["study not saving", "study-save-error"],
  ["bible search no results", "bible-search-empty"],
  ["memory stuck step 2", "memory-continue"],
  ["missing reading plan", "missing-plan"],
  ["print download missing", "print-trouble"],
  ["feedback won’t send", "feedback-trouble"]
])("troubleshooting covers %s and ranks it first", (query, id) => {
  expect(findHelpGuides("Troubleshooting", "").map(item => item.id)).toContain(id);
  expect(findHelpGuides("All", query)[0]?.id).toBe(id);
});

test.each([
  ["How do I turn these tips off?", "feature-tips"],
  ["memorised verse still due", "memory-progress"],
  ["memory progress percentage", "memory-progress"],
  ["sort memory verses", "memory-filters"],
  ["reset filters", "memory-filters"],
  ["delete collection", "memory-archive"],
  ["change review dates", "memory-review"],
  ["method finder", "methods"],
  ["compare methods", "compare-methods"],
  ["worked example", "method-example"],
  ["switch methods", "method-switch"],
  ["how to add a verse", "practice"],
  ["add seasonal verses", "seasonal-memory"],
  ["missing draft", "saved-studies"],
  ["missing draft on another device", "missing-writing"],
  ["i dont want tips", "feature-tips"],
  ["How do I get my notes back?", "saved-studies"],
  ["why can't I see my entries", "saved-studies"],
  ["I forgot my passkey", "repair-passkey"],
  ["Can't find my memory verses", "find-verse"],
  ["Why won't my study save?", "study-save-error"],
  ["I can't save my study", "study-save-error"],
  ["How do I change the colour of my highlights?", "highlight"],
  ["Bible verse popup not showing", "insert-scripture"],
  ["how do I share a study with my friends", "share-insight"],
  ["how do i save a verse to memory", "practice"],
  ["can't log in", "reset-password"]
])("matches everyday Help wording: %s", (query, id) => {
  expect(findHelpGuides("All", query)[0]?.id).toBe(id);
});
