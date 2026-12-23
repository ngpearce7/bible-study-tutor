import { guideHeader } from "./guide-previews.mjs";
import { buildPracticeWorksheet, resources, scriptureExcerpts, studyPages } from "./study-content.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { publicPractice } from "./public-practice.mjs";

function exercise(path) {
  const dom = new JSDOM(publicPractice(path, text => text), {
    url: "https://biblestudytutor.org" + path + "#practice",
    runScripts: "dangerously"
  });
  const panel = dom.window.document.querySelector("#practice");
  assert.ok(panel.open);
  return panel;
}

test("each download has a preview, local file and working practice target", () => {
  const catalog = JSDOM.fragment(publicPractice("/printable-bible-study-worksheets"));
  const links = catalog.querySelectorAll("a[download]");
  assert.equal(links.length, 8);
  for (const link of links) {
    const card = link.closest("article");
    const pdf = link.getAttribute("href");
    assert.match(pdf, /^\/downloads\/[a-z]+\.pdf$/);
    assert.equal(readFileSync("public" + pdf, "latin1").match(/\/Type\s*\/Page\b/g).length, 3);
    assert.match(card.textContent, /Page 3/);
    const preview = card.querySelector("img").getAttribute("src");
    assert.equal(preview, pdf.replace(".pdf", ".png"));
    assert.equal(readFileSync("public" + pdf).toString("ascii", 0, 5), "%PDF-");
    assert.equal(readFileSync("public" + preview).toString("ascii", 1, 4), "PNG");
    const path = card.querySelector('a[href$="#practice"]').getAttribute("href").split("#")[0];
    const panel = exercise(path);
    assert.ok(panel.querySelector("input,textarea"));
    assert.equal(panel.querySelector("form"), null);
  }
});

test("recall offers hints, checks both words, reveals and resets", () => {
  const panel = exercise("/scripture-memorization-app");
  const action = name => panel.querySelector('[data-action="' + name + '"]').click();
  const status = panel.querySelector("[role=status]");
  action("hint");
  assert.match(status.textContent, /letters/);
  panel.querySelector("input").value = "HEART";
  action("check");
  assert.match(status.textContent, /1 of 2/);
  action("reveal");
  action("check");
  assert.match(status.textContent, /Both correct/);
  action("reset");
  assert.ok([...panel.querySelectorAll("input")].every(input => !input.value));
});

test("practice progress, reading tracker and sample card stay in the page", () => {
  for (const path of ["/bible-study-methods/soap", "/bible-study-for-beginners", "/bible-study-methods/verse-mapping"]) {
    const panel = exercise(path);
    for (const field of panel.querySelectorAll("textarea")) {
      field.value = "A reflection";
      field.dispatchEvent(new panel.ownerDocument.defaultView.Event("input", { bubbles: true }));
    }
    assert.match(panel.querySelector("[role=status]").textContent, /Study complete/);
    panel.querySelector("button").click();
    assert.equal(panel.querySelector("textarea").value, "");
  }
  const tracker = exercise("/bible-reading-plan-app");
  assert.equal(tracker.querySelectorAll("input").length, 7);
  tracker.querySelector("input").click();
  assert.match(tracker.querySelector("[role=status]").textContent, /1 of 7/);
  const cards = exercise("/printable-bible-memory-cards");
  const field = cards.querySelector("textarea");
  field.value = "<strong>sample</strong>";
  field.dispatchEvent(new cards.ownerDocument.defaultView.Event("input", { bubbles: true }));
  assert.equal(cards.querySelector(".sample-card p").textContent, field.value);
});

test("public guide shortcuts open the matching exercise on the same page", () => {
  const path = "/bible-study-methods/soap";
  const practice = publicPractice(path, text => text);
  const html = guideHeader({ path, heading: "SOAP", intro: "Try SOAP" }, practice, true, text => text);
  const { document } = new JSDOM(html + practice, { runScripts: "dangerously" }).window;
  const panel = document.querySelector("#practice");
  assert.equal(panel.open, false);
  document.querySelector('.guide-links a[href="#practice"]').click();
  assert.equal(panel.open, true);
  assert.equal(document.querySelectorAll(".guide-steps li").length, 4);
});

test("preview images have local files, dimensions and accessible links", () => {
  for (const path of ["/features", "/bible-reading-plan-app"]) {
    const doc = JSDOM.fragment(guideHeader({ path }, "", false, String));
    const images = doc.querySelectorAll("img");
    assert.equal(images.length, path === "/features" ? 2 : 1);
    for (const img of images) {
      assert.ok(img.alt && img.width && img.height);
      assert.equal(img.parentElement.getAttribute("href"), img.getAttribute("src"));
      assert.equal(readFileSync("public" + img.getAttribute("src")).readUInt16BE(), 0xffd8);
    }
  }
});

test("memory cards reveal the exact first two verses of each reviewed passage", () => {
  for (const path of ["/bible-memory-verses", "/scripture-memorization-app", "/printable-bible-memory-cards", "/how-to-memorize-bible-verses"]) {
    const doc = JSDOM.fragment(guideHeader({ path }, "", true, String));
    const excerpt = scriptureExcerpts[studyPages[path].lesson];
    assert.equal(doc.querySelector("details blockquote").textContent, excerpt.verses.slice(0, 2).map(v => v.text).join(" "));
  }
});

test("each guided exercise uses examples from the passage being read", () => {
  for (const item of Object.values(resources)) {
    assert.ok(item.instructions);
    if (item.days) continue;
    const paths = [item.path];
    if (item === resources.soap) paths.push("/bible-study-methods/soap");
    if (item === resources.inductive) paths.push("/bible-study-methods/inductive");
    for (const path of paths) {
      const panel = exercise(path);
      const answers = [...panel.querySelectorAll(".sample-answer")];
      const { steps } = item.studies[studyPages[path].lesson];
      assert.equal(steps.length, 4);
      assert.ok(steps.every(step => step.answer.trim() && panel.textContent.includes(step.question)));
      assert.equal(answers.length, steps.length);
      assert.deepEqual(answers.map(el => el.querySelector("p").textContent), steps.map(step => step.answer));
      assert.ok(answers.every(el => !el.open));
      answers[0].open = true;
      panel.querySelector('[data-action="reset"]').click();
      assert.equal(answers[0].open, false);
    }
    const sheet = buildPracticeWorksheet(item.path);
    if (sheet) assert.deepEqual(sheet.sections.map(el => el.prompt), item.studies[studyPages[item.path].lesson].steps.map(step => step.question));
  }
});

test("the tracker pairs seven readings with prompts, answers and space to write", () => {
  const panel = exercise(resources.tracker.path);
  assert.equal(panel.querySelectorAll("textarea").length, 7);
  const answers = panel.querySelectorAll(".sample-answer p");
  resources.tracker.days.forEach(([ref, prompt, key, answer], i) => {
    assert.equal(ref, scriptureExcerpts[key].reference);
    assert.ok(panel.textContent.includes(prompt));
    assert.equal(answers[i].textContent, answer);
  });
});

test("Philippians recall continues the opening memory card in the same translation", () => {
  const panel = exercise("/how-to-memorize-bible-verses");
  assert.match(panel.textContent, /Philippians 4:6–7 · BSB/);
  panel.querySelector('[data-action="reveal"]').click();
  const verse = panel.querySelector(".recall");
  for (const input of verse.querySelectorAll("input")) input.replaceWith(input.value);
  assert.equal(verse.textContent, scriptureExcerpts.prayer.verses.slice(2, 4).map(v => v.text).join(" "));
});
