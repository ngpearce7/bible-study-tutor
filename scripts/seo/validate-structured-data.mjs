import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

// Check the emitted HTML independently of the inputs to the schema builder.
export function validateStructuredData(html, canonical, modified) {
  const doc = JSDOM.fragment(html);
  const select = selector => [...doc.querySelectorAll(selector)];
  const absolute = path => new URL(path, canonical).href;
  const root = absolute("/");
  const href = el => absolute(el.getAttribute("href"));
  const scripts = select('script[type="application/ld+json"]');
  assert.equal(scripts.length, 1, canonical);
  const schema = JSON.parse(scripts[0].textContent);
  assert.equal(schema["@context"], "https://schema.org", canonical);
  const nodes = new Map(schema["@graph"].map(item => [item["@id"], item]));
  assert.equal(nodes.size, schema["@graph"].length, canonical + " duplicate identifiers");
  const web = nodes.get(canonical + "#webpage");
  const site = nodes.get(root + "#website");
  const publisher = nodes.get(root + "#organization");
  assert.equal(site?.["@type"], "WebSite", canonical);
  assert.equal(publisher?.["@type"], "Organization", canonical);
  assert.equal(site.name, "Bible Study Tutor");
  assert.equal(publisher.name, site.name);
  assert.equal(publisher.logo, absolute("/apple-touch-icon.png"));
  assert.equal(site.url, root);
  assert.equal(publisher.url, root);
  assert.equal(site.publisher["@id"], publisher["@id"]);
  assert.equal(web?.url, canonical);
  assert.equal(web.publisher["@id"], publisher["@id"]);
  assert.equal(web.isPartOf["@id"], site["@id"]);
  assert.equal(web.name, doc.querySelector("title").textContent);
  assert.equal(web.description, doc.querySelector('meta[name="description"]').content);

  if (canonical === root) {
    const app = nodes.get(web.mainEntity["@id"]);
    assert.equal(app?.["@type"], "SoftwareApplication");
    assert.equal(app.publisher["@id"], publisher["@id"]);
    assert.equal(app.url, root);
    return;
  }
  assert.equal(web.dateModified, modified, canonical + " sitemap date");
  const trail = nodes.get(web.breadcrumb["@id"]);
  assert.equal(trail?.["@type"], "BreadcrumbList", canonical);
  const crumbs = select('.breadcrumb a, .breadcrumb [aria-current="page"]');
  assert.ok(crumbs.length >= 2);
  assert.deepEqual(trail.itemListElement, crumbs.map((el, i) => ({
    "@type": "ListItem", position: i + 1, name: el.textContent,
    item: el.hasAttribute("href") ? href(el) : canonical
  })), canonical + " breadcrumbs");
  assert.deepEqual(web.relatedLink, select(".related-grid a").map(href), canonical);

  const cards = select(".book-grid a, .example-directory-grid a");
  if (cards.length) {
    assert.equal(web["@type"], "CollectionPage");
    assert.equal(web.mainEntity["@type"], "ItemList");
    assert.equal(web.mainEntity.numberOfItems, cards.length);
    assert.deepEqual(web.mainEntity.itemListElement, cards.map((el, i) => ({
      "@type": "ListItem", position: i + 1, name: el.querySelector("strong").textContent, url: href(el)
    })), canonical + " directory");
  }
  const parts = web.hasPart || [];
  const study = doc.querySelector("#study-example");
  if (study) {
    assert.ok(web["@type"].includes("LearningResource"), canonical);
    const example = parts.find(x => x.url === canonical + "#study-example");
    assert.equal(example?.name, study.querySelector("h2").textContent, canonical);
    assert.equal(example.about.name, study.querySelector(".journal-reference").textContent.split(" · ")[0]);
    assert.equal(example.citation, href(study.querySelector(".scripture-source a")));
  }
  assert.deepEqual(parts.filter(x => x.learningResourceType === "Worksheet").map(x => x.url),
    select(".printable-resource").map(el => canonical + "#" + el.id), canonical + " worksheets");
  assert.deepEqual(parts.filter(x => x.encodingFormat === "application/pdf").map(x => x.url),
    select(".handout a[download]").map(href), canonical + " handouts");

  const steps = select('[aria-labelledby="step-by-step-heading"] li');
  const tutorial = schema["@graph"].find(x => x["@type"] === "HowTo") ||
    (web.mainEntity?.["@type"] === "HowTo" ? web.mainEntity : null);
  assert.deepEqual(tutorial?.step || [], steps.map((el, i) => ({
    "@type": "HowToStep", position: i + 1, text: el.textContent
  })), canonical + " visible steps");
  const faq = web["@type"] === "FAQPage" ? web.mainEntity : parts.find(x => x.url === canonical + "#faq-heading")?.hasPart;
  if (faq || ["/faq", "/printable-bible-word-study-worksheet", "/bible-study-app-for-churches", "/bible-study-methods/compare"].includes(new URL(canonical).pathname)) {
    assert.ok(faq?.length, canonical + " missing questions");
    assert.deepEqual(faq, select(".faq-list details").map(el => ({
      "@type": "Question", name: el.querySelector("summary").textContent,
      acceptedAnswer: { "@type": "Answer", text: el.querySelector("p").textContent }
    })), canonical + " visible questions");
  }
}
