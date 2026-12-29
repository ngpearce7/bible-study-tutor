import { parseInvitation } from "./communityInvitation";

function consumeFragment() {
  if (typeof window === "undefined" || !window.location?.hash?.startsWith("#invite=")) return;
  const invitation = parseInvitation(window.location.hash);
  try {
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  } catch {
    // A restricted webview may disable the history API. Never submit from the URL.
  }
  return invitation ?? "invalid" as const;
}

// Only the first mounted screen receives the initial link. Never persist it on the device.
let initial = consumeFragment();
export function takeInvitation() {
  const result = initial ?? consumeFragment();
  initial = undefined;
  return result;
}
