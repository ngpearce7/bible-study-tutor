import { expect, test, vi } from "vitest";
import { invitationLink, invitationMessage, parseInvitation } from "./communityInvitation";

const friend = "FR123456789A";
const circle = "0123456789ABCDEF0123456789ABCDEF";

test.each([["friend", friend], ["circle", circle]] as const)("keeps the %s invitation in a fragment", (kind, code) => {
  const url = new URL(invitationLink(kind, code)!);
  expect(url.origin + url.pathname + url.search).toBe("https://biblestudytutor.org/");
  expect(parseInvitation(url.hash)).toEqual({ kind, code });
  expect(invitationMessage(kind, code)).toContain(url.href);
  expect(invitationMessage(kind, code)).toContain("Community → Connections");
});

test("malformed, mixed and cross-purpose codes cannot open an invitation", () => {
  for (const hash of ["", "#invite=", "#invite=friend." + circle, "#invite=circle." + friend,
    "#invite=friend." + friend + "&tab=study", "#invite=friend." + friend + "%20", "#invite=friend." + friend + ".extra",
    "#invite=circle." + "A".repeat(33), "#invite=friend.https://example.org", "#invite=circle.pending"]) {
    expect(parseInvitation(hash)).toBeNull();
  }
  expect(invitationLink("circle", "pending")).toBeNull();
});

test("consumes a link once, strips the fragment before routing and preserves other URL state", async () => {
  const location = { pathname: "/", search: "?tab=home", hash: "#invite=friend." + friend };
  const replaceState = vi.fn(() => { location.hash = ""; });
  vi.stubGlobal("window", { location, history: { replaceState, state: { id: 1 } } });
  try {
    const { takeInvitation } = await import("./initialInvitation");
    expect(replaceState).toHaveBeenCalledWith({ id: 1 }, "", "/?tab=home");
    expect(takeInvitation()).toEqual({ kind: "friend", code: friend });
    expect(takeInvitation()).toBeUndefined();
    location.hash = "#invite=bad";
    expect(takeInvitation()).toBe("invalid");
    location.hash = "#ordinary-section";
    expect(takeInvitation()).toBeUndefined();
    expect(location.hash).toBe("#ordinary-section");
  } finally {
    vi.unstubAllGlobals();
  }
});
