import { expect, test } from "vitest";
import { accountBrowseChoices, browseChoices, browsePreference, browseTabs, browseVerses, lockedBrowseTab } from "./journalAccess";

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

test("practice includes archived and scheduled verses but excludes private writing and other profiles", () => {
  const row = { reference: "John 1", verseText: "Example", profileId: "a", privateVersion: 1,
    note: "hidden", unknown: "hidden", collections: ["Hope"], nextReviewAt: 45 };
  const rows = [row, { ...row, archivedAt: 1 }, { ...row, privateVersion: undefined }, { ...row, profileId: "b" }];
  const result = browseVerses(rows as unknown as Parameters<typeof browseVerses>[0], "a");
  expect(result).toMatchObject([{ reference: "John 1", collections: ["Hope"], nextReviewAt: 45, hasPrivateNote: true }, { archivedAt: 1 }]);
  expect(JSON.stringify(result)).not.toContain("hidden");
});

test("local preferences remain local until an account selection is published", () => {
  expect(accountBrowseChoices()).toBeUndefined();
  expect(accountBrowseChoices({ memoryDueSort: "oldest" })).toBeUndefined();
  expect(accountBrowseChoices({ [browsePreference]: [] })).toEqual({ bible: false, memory: false, accountability: false });
  expect(accountBrowseChoices({ [browsePreference]: [...browseTabs] })).toEqual({ bible: true, memory: true, accountability: true });
});

test("changes on separate devices merge by tab, ignoring unrelated preferences", () => {
  const prefs = { [browsePreference]: ["bible", "memory"], [browsePreference + ".bible"]: false,
    [browsePreference + ".accountability"]: true, [browsePreference + ".journal"]: true };
  const result = accountBrowseChoices(prefs);
  expect(result).toEqual({ bible: false, memory: true, accountability: true });
  expect(lockedBrowseTab("journal", result)).toBeUndefined();
  expect(lockedBrowseTab("study", result)).toBeUndefined();
});

test("invalid account settings cannot broaden access while locked", () => {
  const none = { bible: false, memory: false, accountability: false };
  for (const value of [null, false, 1, "memory", ["memory", "journal"]]) {
    expect(accountBrowseChoices({ [browsePreference]: value })).toEqual(none);
  }
  expect(accountBrowseChoices({ [browsePreference]: ["memory"], [browsePreference + ".memory"]: "true" })).toEqual(none);
});
