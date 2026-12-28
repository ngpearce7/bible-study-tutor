type Destination = { circleId?: string; circleName?: string; friendName?: string };
type Activity = { itemType?: string; sharedTo?: Destination[] };

export function isSharedActivity(item: Activity) {
  return item.itemType === "communityPost" || !!item.sharedTo?.length;
}

export function activityAudience(item: Activity) {
  const names = (item.sharedTo ?? []).map(target => target.circleName || target.friendName).filter(Boolean);
  if (names.length) return "Shared to " + names.join(", ");
  return isSharedActivity(item) ? "Shared post" : "Private encouragement";
}

export function communityHistory<T extends Activity>(items: T[], filter: string, circleId: string) {
  const circles = new Map<string, string>();
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const targets = item.sharedTo ?? [];
    for (const target of targets) {
      if (target.circleId) circles.set(target.circleId, target.circleName || "Circle");
    }
    if (filter === "private" && isSharedActivity(item)) continue;
    if (filter === "friends" && !targets.some(target => !target.circleId && target.friendName)) continue;
    if (filter === "circles" && !targets.some(target => target.circleId && (circleId === "all" || target.circleId === circleId))) continue;
    const title = isSharedActivity(item) ? activityAudience(item) : "Private encouragements";
    const group = groups.get(title);
    if (group) group.push(item);
    else groups.set(title, [item]);
  }
  return {
    groups: Array.from(groups, ([title, items]) => ({ title, items })),
    circles: Array.from(circles, ([circleId, circleName]) => ({ circleId, circleName }))
  };
}
