import { expect, test } from "vitest";
import { browseChoices, browseVerses, lockedBrowseTab } from "./journalAccess";

test("only Scripture is available by default and invalid settings fail closed", () => {
  expect(browseChoices(null)).toEqual({ bible: true, memory: false, accountability: false });
  for (const value of ["", "null", '{"memory":"true","accountability":1}']) {
    expect(browseChoices(value)).toEqual({ bible: false, memory: false, accountability: false });
  }
  expect(lockedBrowseTab("bible", undefined)).toBeUndefined();
});

test("a saved preference cannot open Journal or Study while locked", () => {
  const choices = browseChoices('{"bible":false,"memory":true,"accountability":true,"study":true,"journal":true}');
  for (const tab of ["study", "journal", "bible", "admin"]) expect(lockedBrowseTab(tab, choices)).toBeUndefined();
  for (const tab of ["memory", "accountability"]) expect(lockedBrowseTab(tab, choices)).toBe(tab);
});

test("read-only memory view excludes notes, archived, legacy and other profiles' rows", () => {
  const verse = { reference: "John 1", verseText: "Example" };
  const row = { ...verse, profileId: "a", privateVersion: 1, note: "hidden", collections: ["hidden"] };
  expect(browseVerses([row, { ...row, archivedAt: 1 }, { ...row, privateVersion: undefined },
    { ...row, profileId: "b" }], "a")).toEqual([verse]);
});
