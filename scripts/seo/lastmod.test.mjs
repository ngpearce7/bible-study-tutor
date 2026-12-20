import assert from "node:assert/strict";
import test from "node:test";
import { pageRevision } from "./lastmod.mjs";

const html = '<title>Study</title><style>a{color:red}</style><a href="/guide">Read the guide</a><script src="old.js"></script>';
const original = pageRevision(html, undefined, "2026-10-24");

test("rebuilding, restyling and changing script bundles preserve sitemap dates", () => {
  const rebuilt = html.replace("red", "blue").replace("old.js", "new.js");
  assert.deepEqual(pageRevision(rebuilt, original, "2026-12-20"), original);
});

test("new pages, edits, link destinations and structured data update dates once", () => {
  for (const changed of [
    html.replace("Read", "Browse"),
    html.replace("/guide", "/study-examples"),
    html + '<script type="application/ld+json">{"name":"Study"}</script>'
  ]) {
    const next = pageRevision(changed, original, "2026-12-20");
    assert.equal(next.date, "2026-12-20");
    assert.deepEqual(pageRevision(changed, next, "2026-12-21"), next);
  }
  assert.equal(original.date, "2026-10-24");
});
