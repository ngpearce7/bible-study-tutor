import { seasonalGuides } from "./seasonal-guides.mjs";
import { bookGuides } from "./book-guides.mjs";
import { scriptureExcerpts, studyPages } from "./study-content.mjs";

const methods = {
  soap: [["Scripture", "Choose a line from Psalm 23."], ["Observation", "Find the shift from “He” to “You”."], ["Application", "Name a fear to bring to God."], ["Prayer", "Respond in your own words."]],
  inductive: [["Observe", "Mark each mention of the law."], ["Interpret", "How does verse 3 explain verse 1?"], ["Apply", "Describe one way to walk by the Spirit."]],
  oia: [["Observe", "List Paul’s instructions."], ["Interpret", "How does the peace of God in verse 7 relate to the God of peace in verse 9?"], ["Apply", "Turn one concern into a prayer."]],
  "lectio-divina": [["Read", "Hear the whole psalm slowly."], ["Reflect", "Notice the noise around “Be still”."], ["Pray", "Bring one concern to God."], ["Rest", "Pause in silence before rereading."]],
  "verse-mapping": [["Question", "What do verses 6–7 offer?"], ["Answer", "Circle the three actions in verse 8."], ["Connection", "How does each action answer the question?"]],
  "word-study": [["Find", "Locate “peace” in John 14:27."], ["Compare", "How does Jesus contrast His way of giving with the world’s?"], ["Explain", "Describe the difference in a sentence."]],
  "topical-study": [["Ask", "When does James say to ask for wisdom?"], ["Compare", "Read James 3:13–18 alongside chapter 1."], ["Connect", "What might wisdom look like during a trial?"]],
  "character-study": [["Listen", "What does the angel tell Mary?"], ["Notice", "Compare her question and her reply."], ["Reflect", "What is distinctive about her calling?"]],
  "cross-reference-study": [["Start", "Read Abram’s question in Genesis 15."], ["Follow", "Find the quotation in Romans 4:3."], ["Return", "What was Abram trusting God to do?"]]
};

export const desktopPreviewPaths = new Set(["/free-bible-study-app", "/features", "/how-it-works", "/about"]);

const captures = {
  desktop: [1200, 780, "Desktop home with shortcuts to the Bible reader, guided study, memory and journal"],
  soap: [390, 664, "Mobile SOAP study showing the four steps and the first reading prompt for Psalm 23"],
  plans: [390, 820, "Mobile Plans tab with the 21 Days in John reading plan and its Follow and Details buttons"]
};

function screen(key) {
  const [width, height, alt] = captures[key];
  return `<a class="screen-${key}" href="/previews/${key}.jpg" target="_blank" rel="noopener">
    <img width="${width}" height="${height}" src="/previews/${key}.jpg" alt="${alt}. Open full size in a new tab"></a>`;
}

function diagram(title, steps, escape) {
  return `<figure class="guide-visual"><figcaption>${escape(title)}</figcaption>
    <ol class="guide-steps">${steps.map(([label, detail]) =>
      `<li><strong>${escape(label)}</strong><span>${escape(detail)}</span></li>`).join("")}</ol></figure>`;
}

const journals = {
  lamp: ["Psalm 119:105–106", "The writer describes God’s word as a lamp and commits to keeping His righteous judgments.", "Leviticus 19:16 forbids slander. At tomorrow’s meeting I’ll decline to repeat a rumour about a colleague."],
  vine: ["John 15:4–12", "A branch bears fruit by remaining in the vine. Jesus speaks of His words remaining in us (v. 7) and commands us to love one another (v. 12).", "Before replying to a harsh email from a fellow believer, I’ll ask Jesus to help me love them. I’ll ask what they meant instead of answering with an insult."]
};

function visual(path, escape) {
  const key = studyPages[path]?.lesson;
  const excerpt = scriptureExcerpts[key];
  const book = bookGuides[path] || seasonalGuides[path];
  if (book) {
    return diagram("Explore the passage in context", [book.before, [excerpt.reference, book.question], book.after], escape);
  }
  if (desktopPreviewPaths.has(path)) {
    return `<figure class="guide-screens"><div>${screen("desktop")}${screen("soap")}</div>
      <figcaption>Desktop home and mobile SOAP study · Select a screen to enlarge</figcaption></figure>`;
  }
  if (path === "/bible-reading-plan-app" || path === "/how-to-start-a-bible-reading-plan") {
    return `<figure class="guide-screens single">${screen("plans")}<figcaption>Plans on mobile · Select to enlarge</figcaption></figure>`;
  }
  const method = methods[path.split("/").pop()];
  if (path.startsWith("/bible-study-methods/") && method) {
    return diagram(`Try it with ${excerpt.reference}`, method, escape);
  }
  if (path.includes("journal") && journals[key]) {
    const [ref, note, response] = journals[key];
    return `<figure class="guide-visual notebook"><figcaption>Sample journal · Fictional entry</figcaption>
      <strong>${ref}</strong><p>${escape(note)}</p><strong>My next step</strong><p>${escape(response)}</p></figure>`;
  }
  if (path === "/bible-highlighting-and-notes") {
    const verse = escape(excerpt.verses[2].text).replace("good works", "<mark>good works</mark>").replace("glorify your Father", "<u>glorify your Father</u>");
    return `<figure class="guide-visual notebook"><figcaption>Matthew 5:16 · KJV</figcaption>
      <blockquote>${verse}</blockquote><strong>Sample margin note</strong><p>People see the works. Who receives the praise?</p></figure>`;
  }
  if (["/bible-memory-verses", "/scripture-memorization-app", "/printable-bible-memory-cards", "/how-to-memorize-bible-verses"].includes(path)) {
    const [reference, prompt] = {
      help: ["Psalm 121:1–2", "Where does help come from?"],
      trust: ["Proverbs 3:5–6", "What should you avoid? What should you do? What will the LORD do?"],
      grace: ["Ephesians 2:8–9", "How does Paul describe salvation?"],
      prayer: ["Philippians 4:4–5", "What should be evident to everyone? Then practise verses 6–7 below."]
    }[key];
    return `<figure class="guide-visual recall-card"><figcaption>Memory card · ${excerpt.translation}</figcaption>
      <strong>${reference}</strong><p>${prompt}</p>
      <details><summary>Reveal the verses</summary><blockquote>${escape(excerpt.verses.slice(0, 2).map(v => v.text).join(" "))}</blockquote></details>
      ${key === "grace" ? `<details><summary>What place do good works have? Reveal Ephesians 2:10</summary><blockquote>${escape(excerpt.verses[2].text)}</blockquote></details>` : ""}</figure>`;
  }
  if (path === "/bible-study-for-beginners" || path === "/how-to-study-the-bible") {
    return diagram("Your first five minutes", [["Read slowly · 1 min", excerpt.reference], ["Notice · 2 min", key === "beginning" ? "What do the fishermen leave behind?" : "What does the shepherd provide?"], ["Respond · 2 min", "Write one question and a short prayer."]], escape);
  }
  if (path === "/how-to-study-a-bible-passage") {
    return diagram("Follow the argument", [["Romans 8:1", "State the opening claim."], ["Verses 2–3", "Find the reasons Paul gives."], ["Verse 4", "What did God intend to fulfil, and in whom?"]], escape);
  }
  if (path.includes("group") || path.includes("churches")) {
    return diagram("Lead a 30-minute discussion", [["Read · 5 min", excerpt?.reference || "2 Timothy 3:14–17"], ["Observe · 10 min", "Find two details and their verse numbers."], ["Discuss · 10 min", studyPages[path]?.question || "What does the passage equip a person to do?"], ["Respond · 5 min", "Choose one response and explain which verse led you to it."]], escape);
  }
  return "";
}

export function guideHeader(page, practice, hasExample, escape) {
  const art = visual(page.path, escape);
  const links = [];
  if (seasonalGuides[page.path]) {
    links.push(["#seven-day-reading-plan", "Seven-day reading plan"], ["#memory-passages", "Memory passages"]);
  }
  if (bookGuides[page.path]) {
    links.push(["#read-the-whole-book", "Whole-book reading plan"], ["#book-worksheet", "Printable study sheet"]);
  }
  if (practice.includes('id="handout"') && (page.path.startsWith("/printable-") || page.path.includes("worksheet"))) {
    links.push(["#handout", "Get the free PDF"]);
  }
  if (practice.includes('id="practice"')) links.push(["#practice", "Try the exercise"]);
  if (page.path === "/faq") links.push(["#faq-heading", "Jump to questions"]);
  if (page.path === "/printable-bible-study-worksheets") links.push(["#printables", "Browse eight free PDFs"]);
  if (page.path === "/bible-study-app-with-printable-worksheets") links.push(["/printable-bible-study-worksheets#printables", "Browse free PDFs"]);
  if (page.path === "/bible-study-methods") links.push(["/bible-study-methods/compare", "Compare study methods"]);
  if (desktopPreviewPaths.has(page.path) || ["/pricing", "/faq"].includes(page.path)) {
    links.push(["/bible-study-for-beginners#practice", "Try a five-minute study"], ["/printable-bible-study-worksheets", "Free worksheets"]);
  }
  if (page.path === "/bible-study-worksheet-for-church-groups") links.push(["#your-printable-study-worksheet", "Print the Acts 2 worksheet"]);
  if (page.path === "/printable-bible-word-study-worksheet") links.push(["#printable-bible-word-study-worksheet", "Print the word study"]);
  if (hasExample) links.push(["#study-example", "See the worked example"]);
  const shortcuts = links.map(([href, label]) => `<a href="${href}">${label}</a>`).join("");
  const copy = `<div class="eyebrow">Bible Study Tutor</div>
        <h1 id="page-heading">${escape(page.heading)}</h1>
        <p class="intro">${escape(page.intro)}</p>${shortcuts ? `<div class="guide-links">${shortcuts}</div>` : ""}`;
  return `<section class="hero${art ? " illustrated" : ""}" aria-labelledby="page-heading">
        ${art ? `<div>${copy}</div>${art}` : copy}
      </section>`;
}
