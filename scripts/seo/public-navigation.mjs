import { readFileSync } from "node:fs";

export const library = {
  path: "/bible-books", file: "bible-books.html",
  title: "Bible Book Study Guides | Reading Plans and Worksheets",
  heading: "Bible book study guides",
  description: "Find an Old or New Testament guide by book or genre. Each includes a reading plan, a worked passage and a free printable study sheet.",
  intro: "Choose a book to explore its setting, follow a passage in context and compare your notes with a worked example.",
  sections: [], related: ["/study-examples", "/how-to-study-the-bible", "/printable-bible-study-worksheets"],
  primaryLabel: "Open the Bible reader", primaryHref: "/?tab=bible"
};

const canon = JSON.parse(readFileSync(new URL("../../data/bibleBooks.ts", import.meta.url), "utf8").match(/bibleBooks = (\[[^\]]+\])/)[1]);
const genres = [
  ["Genesis", "Law"], ["Joshua", "History"], ["Job", "Poetry and wisdom"], ["Isaiah", "Prophets"],
  ["Matthew", "Gospels"], ["Acts", "History"], ["Romans", "Paul’s letters"], ["Hebrews", "General letters"], ["Revelation", "Apocalyptic"]
];
const testaments = ["Old Testament", "New Testament"];
const anchor = name => name.toLowerCase().replaceAll(" ", "-");

export function catalogue(pages) {
  const books = canon.flatMap((name, index) => {
    const slug = name === "John" ? "the-gospel-of-john" : anchor(name);
    const page = pages.find(p => p.path === "/how-to-study-" + slug);
    if (!page) return [];
    const testament = testaments[Number(index >= canon.indexOf("Matthew"))];
    const genre = genres.findLast(([start]) => index >= canon.indexOf(start))[1];
    return [{ name, testament, genre, path: page.path, description: page.intro }];
  });
  const guides = pages.filter(p => p.path.startsWith("/how-to-study-") && !["/how-to-study-the-bible", "/how-to-study-a-bible-passage"].includes(p.path));
  if (guides.length !== books.length) throw new Error("A book guide is missing from the Bible books directory");
  return books;
}

export function bookCrumbs(books, path) {
  const book = books.find(b => b.path === path);
  if (!book) return null;
  return [{ label: "Home", href: "/" }, { label: "Bible books", href: library.path },
    { label: book.testament, href: library.path + "#" + anchor(book.testament) }, { label: book.name, href: path }];
}

export function neighbours(books, path) {
  const i = books.findIndex(b => b.path === path);
  if (i < 0) return "";
  const link = (b, label) => b ? `<a href="${b.path}"><small>${label}</small>${b.name}</a>` : "<span></span>";
  return `<nav aria-label="More book guides" class="neighbours">${link(books[i-1], "← Previous guide")}
    <a href="/bible-books">All books</a>${link(books[i+1], "Next guide →")}</nav>`;
}

export function directory(books, escape) {
  const cards = testaments.map(name => {
    const group = books.filter(b => b.testament === name);
    return `<section class="book-group" aria-labelledby="${anchor(name)}">
      <h2 id="${anchor(name)}">${name}</h2><div class="book-grid">
      ${group.map(b => `<a href="${b.path}" data-genre="${b.genre}"><small>${b.genre}</small><strong>${b.name}</strong><span>${escape(b.description)}</span></a>`).join("")}
      </div></section>`;
  }).join("");
  return `<nav class="example-topics" aria-label="Testaments">${testaments.map(t => `<a href="#${anchor(t)}">${t}</a>`).join("")}</nav>
    <div class="book-filters" hidden>
      <label>Find a book<input type="search" placeholder="e.g. Ruth" autocomplete="off"></label>
      <label>Genre<select><option value="">All genres</option>${[...new Set(books.map(b => b.genre))].map(g => `<option>${g}</option>`).join("")}</select></label>
      <button type="button">Clear filters</button><p role="status"></p>
    </div>${cards}`;
}

const groups = {
  "Bible books": [["/bible-books", "All book guides"], ["/bible-books#old-testament", "Old Testament"], ["/bible-books#new-testament", "New Testament"]],
  "Study methods": [["/bible-study-methods", "Nine method guides"], ["/bible-study-methods/compare", "Compare methods"],
    ...Object.entries({soap:"SOAP",inductive:"Inductive study",oia:"OIA","lectio-divina":"Lectio Divina","verse-mapping":"Verse mapping","word-study":"Word study","topical-study":"Topical study","character-study":"Character study","cross-reference-study":"Cross-reference study"}).map(([slug,name]) => ["/bible-study-methods/"+slug,name])],
  Resources: [["/study-examples", "Study examples"], ["/study-examples#seasonal-studies", "Seasonal studies"], ["/bible-study-for-beginners","Beginner guides"], ["/printable-bible-study-worksheets","Printable worksheets"], ["/bible-study-journal","Journals"], ["/bible-memory-verses","Scripture memory"], ["/bible-reading-plan-app","Reading plans"], ["/bible-study-for-small-groups","Small groups"], ["/bible-study-app-for-churches","Churches"]],
  About: [["/about","About Bible Study Tutor"], ["/features","Features"], ["/how-it-works","How it works"], ["/pricing","Pricing"], ["/faq","FAQ"]]
};

export const siteHeader = `<a class="skip-guide" href="#main-content">Skip to content</a><header class="site-header"><div class="shell">
  <a class="brand" href="/">Bible Study Tutor</a>
  <input id="menu-toggle" type="checkbox" aria-controls="public-menu">
  <label for="menu-toggle"><span aria-hidden="true">☰</span> Menu</label>
  <nav class="main-nav" id="public-menu" aria-label="Main">${Object.entries(groups).map(([name,links]) =>
    `<details name="navigation"><summary>${name}</summary><div>${links.map(([url,label]) => `<a href="${url}">${label}</a>`).join("")}</div></details>`
  ).join("")}</nav>
  <a class="button" href="/">Open app</a>
</div></header>`;

export function contents(page, { practice, leadStudy, pageExtraBlocks, relatedPages }, slugify, escape) {
  if (page.exampleDirectory || page === library) return "";
  const links = [["page-heading", "Overview"]];
  if (practice.includes('id="handout"')) links.push(["handout", "Download PDF"]);
  if (practice.includes('id="practice"')) links.push(["practice", "Online exercise"]);
  if (practice.includes('id="printables"')) links.push(["printables", "Printable library"]);
  if (page.methodComparison) links.push(["method-table-heading", "Comparison table"], ["method-example-heading", "Worked example"]);
  if (leadStudy && !page.readingPlan) links.push(["study-example", "Worked example"]);
  if (page.sections.length) links.push(["guide-sections", page.readingPlan ? "Setting and themes" : "Guide highlights"]);
  if (page.readingPlan) links.push(["read-the-whole-book", "Reading plan"], ["study-example", "Worked example"]);
  for (const block of pageExtraBlocks) {
    if (block.type === "worksheet") links.push([block.id || slugify(block.title), "Printable sheet"]);
    if (["list","checklist","table","previews"].includes(block.type)) links.push([slugify(block.title), block.title]);
  }
  if (page.worksheetAnchor) links.push(["personal-reflection","Personal reflection"], ["group-discussion","Group discussion"]);
  if (page.faq?.length) links.push(["faq-heading","Common questions"]);
  if (relatedPages.length) links.push(["related-heading","Related resources"]);
  return `<nav class="contents" aria-label="On this page"><details><summary>On this page</summary>
    ${links.map(([id,name])=>`<a href="#${id}">${escape(name)}</a>`).join("")}</details></nav>`;
}

// All destinations and book cards are present in the original HTML.
export function navigationScript(isBookDirectory) {
  const scripts = isBookDirectory ? [enhanceNavigation, filterBooks] : [enhanceNavigation];
  return scripts.map(fn => `(${fn.toString()})();`).join("");
}

function enhanceNavigation() {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector("#menu-toggle");
  function close() {
    header.querySelectorAll("details[open]").forEach(menu => { menu.open = false; });
    toggle.checked = false;
  }
  document.addEventListener("click", e => {
    if (!header.contains(e.target) || e.target.closest("a")) close();
  });
  document.addEventListener("focusin", e => { if (!header.contains(e.target)) close(); });
  header.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const menu = header.querySelector("details[open]");
    if (menu) {
      menu.open = false;
      menu.querySelector("summary").focus();
    } else if (toggle.checked) {
      close();
      toggle.focus();
    }
  });
  const toc = document.querySelector(".contents details");
  if (toc) {
    const wide = matchMedia("(min-width: 1200px)");
    toc.open = wide.matches;
    wide.addEventListener("change", () => { toc.open = wide.matches; });
    toc.addEventListener("click", e => {
      const link = e.target.closest("a");
      if (!link) return;
      if (link.hash === "#practice") document.querySelector("#practice").open = true;
      if (!wide.matches) toc.open = false;
    });
  }
}

function filterBooks() {
  const filters = document.querySelector(".book-filters");
  if (!filters) return;
  const search = filters.querySelector("input");
  const genre = filters.querySelector("select");
  const groups = document.querySelectorAll(".book-group");
  function filter() {
    let count = 0;
    const term = search.value.toLowerCase().replace(/\s/g, "");
    for (const group of groups) {
      for (const card of group.querySelectorAll("[data-genre]")) {
        const name = card.querySelector("strong").textContent.toLowerCase().replace(/\s/g, "");
        card.hidden = !name.includes(term) || !!genre.value && card.dataset.genre !== genre.value;
        if (!card.hidden) count++;
      }
      group.hidden = !group.querySelector("[data-genre]:not([hidden])");
    }
    filters.querySelector("[role=status]").textContent = count ? count + (count === 1 ? " guide" : " guides") : "No matching guides. Try another book or clear the filters.";
  }
  function reset() {
    search.value = genre.value = "";
    filter();
  }
  search.addEventListener("input", filter);
  genre.addEventListener("change", filter);
  filters.querySelector("button").addEventListener("click", () => { reset(); search.focus(); });
  document.querySelectorAll('a[href*="#old-testament"],a[href*="#new-testament"]').forEach(link => link.addEventListener("click", reset));
  reset();
  filters.hidden = false;
}
