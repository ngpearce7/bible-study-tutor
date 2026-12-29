export type InviteKind = "friend" | "circle";
export type CommunityInvitation = { kind: InviteKind; code: string };
const root = "https://biblestudytutor.org/";

// Keep bearer codes out of request URLs, referrers and query-string analytics.
export function parseInvitation(hash: string): CommunityInvitation | null {
  const match = /^#invite=(friend|circle)\.([a-zA-Z0-9]{1,40})$/.exec(hash);
  if (!match) return null;
  const code = match[2].toUpperCase();
  if (match[1] === "friend") return /^FR[A-Z0-9]{10}$/.test(code) ? { kind: "friend", code } : null;
  return /^[A-F0-9]{32}$/.test(code) ? { kind: "circle", code } : null;
}

export function invitationLink(kind: InviteKind, code: string) {
  const fragment = "#invite=" + kind + "." + code;
  return parseInvitation(fragment) ? root + fragment : null;
}

export function invitationMessage(kind: InviteKind, code: string) {
  const link = invitationLink(kind, code);
  const circle = kind === "circle";
  const intro = circle ? "Join my private circle on Bible Study Tutor." : "I’d love to connect on Bible Study Tutor.";
  const action = circle ? "Join a circle" : "Add a friend";
  return intro + "\n" + (link ?? root) + "\nSign in and review the invitation. You can also open Community → Connections → " + action + " and enter this code: " + code;
}
