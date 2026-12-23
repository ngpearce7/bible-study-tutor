import { bookGuides } from "./book-guides.mjs";
import { scriptureExcerpts, studyPages } from "./study-content.mjs";

// Each route follows the passage used in the full worked example.
const routes = {
  romans8: ["Romans 7:21–25", "What struggle leads to the cry for help?", "Romans 8:5–11", "Trace the contrast between flesh and Spirit."],
  purpose: ["John 20:24–29", "What convinces Thomas?", "John 2:1–11", "Read the first sign in light of John’s purpose."],
  abraham: ["Genesis 12:1–4", "What does God promise Abram?", "Genesis 17:1–8", "What changes when Abram receives a new name?"],
  shepherd: ["Psalm 22:1–5", "Listen for the tension between distress and trust.", "Psalm 24:1–6", "What kind of person may stand in God’s holy place?"],
  trust: ["Proverbs 3:1–4", "Who is speaking, and to whom?", "Proverbs 3:9–12", "How does trust shape the use of possessions?"],
  commission: ["Matthew 4:18–22", "What does Jesus first ask of the fishermen?", "Matthew 5:1–12", "What could the disciples teach from this sermon?"],
  serve: ["Mark 10:32–41", "What do James and John want?", "Mark 10:46–52", "Compare Jesus’ question here with verse 36."],
  zacchaeus: ["Luke 18:18–30", "How does the ruler respond to Jesus?", "Luke 19:11–13", "What expectation prompts the next parable?"],
  witness: ["Luke 24:44–49", "What are the disciples told to wait for?", "Acts 2:1–13", "Which people hear the disciples speak?"],
  grace: ["Ephesians 2:1–7", "Who brings about the change in verse 4?", "Ephesians 2:11–18", "How does grace reshape relationships?"],
  prayer: ["Philippians 4:1–3", "Where is help needed in the community?", "Philippians 4:10–13", "What has Paul learned in different circumstances?"],
  wisdom: ["James 1:1", "Who receives this letter?", "James 3:13–18", "How could you recognise wisdom in someone’s conduct?"]
};

const methods = {
  soap: [["Scripture", "Choose a line from Psalm 23."], ["Observation", "Find the shift from “He” to “You”."], ["Application", "Name a fear to bring to God."], ["Prayer", "Respond in your own words."]],
  inductive: [["Observe", "Mark each mention of the law."], ["Interpret", "How does verse 3 explain verse 1?"], ["Apply", "Describe one way to walk by the Spirit."]],
  oia: [["Observe", "List Paul’s instructions."], ["Interpret", "What does the promised peace guard?"], ["Apply", "Turn one concern into a prayer."]],
  "lectio-divina": [["Read", "Hear the whole psalm slowly."], ["Reflect", "Notice the noise around “Be still”."], ["Pray", "Bring one concern to God."], ["Rest", "Pause in silence before rereading."]],
  "verse-mapping": [["Question", "What do verses 6–7 offer?"], ["Answer", "Circle the three actions in verse 8."], ["Connection", "How does each action answer the question?"]],
  "word-study": [["Find", "Locate “peace” in John 14:27."], ["Compare", "Whose peace does Jesus contrast with His?"], ["Explain", "Describe the difference in a sentence."]],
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
  lamp: ["Psalm 119:105", "A lamp lights the path. In the next verse the writer makes a commitment.", "Before my meeting tomorrow, I’ll reread the passage and choose one promise I can keep."],
  vine: ["John 15:4–5", "The branch needs the vine to bear fruit. I keep trying to measure fruit by how busy I am.", "I’ll pause before opening my inbox and pray about the work ahead."]
};

function visual(path, escape) {
  const key = studyPages[path]?.lesson;
  const excerpt = scriptureExcerpts[key];
  const book = bookGuides[path];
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
  if (path.startsWith("/how-to-study-") && routes[key] && !["/how-to-study-the-bible", "/how-to-study-a-bible-passage"].includes(path)) {
    const [start, before, end, after] = routes[key];
    return diagram("Three readings to connect", [[start, before], [excerpt.reference, studyPages[path].question], [end, after]], escape);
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
      trust: ["Proverbs 3:5–6", "What two actions follow trust?"],
      grace: ["Ephesians 2:8–9", "How does Paul describe salvation?"],
      prayer: ["Philippians 4:4–5", "What should be evident to everyone?"]
    }[key];
    return `<figure class="guide-visual recall-card"><figcaption>Memory card · ${excerpt.translation}</figcaption>
      <strong>${reference}</strong><p>${prompt}</p>
      <details><summary>Reveal the verses</summary><blockquote>${escape(excerpt.verses.slice(0, 2).map(v => v.text).join(" "))}</blockquote></details></figure>`;
  }
  if (path === "/bible-study-for-beginners" || path === "/how-to-study-the-bible") {
    return diagram("Your first five minutes", [["Read slowly · 1 min", excerpt.reference], ["Notice · 2 min", key === "beginning" ? "What do the fishermen leave behind?" : "What does the shepherd provide?"], ["Respond · 2 min", "Write one question and a short prayer."]], escape);
  }
  if (path === "/how-to-study-a-bible-passage") {
    return diagram("Follow the argument", [["Romans 8:1", "State the opening claim."], ["Verses 2–3", "Find the reasons Paul gives."], ["Verse 4", "What purpose does the final clause describe?"]], escape);
  }
  if (path.includes("group") || path.includes("churches")) {
    return diagram("Lead a 30-minute discussion", [["Read · 5 min", excerpt?.reference || "2 Timothy 3:14–17"], ["Observe · 10 min", "Find two details and their verse numbers."], ["Discuss · 10 min", studyPages[path]?.question || "What does the passage equip a person to do?"], ["Respond · 5 min", "Choose one response and explain which verse led you to it."]], escape);
  }
  return "";
}

export function guideHeader(page, practice, hasExample, escape) {
  const art = visual(page.path, escape);
  const links = [];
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
