(() => {
  "use strict";
  const main = "https://biblestudytutor.org";
  const old = "https://bible-study-tutor.pages.dev";
  const device = "bible-study-tutor-client-key";
  const status = document.getElementById("status");
  const action = document.getElementById("action");
  const original = document.getElementById("original");
  const names = [
    "pinned-journal-entries", "completed-plan-days", "checkin-partners", "active-checkin-partner",
    "bible-reader-position", "bible-reader-history", "bible-read-chapters", "bible-reading-plan-progress",
    "bible-bookmarks", "study-focus-mode", "coaching-enabled", "collapsed-study-panels",
    "custom-writing-prompts", "memory-review-sorts"
  ];
  const fail = "Could not check this browser. Allow site storage and try again. Your original data is still on the previous site.";
  function allowed(key, id) {
    const prefix = "bible-study-tutor-";
    return names.some(name => key === prefix + name + "-profile-" + id) ||
      key.startsWith(prefix + "study-recovery-" + id + "-") ||
      key === prefix + "study-recovery-reader-" + id;
  }
  // Resolve ownership on both ends. Never use a supplied profile ID to select
  // stored writing. No sign-in tokens, encryption keys or account data travel.
  async function guest(key) {
    const response = await fetch("https://fabulous-ladybug-435.convex.cloud/api/mutation", {
      method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "study:restoreGuest", args: { clientKey: key }, format: "json" })
    });
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (result.status !== "success" || !(result.value === null || /^[a-z0-9]+$/.test(result.value))) throw new Error();
    return result.value;
  }
  function button(label, run) {
    action.textContent = label;
    action.hidden = false;
    action.onclick = async () => {
      action.disabled = true;
      try { await run(); } catch { status.textContent = fail; }
      finally { action.disabled = false; }
    };
  }

  function sender() {
    const parent = window.opener;
    const key = localStorage.getItem(device);
    if (!key) {
      status.textContent = "No previous guest key was found in this browser. Try the original device and browser.";
      return;
    }
    original.hidden = false;
    status.textContent = "To copy your guest progress, start recovery from Account on biblestudytutor.org.";
    if (!parent) return;
    window.addEventListener("message", event => {
      if (event.origin !== main || event.source !== parent) return;
      if (event.data === "guest-conflict") {
        action.hidden = true;
        status.textContent = "This browser already has a different profile on biblestudytutor.org. You can keep using the previous guest separately.";
      } else if (event.data === "guest-done") {
        window.close();
      } else if (event.data === "guest-request") {
        status.textContent = "Copy access to your previous guest, including private notes, drafts and reading progress, to biblestudytutor.org in this browser? Only continue on your own device. The original stays in place.";
        button("Copy my guest progress", async () => {
          const id = await guest(key);
          if (!id || key !== localStorage.getItem(device)) {
            status.textContent = "No matching guest was found. If you registered an account, sign in on biblestudytutor.org.";
            return;
          }
          const entries = Object.keys(localStorage).filter(k => allowed(k, id)).map(k => [k, localStorage.getItem(k)]);
          parent.postMessage({ type: "guest-copy", key, entries }, main);
          status.textContent = "Check the original recovery tab for confirmation.";
        });
      }
    });
    parent.postMessage("guest-ready", main);
  }

  function receiver() {
    let popup;
    let receiving = false;
    button("Check previous guest", () => {
      popup = window.open(old + "/guest-recovery", "_blank", "popup,width=560,height=660");
      status.textContent = popup ? "Continue in the previous site’s window. No data will be copied until you confirm." :
        "Allow pop-ups for biblestudytutor.org and try again.";
    });
    window.addEventListener("message", async event => {
      if (!popup || event.source !== popup || event.origin !== old || receiving) return;
      if (event.data === "guest-ready") {
        popup.postMessage("guest-request", old);
        return;
      }
      if (event.data?.type !== "guest-copy") return;
      receiving = true;
      action.disabled = true;
      const added = [];
      try {
        const { key, entries } = event.data;
        if (typeof key !== "string" || !key || !Array.isArray(entries)) throw new Error();
        const id = await guest(key);
        if (!id || entries.some(([k,v]) => typeof k !== "string" || !allowed(k, id) || typeof v !== "string")) throw new Error();
        const existing = localStorage.getItem(device);
        if (existing && existing !== key) {
          popup.postMessage("guest-conflict", old);
          status.textContent = "A different profile already exists here. Nothing was replaced. Use the other window to open your previous guest separately.";
          return;
        }
        for (const [k, value] of entries) {
          if (localStorage.getItem(k) !== null) continue;
          localStorage.setItem(k, value);
          added.push(k);
        }
        if (!existing) localStorage.setItem(device, key);
        action.hidden = true;
        status.textContent = "Your guest is connected. Existing entries here were kept. Return to Bible Study Tutor to continue.";
        popup.postMessage("guest-done", old);
        popup = null;
      } catch {
        status.textContent = fail;
        for (const k of added) localStorage.removeItem(k);
      } finally {
        receiving = false;
        action.disabled = false;
      }
    });
  }

  try {
    if (window.top !== window.self) return;
    if (location.origin === old) sender();
    else if (location.origin === main) receiver();
    else status.textContent = "Guest recovery is available only on biblestudytutor.org.";
  } catch { status.textContent = fail; }
})();
