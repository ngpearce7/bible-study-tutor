import { expect, test } from "vitest";
import { findHelpGuides, helpGuides, helpTopics } from "./helpGuides";

test("each guide has a unique accordion title and a browsable category", () => {
  expect(new Set(helpGuides.map(item => item.title)).size).toBe(helpGuides.length);
  for (const topic of helpTopics) {
    const guides = findHelpGuides(topic, "");
    expect(guides.length).toBeGreaterThan(0);
    expect(guides.every(item => item.topic === topic || (topic === "Troubleshooting" && item.fix))).toBe(true);
  }
  expect(findHelpGuides("Troubleshooting", "").some(item => item.title.includes("saved verse"))).toBe(true);
  expect(findHelpGuides("All", "")).toEqual(helpGuides);
});

test.each([
  ["How do I insert a Bible verse?", "insert Scripture"],
  ["where did my notes go", "saved studies"],
  ["color", "colour"],
  ["memorize", "memorise"],
  ["locked journal", "unlock"],
  ["Catch me up", "catch up"],
  ["  PRINT   cards ", "print memory cards"]
])("searches all topics from any category for %s", (query, title) => {
  expect(findHelpGuides("Seasons", query)[0]?.title).toContain(title);
});

test("clearing search restores the filter and unknown queries return no answers", () => {
  expect(findHelpGuides("Popular", "xyzzy")).toEqual([]);
  expect(findHelpGuides("Popular", "  ")).toEqual(helpGuides.filter(item => item.popular));
});
