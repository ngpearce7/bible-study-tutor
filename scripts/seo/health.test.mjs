import test from "node:test";
import assert from "node:assert/strict";
import { checkHealth, budgets } from "./health.mjs";
import { pageRevision } from "./lastmod.mjs";

function fixture() {
  const paths = ["/", "/study", "/books"];
  const root = "https://biblestudytutor.org";
  const date = "2025-01-01";
  const html = new Map(paths.map(path => [path, `<title>Bible Study Tutor ${path}</title>
    <meta name="description" content="Explore the guide at ${path} and compare a worked example with your own observations about the passage.">
    <link rel="canonical" href="${root}${path}">
    <img alt="Bible study on a phone" src="/phone.jpg">
    <h1 id="example">Example</h1>
    ${paths.map(target => `<a href="${target}#example">Guide</a>`).join("")}`]));
  const history = Object.fromEntries(paths.map(path => [path, pageRevision(html.get(path), null, date)]));
  return {
    html, history, asset: path => path === "/phone.jpg" ? Buffer.alloc(100) : null,
    sitemap: "<urlset>" + paths.map(path => `<url><loc>${root}${path}</loc><lastmod>${date}</lastmod></url>`).join("") + "</urlset>",
    robots: "User-agent: *\nAllow: /\nSitemap: " + root + "/sitemap.xml",
    redirects: "/index.html / 301\n/study.html /study 301\n/books.html /books 301"
  };
}

test("valid exports pass and low link counts prompt review", () => {
  const site = fixture();
  site.html.set("/_sitemap", '<meta name="robots" content="noindex">');
  const result = checkHealth(site);
  assert.deepEqual(result.errors, []);
  assert.equal(result.warnings.length, 3);
});

for (const [expected, change] of [
  ["duplicate title", site => site.html.set("/", site.html.get("/").replace("Tutor /", "TUTOR   /study"))],
  ["unfinished description", site => site.html.set("/", site.html.get("/").replace("Explore", "TODO"))],
  ["self-canonical", site => site.html.set("/", site.html.get("/").replace('org/"', 'org/study"'))],
  ["missing target", site => site.html.set("/books", site.html.get("/books").replace('id="example"', 'id="renamed"'))],
  ["redirect chain", site => { site.redirects += "\n/old /books.html 301"; }],
  ["missing or generic alt", site => site.html.set("/", site.html.get("/").replace('alt="Bible study on a phone"', ""))],
  ["missing asset", site => { site.asset = () => null; }],
  ["byte budget", site => { site.asset = () => Buffer.alloc(budgets.images + 1); }],
  ["unslisted HTML", site => site.html.set("/account", "<title>Account</title>")],
  ["private URL", site => { site.sitemap = site.sitemap.replace("/study", "/journal"); }],
  ["private app tab", site => site.html.set("/", site.html.get("/") + '<a href="/?tab=admin">Admin</a>')],
  ["blocks public route", site => { site.robots += "\nDisallow: /books"; }],
  ["lastmod changed", site => { site.previous = { "/": { ...site.history["/"], date: "2024-12-31" } }; }],
  ["fewer than two", site => site.html.set("/", site.html.get("/").replace("/books#example", "/study#example"))]
]) {
  test("flags " + expected, () => {
    const site = fixture();
    change(site);
    assert.ok(checkHealth(site).errors.some(message => message.includes(expected)));
  });
}
