import { JSDOM } from "jsdom";
import { gzipSync } from "node:zlib";
import { pageRevision } from "./lastmod.mjs";

const origin = "https://biblestudytutor.org";
const privateRoute = /^\/(?:account|admin|journal|community|accountability|auth|login|settings|reset-password)(?:\/|$)/i;
const publicTabs = new Set(["home", "study", "bible", "plans", "methods", "memory", "resources", "help"]);
const normal = value => value.trim().replace(/\s+/g, " ").toLowerCase();
const absolute = path => new URL(path, origin).href;

// Project budgets include headroom over the Phase 7D compressed export.
export const budgets = { home: 24_000, guide: 15_000, average: 9_000, css: 8_000, images: 240_000 };

export function checkHealth({ html, sitemap, robots, redirects, history, previous = {}, asset }) {
  const errors = [], warnings = [];
  const fail = (path, reason) => errors.push(`${path} — ${reason}`);
  const checkSize = (path, size, max) => {
    if (size > max) fail(path, `${size} bytes exceeds the ${max} byte budget`);
  };
  const xml = new JSDOM(sitemap, { contentType: "text/xml" }).window.document;
  const urls = new Map();
  for (const entry of xml.querySelectorAll("url")) {
    const loc = entry.querySelector("loc")?.textContent.trim() || "";
    const path = new URL(loc, origin).pathname;
    if (loc !== absolute(path) || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(path) || privateRoute.test(path)) {
      fail("sitemap.xml", `unexpected or private URL ${loc}`);
    }
    if (urls.has(path)) fail(path, "duplicate sitemap entry");
    urls.set(path, entry.querySelector("lastmod")?.textContent.trim());
  }
  if (!urls.has("/")) fail("sitemap.xml", "missing homepage");
  if (!robots.includes("Sitemap: " + absolute("/sitemap.xml")) || !/^User-agent:\s*\*\s*$/im.test(robots)) {
    fail("robots.txt", "missing public crawler group or sitemap");
  }
  for (const [, prefix] of robots.matchAll(/^Disallow:[ \t]*([^\s#]+)/gim)) {
    if ([...urls.keys()].some(path => path.startsWith(prefix))) fail("robots.txt", `blocks public route ${prefix}`);
  }

  // The generated redirect file should be a one-hop map from HTML aliases.
  const aliases = new Map();
  for (const line of redirects.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const [from, to, status] = line.trim().split(/\s+/);
    if (aliases.has(from) || urls.has(from) || !["301", "308"].includes(status)) fail(from, "conflicting or temporary redirect");
    aliases.set(from, to);
  }
  for (const [from, to] of aliases) {
    if (aliases.has(to) || !urls.has(to)) fail(from, `redirect chain, loop or missing destination ${to}`);
  }

  const titles = new Map(), descriptions = new Map(), anchors = new Map();
  const incoming = new Map([...urls.keys()].map(path => [path, new Set()]));
  const links = [];
  let guides = 0, guideBytes = 0, images = 0;
  for (const [path, source] of html) {
    const doc = JSDOM.fragment(source);
    const select = selector => [...doc.querySelectorAll(selector)];
    const directives = select('meta[name="robots" i],meta[name="googlebot" i]').map(el => el.content).join(",").toLowerCase();
    if (!urls.has(path)) {
      if (!select('meta[name="robots" i]').some(el => /\bnoindex\b/i.test(el.content))) fail(path, "unslisted HTML needs noindex");
      continue;
    }
    if (/\b(?:noindex|nofollow|none)\b/.test(directives)) fail(path, "public page blocks indexing or following links");
    const canonical = select('link[rel~="canonical" i]');
    if (canonical.length !== 1 || !/^https:\/\//.test(canonical[0].href) || absolute(canonical[0].href) !== absolute(path)) {
      fail(path, "expected one absolute self-canonical URL");
    }
    for (const [selector, field, seen, min, max] of [
      ["title", "title", titles, 15, 75], ['meta[name="description" i]', "description", descriptions, 70, 180]
    ]) {
      const tags = select(selector);
      const value = normal(tags[0]?.content ?? tags[0]?.textContent ?? "");
      if (tags.length !== 1 || !value || /\b(?:cta|todo|tbd|lorem ipsum|undefined|placeholder)\b/.test(value)) fail(path, `missing, repeated or unfinished ${field}`);
      if (seen.has(value)) fail(path, `duplicate ${field} also on ${seen.get(value)}`);
      seen.set(value, path);
      if (value.length < min || value.length > max) warnings.push(`${path} — review ${field} length (${value.length} characters)`);
    }

    const date = urls.get(path);
    const alias = path === "/" ? "/index.html" : path + ".html";
    if (aliases.get(alias) !== path) fail(alias, `missing direct redirect to ${path}`);
    const revision = history[path];
    if (!date || date !== revision?.date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > new Date().toISOString().slice(0, 10)) {
      fail(path, "sitemap date missing, future or different from revision history");
    }
    if (revision && previous[path]?.hash === revision.hash && previous[path].date !== date) {
      fail(path, "lastmod changed without a content revision");
    }
    if (pageRevision(source).hash !== revision?.hash) fail(path, "export does not match recorded content revision");

    anchors.set(path, new Set(select("[id]").map(el => el.id)));
    for (const link of select("a[href]")) {
      const url = new URL(link.getAttribute("href"), absolute(path));
      if (url.origin === origin) links.push([path, url]);
    }
    let imageBytes = 0, cssBytes = 0;
    for (const el of select('link[rel="stylesheet"],img,picture source[srcset]')) {
      const img = el.localName === "img";
      if (img) {
        images++;
        if (!el.hasAttribute("alt") || (!el.alt.trim() && !el.matches('[role="presentation"],[aria-hidden="true"]')) ||
            /^(image|photo|preview|.*\.(jpg|png|webp))$/i.test(el.alt.trim())) fail(path, `missing or generic alt text on ${el.src}`);
      }
      const src = el.getAttribute("srcset") || el.getAttribute("src") || el.getAttribute("href");
      const url = new URL(src, absolute(path));
      if (url.origin !== origin) continue;
      const bytes = asset(url.pathname);
      if (!bytes?.length) fail(path, `missing asset ${url.pathname}`);
      else if (el.localName === "link") cssBytes += gzipSync(bytes).length;
      else if (!(img && el.closest("picture")?.querySelector("source"))) imageBytes += bytes.length;
    }
    checkSize(path + " styles (gzip)", cssBytes, budgets.css);
    checkSize(path + " images", imageBytes, budgets.images);
    const size = gzipSync(source).length;
    checkSize(path + " HTML (gzip)", size, path === "/" ? budgets.home : budgets.guide);
    if (path !== "/") { guides++; guideBytes += size; }
  }

  for (const [from, url] of links) {
    const target = url.pathname;
    if (/^\/(?:downloads|previews)\//.test(target) && asset(target)?.length) continue;
    if (!urls.has(target)) fail(from, `broken or redirected internal link ${target}`);
    if (target === "/" && url.searchParams.getAll("tab").some(tab => !publicTabs.has(tab))) fail(from, "link to private app tab");
    if (url.hash && !anchors.get(target)?.has(decodeURIComponent(url.hash.slice(1)))) fail(from, `missing target ${target}${url.hash}`);
    if (target !== from) incoming.get(target)?.add(from);
  }
  for (const [path, sources] of incoming) {
    if (!html.has(path)) fail(path, "sitemap page missing from export");
    if (sources.size < 2) fail(path, "fewer than two referring pages");
    else if (sources.size < 5) warnings.push(`${path} — only ${sources.size} referring pages`);
  }
  const average = Math.round(guideBytes / Math.max(1, guides));
  checkSize("Mean guide HTML (gzip)", average, budgets.average);
  return { errors, warnings, pages: urls.size, links: links.length, images, average };
}
