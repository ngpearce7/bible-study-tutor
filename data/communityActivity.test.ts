import { expect, it } from "vitest";
import { activityAudience, communityHistory } from "./communityActivity";

const privateNote = { sharedTo: [] };
const friend = { sharedTo: [{ friendName: "Jo" }, { friendName: "Sam" }] };
const group = { sharedTo: [{ circleId: "1", circleName: "Study" }] };
const other = { sharedTo: [{ circleId: "2", circleName: "Prayer" }] };
const shared = { itemType: "communityPost" };
const items = [shared, privateNote, friend, group, other];

it("never labels a shared post with missing destinations as private", () => {
  expect(activityAudience(shared)).toBe("Shared post");
  expect(communityHistory(items, "private", "all").groups.flatMap(g => g.items)).toEqual([privateNote]);
});

it("keeps multi-recipient posts together and out of the circle list", () => {
  expect(communityHistory(items, "friends", "all").groups).toEqual([{ title: "Shared to Jo, Sam", items: [friend] }]);
  expect(communityHistory(items, "circles", "all").groups.flatMap(g => g.items)).toEqual([group, other]);
});

it("preserves the other circle choices when filtering and keeps posts in input order", () => {
  const history = communityHistory([...items, group], "circles", "1");
  expect(history.circles.map(c => c.circleId)).toEqual(["1", "2"]);
  expect(history.groups).toEqual([{ title: "Shared to Study", items: [group, group] }]);
});
