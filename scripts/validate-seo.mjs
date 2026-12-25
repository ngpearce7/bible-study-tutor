import { validateStructuredData } from "./seo/validate-structured-data.mjs";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const publicDir = join(root, "public");
const siteOrigin = "https://biblestudytutor.org";
const sitemap = readFileSync(join(publicDir, "sitemap.xml"), "utf8");
const redirects = readFileSync(join(publicDir, "_redirects"), "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const modified = new Map();
const today = new Date().toISOString().slice(0, 10);
for (const [, entry] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const dates = [...entry.matchAll(/<lastmod>(.*?)<\/lastmod>/g)];
  const date = dates[0]?.[1];
  modified.set(capture(entry, /<loc>(.*?)<\/loc>/, "sitemap location"), date);
  assert(dates.length === 1 && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date && date <= today,
    `Expected one valid, non-future sitemap modification date in ${entry}`);
}
const sitemapPaths = new Set(sitemapUrls.map((value) => new URL(value).pathname));
const seoPaths = [...sitemapPaths].filter((path) => path !== "/");
const seoFiles = seoPaths.map((path) => ({ path, file: join(publicDir, `${path.slice(1)}.html`) }));

for (const { path, file } of seoFiles) {
  assert(existsSync(file), `${path}: generated HTML is missing`);
}

const pages = seoFiles.map(({ path, file }) => ({ path, file, html: readFileSync(file, "utf8") }));
const titles = new Map();
const descriptions = new Map();

for (const page of pages) {
  const title = capture(page.html, /<title>([^<]+)<\/title>/, `${page.path}: title`);
  const description = capture(page.html, /<meta name="description" content="([^"]+)"/, `${page.path}: description`);
  const canonical = capture(page.html, /<link rel="canonical" href="([^"]+)"/, `${page.path}: canonical`);
  const ogUrl = capture(page.html, /<meta property="og:url" content="([^"]+)"/, `${page.path}: og:url`);
  assert(canonical === `${siteOrigin}${page.path}`, `${page.path}: canonical does not match the clean production route`);
  assert(ogUrl === canonical, `${page.path}: og:url does not match canonical`);
  assert(!titles.has(title), `${page.path}: duplicate title also used by ${titles.get(title)}`);
  assert(!descriptions.has(description), `${page.path}: duplicate description also used by ${descriptions.get(description)}`);
  assert(!/\bCTA\b/i.test(title + " " + description), `${page.path}: editorial shorthand in search metadata`);
  for (const [field, value] of [["title", title], ["description", description]]) {
    for (const attribute of [`property="og:${field}"`, `name="twitter:${field}"`]) {
      assert(page.html.includes(`<meta ${attribute} content="${value}"`), `${page.path}: inconsistent ${attribute}`);
    }
  }
  titles.set(title, page.path);
  descriptions.set(description, page.path);
  assert(/<link rel="stylesheet" href="\/guide-assets\/guide-[a-f0-9]{64}\.css"/.test(page.html), `${page.path}: missing shared guide styles`);
  const worksheetCss = page.html.match(/<link rel="stylesheet" href="(\/guide-assets\/worksheet-[a-f0-9]{64}\.css)"/)?.[1];
  assert(Boolean(worksheetCss) === page.html.includes('class="print-sheet"'), `${page.path}: incorrect worksheet styles`);
  if (worksheetCss) {
    const css = readFileSync(join(publicDir, worksheetCss), "utf8");
    assert(css.includes("@media print") && css.includes(".print-sheet"), `${page.path}: missing worksheet print rules`);
  }
  validateInternalLinks(page, sitemapPaths);
  validateStructuredData(page.html, canonical, modified.get(canonical));
  assert(page.html.includes('href="/study-examples"'), `${page.path}: study examples navigation link is missing`);
  assert(page.html.includes('<a href="/bible-study-methods/compare">Compare methods</a>'), `${page.path}: method comparison navigation link is missing`);
}

const worksheetPath = "/printable-bible-word-study-worksheet";
const worksheet = pageFor(worksheetPath);
assert(count(sitemap, `<loc>${siteOrigin}${worksheetPath}</loc>`) === 1, "word-study worksheet must appear in the sitemap exactly once");
assert(redirects.includes(`${worksheetPath}.html ${worksheetPath} 301`), "word-study worksheet .html redirect is missing");
assert(worksheet.html.includes("Printable Bible Word Study Worksheet | Free Study Guide"), "word-study worksheet metadata title is missing");
assert(count(worksheet.html, 'class="worksheet-section"') === 8, "word-study worksheet must contain eight printable sections");
assert(worksheet.html.includes('onclick="window.print()"'), "word-study worksheet print control is missing");

const churches = pageFor("/bible-study-app-for-churches");
assert(churches.html.includes("A 30–45 minute small-group session"), "churches page session plan is missing");
assert(churches.html.includes("15-minute leader setup"), "churches page leader checklist is missing");
assert(churches.html.includes("Printable leader session sheet"), "churches page printable leader sheet is missing");
assert(churches.html.includes("not a church management system"), "churches page product boundaries are missing");

const requiredInboundLinks = [
  "/bible-study-methods/word-study",
  "/printable-bible-study-worksheets",
  "/bible-study-methods",
  "/bible-study-methods/oia",
  "/bible-study-methods/verse-mapping",
  "/bible-study-app-for-churches"
];
for (const sourcePath of requiredInboundLinks) {
  assert(pageFor(sourcePath).html.includes(`href="${worksheetPath}"`), `${sourcePath}: missing link to the word-study worksheet`);
}

for (const page of pages) {
  assert(!page.html.includes("method=word-study"), `${page.path}: unsupported word-study app deep link remains`);
}

console.log(`Validated ${pages.length} SEO pages, ${sitemapUrls.length} sitemap URLs, internal links, worksheet coverage, and structured data.`);

function pageFor(path) {
  const page = pages.find((candidate) => candidate.path === path);
  assert(page, `${path}: page is not present in the sitemap`);
  return page;
}

function validateInternalLinks(page, knownPaths) {
  const hrefs = [...page.html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((match) => match[1]);
  for (const href of hrefs) {
    if (href.startsWith("#")) {
      assert(page.html.includes(`id="${href.slice(1)}"`), `${page.path}: fragment target is missing: ${href}`);
      continue;
    }
    if (href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    const url = new URL(href, siteOrigin);
    if (url.origin !== siteOrigin) continue;
    if (/^\/previews\/[a-z]+\.jpg$/.test(url.pathname)) {
      assert(existsSync(join(publicDir, url.pathname)), `Missing screenshot: ${href}`);
      continue;
    }
    if (/^\/downloads\/[a-z]+\.pdf$/.test(url.pathname)) {
      assert(existsSync(join(publicDir, url.pathname)), `Missing download: ${href}`);
      continue;
    }
    assert(knownPaths.has(url.pathname), `${page.path}: internal link target is not in the sitemap: ${href}`);
  }
}

function capture(value, pattern, label) {
  const match = value.match(pattern);
  assert(match?.[1], `${label} is missing`);
  return match[1];
}

function count(value, needle) {
  return value.split(needle).length - 1;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// Validate the published lesson rather than relying on headings or word counts alone.
const { studyPages, studyLessons, scriptureExcerpts, scriptureEmphasis, scriptureBlock, buildPracticeWorksheet } = await import("./seo/study-content.mjs");
const publicTabs = new Set(["home", "study", "bible", "plans", "methods", "memory", "resources", "help"]);
const appMethods = new Set([...readFileSync(join(root, "data", "methods.ts"), "utf8").matchAll(/^    id: "([^"]+)"/gm)].map((match) => match[1]));
assert(appMethods.size > 0, "No guided study methods found in the app");
for (const page of pages) {
  for (const match of page.html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const href = match[1].replaceAll("&amp;", "&");
    const url = new URL(href, siteOrigin);
    if (url.origin !== siteOrigin || url.pathname !== "/") continue;
    const tab = url.searchParams.get("tab");
    const method = url.searchParams.get("method");
    const passage = url.searchParams.get("passage");
    if (tab) assert(publicTabs.has(tab), `${page.path}: app link opens a tab that public links cannot select: ${href}`);
    if (method) assert(appMethods.has(method), `${page.path}: app link names an unavailable guided method: ${href}`);
    if (passage && tab === "study" && studyPages[page.path]) {
      const workedReference = studyLessons[studyPages[page.path].lesson].reference;
      assert(passage === workedReference, `${page.path}: app link opens ${passage} but the worked example uses ${workedReference}`);
    }
    if (url.searchParams.get("print") === "worksheet") {
      assert(tab === "study" && method && passage, `${page.path}: printable worksheet link needs a study method and passage`);
    }
  }
}
const informationalPaths = new Set(["/bible-books", "/about", "/how-it-works", "/pricing", "/faq", "/features", "/study-examples", "/bible-study-methods/compare"]);
const comparison = pageFor("/bible-study-methods/compare");
assert(count(comparison.html, 'class="method-card"') === 7, "method comparison must show all seven guided methods without JavaScript");
assert(count(comparison.html, '<button type="button" class="method-filter') === 7, "method comparison must include seven goal filters");
assert(comparison.html.includes('id="method-table-heading"'), "method comparison table is missing");
assert(comparison.html.includes('id="method-example-heading"'), "same-passage comparison is missing");
assert(pageFor("/bible-study-methods").html.includes('href="/bible-study-methods/compare"'), "methods index must link to comparison");
for (const method of ["read", "oia", "soap", "lectio", "hear", "coma", "inductive"]) {
  assert(comparison.html.includes(`id="method-${method}"`), `method comparison is missing ${method}`);
  assert(comparison.html.includes(`href="/?tab=study&amp;method=${method}"`), `method comparison must open ${method} in the app`);
}
const examplesDirectory = pageFor("/study-examples");
const { catalogue } = await import("./seo/public-navigation.mjs");
const books = catalogue(pages);
const directoryHtml = pageFor("/bible-books").html;
for (const [index, book] of books.entries()) {
  const html = pageFor(book.path).html;
  const fragment = book.testament.toLowerCase().replace(" ", "-");
  assert(directoryHtml.includes(`href="${book.path}" data-genre=`), `${book.path}: missing directory card`);
  assert(directoryHtml.includes(`id="${fragment}"`) && html.includes(`href="/bible-books#${fragment}">${book.testament}</a>`), `${book.path}: missing testament link`);
  const nav = html.match(/<nav aria-label="More book guides".*?<\/nav>/s)?.[0] || "";
  const expected = [books[index - 1]?.path, "/bible-books", books[index + 1]?.path].filter(Boolean);
  assert([...nav.matchAll(/href="([^"]+)"/g)].map(m => m[1]).join() === expected.join(), `${book.path}: incorrect guide order`);
}
// Count distinct referring pages, including deep links to worked examples.
const incoming = new Map([...sitemapPaths].map(path => [path, new Set()]));
for (const page of pages) {
  for (const [, href] of page.html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const url = new URL(href, siteOrigin + page.path);
    if (url.origin === siteOrigin && url.pathname !== page.path) {
      incoming.get(url.pathname)?.add(page.path);
    }
  }
}
for (const [path, sources] of incoming) {
  assert(sources.size >= 2, `${path}: needs links from at least two distinct public guides`);
  if (path !== examplesDirectory.path) {
    assert(sources.has(examplesDirectory.path), `${path}: unreachable from the study directory`);
  }
}
const { seasonalGuides } = await import("./seo/seasonal-guides.mjs");
for (const season of ["advent", "christmas", "holy-week", "easter"]) {
  const path = `/${season}-bible-study`;
  const guide = seasonalGuides[path];
  const html = pageFor(path).html;
  assert(guide && html.includes(escapeHtml(guide.answer)), `${path}: missing worked answer`);
  assert(pageFor(guide.book).html.includes(`href="${path}"`), `${path}: missing Gospel guide link`);
  for (const [id, expected] of [["seven-day-reading-plan", 7], ["memory-passages", 4]]) {
    const section = html.split(`<h2 id="${id}">`)[1]?.split("</section>")[0] || "";
    const cards = [...section.matchAll(/<article class="preview-card">(.*?)<\/article>/gs)];
    assert(html.includes(`href="#${id}"`) && cards.length === expected, `${path}: missing ${id} content or shortcut`);
    for (const [, card] of cards) assert(card.includes("?") && !card.includes("undefined"), `${path}: missing question in ${id}`);
  }
}
for (const path of Object.keys(studyPages)) {
  const target = seasonalGuides[path] ? path : path + "#study-example";
  assert(examplesDirectory.html.includes(`href="${target}"`), `${path}: missing from the study examples directory`);
  assert(pageFor(path).html.includes('id="study-example"'), `${path}: worked study anchor is missing`);
}
const { bookGuides } = await import("./seo/book-guides.mjs");
for (const book of books) assert(bookGuides[book.path], `${book.path}: missing whole-book guide`);
for (const [path, guide] of Object.entries(bookGuides)) {
  const { html } = pageFor(path);
  const reference = studyLessons[guide.lesson].reference;
  assert(redirects.includes(`${path}.html ${path} 301`), `${path}: missing clean URL redirect`);
  assert(html.includes(`?tab=study&amp;method=${guide.method}&amp;passage=${encodeURIComponent(reference)}"`), `${path}: wrong lesson link`);
  assert(html.includes('id="book-worksheet"') && html.includes('href="#book-worksheet"') && html.includes('onclick="window.print()"'), `${path}: missing printable sheet`);
  assert(count(html, 'class="worksheet-section"') === 4 && count(html, 'class="preview-card"') === 4, `${path}: incomplete reading or writing sections`);
  for (const prompt of [guide.reflect, guide.discuss, guide.answer, ...guide.plan.flat()]) {
    assert(html.includes(escapeHtml(prompt)), `${path}: missing guide content ${prompt}`);
  }
}
const featuredExamples = [
  ["/how-to-study-psalms", "Psalm 23:1-6", "lectio"],
  ["/how-to-study-philippians", "Philippians 4:4-9", "soap"],
  ["/how-to-study-james", "James 1:2-8", "oia"]
];
for (const [path, reference, method] of featuredExamples) {
  const page = pageFor(path);
  assert(studyLessons[studyPages[path].lesson].reference === reference, `${path}: worked example must match the invited passage`);
  const href = `${siteOrigin}/?tab=study&amp;method=${method}&amp;passage=${encodeURIComponent(reference)}`;
  assert(page.html.includes(`href="${href}"`), `${path}: guided study must open the matching passage and method`);
  assert(page.html.includes(`href="${href}&amp;print=worksheet"`), `${path}: printable study must use the matching passage and method`);
  const lessonHtml = page.html.slice(page.html.indexOf('id="study-example"'));
  assert(lessonHtml.indexOf('class="example-next-step"') > lessonHtml.indexOf('class="journal-scripture"'), `${path}: invitation must follow the passage`);
  assert(lessonHtml.indexOf('class="example-next-step"') < lessonHtml.indexOf('class="journal-notes"'), `${path}: invitation must precede the worked answers`);
}
function verifyQuotation(page, key) {
  const excerpt = scriptureExcerpts[key];
  const annotations = scriptureEmphasis[key];
  assert(annotations?.some(([, , kind]) => kind === "mark") && annotations.some(([, , kind]) => kind === "underline"), `${page.path}: key Scripture emphasis is missing`);
  const { scriptureHtml: renderedScripture, reference, translation } = scriptureBlock(key);
  assert(page.html.includes(renderedScripture), `${page.path}: annotated Scripture is not visible`);
  const plainScripture = renderedScripture.replace(/<\/?(?:mark|span)(?: [^>]*)?>/g, "");
  for (const verse of excerpt.verses) {
    assert(plainScripture.includes(escapeHtml(verse.text)), `${page.path}: verse ${verse.verse} differs from verified source`);
  }
  assert(page.html.includes(`href="${escapeHtml(excerpt.sourceUrl)}"`), `${page.path}: missing quotation source`);
  assert(page.html.includes(escapeHtml(`${reference} · ${translation}`)), `${page.path}: incorrect translation label`);
}
verifyQuotation(pageFor("/bible-study-app-for-churches"), "training");
assert(scriptureExcerpts.training.verses[3].text.endsWith("throughly furnished unto all good works."), "Check 2 Timothy 3:17 against the KJV source");
assert(scriptureExcerpts.shepherd.superscription === "A Psalm of David.", "Missing Psalm 23 superscription");
const translationsUsed = new Set();
for (const page of pages) {
  if (informationalPaths.has(page.path) || page.path === "/bible-study-app-for-churches") continue;
  const guide = studyPages[page.path];
  assert(guide, `${page.path}: missing reviewed study guide`);
  if (buildPracticeWorksheet(page.path)) {
    assert(page.html.includes('onclick="window.print()"'), `${page.path}: printable practice sheet is missing`);
    assert(page.html.includes('class="worksheet-section"'), `${page.path}: blank worksheet sections are missing`);
  }
  const lesson = studyLessons[guide.lesson];
  const excerpt = scriptureExcerpts[guide.lesson];
  assert(lesson && excerpt, `${page.path}: missing lesson or verified Scripture`);
  verifyQuotation(page, guide.lesson);
  translationsUsed.add(lesson.translation);
  assert(lesson.reference === excerpt.reference && lesson.translation === excerpt.translation, `${page.path}: quotation attribution mismatch`);
  assert(count(page.html, 'class="extra-block journal-example study-lesson"') === 1, `${page.path}: expected one substantive study`);
  for (const field of ["context", "observation", "meaning", "application", "caution", "prayer"]) {
    for (const paragraph of lesson[field].split("\n\n")) assert(page.html.includes(escapeHtml(paragraph)), `${page.path}: missing ${field}`);
  }
  assert(page.html.includes(escapeHtml(guide.practice)), `${page.path}: missing page-specific exercise`);
  assert(page.html.indexOf('class="extra-block journal-example study-lesson"') < page.html.indexOf('class="cta-section"'), `${page.path}: study must precede promotion`);
}
assert(translationsUsed.size === 3 && ["BSB", "WEB", "KJV"].every(id => translationsUsed.has(id)), "Study pages must include each app translation");
console.log(`Verified ${Object.keys(studyPages).length} substantive study pages using BSB, WEB, and KJV, plus the reviewed churches study.`);
