import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { bookCrumbs, catalogue, directory, navigationScript, neighbours, siteHeader } from "./public-navigation.mjs";

const pages = ["1-john", "ruth", "psalms", "the-gospel-of-john", "genesis"]
  .map(slug => ({ path: "/how-to-study-" + slug, intro: "Study this book" }));
const books = catalogue(pages);

test("available guides follow biblical order and distinguish John from 1 John", () => {
  assert.deepEqual(books.map(b => b.name), ["Genesis", "Ruth", "Psalms", "John", "1 John"]);
  assert.deepEqual(bookCrumbs(books, pages[0].path).map(c => c.label), ["Home", "Bible books", "New Testament", "1 John"]);
  assert.deepEqual(bookCrumbs(books, pages[1].path).map(c => c.label), ["Home", "Bible books", "Old Testament", "Ruth"]);
  for (const [i, book] of books.entries()) {
    const nav = JSDOM.fragment(neighbours(books, book.path));
    assert.deepEqual([...nav.querySelectorAll("a")].map(a => a.href),
      [books[i - 1]?.path, "/bible-books", books[i + 1]?.path].filter(Boolean));
  }
});

test("all guides are linked in static HTML and filtering preserves their destinations", () => {
  const html = siteHeader + directory(books, String);
  const dom = new JSDOM(html, {runScripts:"outside-only"});
  const doc = dom.window.document;
  const visible = () => [...doc.querySelectorAll(".book-grid a:not([hidden])")].map(a => a.href);
  const all = books.map(b => b.path);
  assert.deepEqual(visible(), all);
  assert.ok(doc.querySelector(".book-filters").hidden);
  assert.doesNotMatch(navigationScript(false), /book-filters/);
  dom.window.eval(navigationScript(true));
  assert.ok(!doc.querySelector(".book-filters").hidden);
  const search = doc.querySelector("input[type=search]");
  search.value = "1JOHN";
  search.dispatchEvent(new dom.window.Event("input"));
  assert.deepEqual(visible(), [pages[0].path]);
  const select = doc.querySelector("select");
  select.value = "History";
  select.dispatchEvent(new dom.window.Event("change"));
  assert.deepEqual(visible(), []);
  assert.match(doc.querySelector("[role=status]").textContent, /No matching/);
  doc.querySelector(".book-filters button").click();
  assert.deepEqual(visible(), all);
  dom.window.close();
});
