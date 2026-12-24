import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { JSDOM } from "jsdom";

// Keep this history in Git so clean builds don't inherit checkout timestamps.
// Only the public export is inspected, never a signed-in browser session.
const historyFile = new URL("./lastmod.json", import.meta.url);

export function pageRevision(html, previous, today = new Date().toISOString().slice(0, 10)) {
  const doc = JSDOM.fragment(html);
  const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(el => JSON.parse(el.textContent));
  // The export adds dateModified after hashing. Exclude only that derived value.
  for (const data of schema) {
    for (const node of data["@graph"] || []) {
      if (node["@id"]?.endsWith("#webpage")) delete node.dateModified;
    }
  }
  doc.querySelectorAll("script, style, noscript, svg").forEach(el => el.remove());
  const content = [
    doc.textContent.replace(/\s+/g, " ").trim(),
    doc.querySelector('meta[name="description"]')?.getAttribute("content"),
    [...doc.querySelectorAll("a[href]")].map(el => el.getAttribute("href")),
    schema
  ];
  const hash = createHash("sha256").update(JSON.stringify(content)).digest("hex");
  return previous?.hash === hash ? previous : { date: today, hash };
}

export function updateHistory(pages) {
  const original = readFileSync(historyFile, "utf8");
  const history = JSON.parse(original);
  for (const [path, html] of pages) {
    history[path] = pageRevision(html, history[path]);
  }
  const next = JSON.stringify(history, null, 2) + "\n";
  if (next !== original) writeFileSync(historyFile, next);
  return history;
}
