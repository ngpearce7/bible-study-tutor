import { JSDOM } from "jsdom";

const ref = id => ({ "@id": id });
const resource = (url, name, kind) => ({
  "@id": url, "@type": ["CreativeWork", "LearningResource"],
  url, name, learningResourceType: kind, isAccessibleForFree: true
});

// Use the rendered directory so the order, labels and fragment links match the cards.
function directoryList(html, canonical) {
  const cards = JSDOM.fragment(html).querySelectorAll(".book-grid a, .example-directory-grid a");
  return {
    "@type": "ItemList",
    numberOfItems: cards.length,
    itemListElement: Array.from(cards, (card, i) => ({
      "@type": "ListItem", position: i + 1,
      name: card.querySelector("strong").textContent,
      url: new URL(card.getAttribute("href"), canonical).href
    }))
  };
}

function handouts(html, canonical) {
  if (!html.includes('class="handout"')) return [];
  return Array.from(JSDOM.fragment(html).querySelectorAll(".handout"), card => {
    const url = new URL(card.querySelector("a[download]").getAttribute("href"), canonical).href;
    return { ...resource(url, card.querySelector("h3").textContent, "Printable handout"), encodingFormat: "application/pdf" };
  });
}

export function guideSchema({ page, canonical, appUrl, breadcrumbs, directory, study, worksheets, practice, relatedPages }) {
  const absolute = path => new URL(path, appUrl).href;
  const publisher = {
    "@id": appUrl + "#organization", "@type": "Organization", name: "Bible Study Tutor",
    url: appUrl, logo: absolute("/apple-touch-icon.png")
  };
  const site = {
    "@id": appUrl + "#website", "@type": "WebSite", name: publisher.name,
    url: appUrl, publisher: ref(publisher["@id"])
  };
  const trail = {
    "@id": canonical + "#breadcrumb", "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map(({ label, href }, index) => ({
      "@type": "ListItem", position: index + 1, name: label, item: absolute(href)
    }))
  };
  const web = {
    "@id": canonical + "#webpage", "@type": "WebPage",
    name: page.title, description: page.description, url: canonical, inLanguage: "en-AU",
    isPartOf: ref(site["@id"]), publisher: ref(publisher["@id"]), breadcrumb: ref(trail["@id"]),
    isAccessibleForFree: true,
    relatedLink: relatedPages.map(other => absolute(other.path))
  };

  const parts = handouts(practice, canonical);
  if (directory) {
    web["@type"] = "CollectionPage";
    web.mainEntity = directoryList(directory, canonical);
  } else if (study || page.methodComparison) {
    web["@type"] = ["WebPage", "LearningResource"];
    web.learningResourceType = page.readingPlan ? "Bible book study guide" :
      page.methodComparison ? "Study method comparison" : "Bible study guide";
  } else if (page.path === "/about") {
    web["@type"] = "AboutPage";
    web.about = ref(publisher["@id"]);
  }
  if (study) {
    parts.push({
      ...resource(canonical + "#study-example", study.title, "Worked example"),
      about: { "@type": "Thing", name: study.reference },
      citation: study.sourceUrl
    });
  }
  for (const sheet of worksheets) {
    parts.push(resource(canonical + "#" + sheet.id, sheet.title, "Worksheet"));
  }
  if (page.showHowToSteps && page.howToSteps?.length) {
    web.mainEntity = {
      "@type": "HowTo", name: page.heading, url: canonical + "#step-by-step-heading",
      step: page.howToSteps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text }))
    };
  }
  if (page.faq?.length && page.includeFaqSchema) {
    const questions = page.faq.map(([name, text]) => ({
      "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text }
    }));
    if (page.path === "/faq") {
      web["@type"] = "FAQPage";
      web.mainEntity = questions;
    } else {
      // Supplementary questions belong to a section, not a second page at the same URL.
      parts.push({ "@type": "WebPageElement", url: canonical + "#faq-heading", hasPart: questions });
    }
  }
  if (parts.length) web.hasPart = parts;
  return dateModified => JSON.stringify({
    "@context": "https://schema.org", "@graph": [{ ...web, dateModified }, trail, site, publisher]
  }).replaceAll("<", "\\u003c");
}
