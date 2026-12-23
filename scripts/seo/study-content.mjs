import { readFileSync } from "node:fs";

export const resources = JSON.parse(readFileSync(new URL("./resources.json", import.meta.url), "utf8"));
export const studyLessons = JSON.parse(readFileSync(new URL("./study-lessons.json", import.meta.url), "utf8"));
export const studyPages = JSON.parse(readFileSync(new URL("./study-pages.json", import.meta.url), "utf8"));
export const scriptureExcerpts = JSON.parse(readFileSync(new URL("./scripture-excerpts.json", import.meta.url), "utf8"));
export const scriptureEmphasis = JSON.parse(readFileSync(new URL("./scripture-emphasis.json", import.meta.url), "utf8"));
const translationNames = { BSB: "Berean Standard Bible", WEB: "World English Bible", KJV: "King James Version" };
const escape = (value) => String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

export function buildStudyLesson(path) {
  const guide = studyPages[path];
  if (!guide) return null;
  const lesson = studyLessons[guide.lesson];
  const excerpt = scriptureExcerpts[guide.lesson];
  if (!lesson || !excerpt || lesson.reference !== excerpt.reference || lesson.translation !== excerpt.translation) {
    throw new Error(`Missing or mismatched verified Scripture for ${path}`);
  }
  return {
    type: "journalExample",
    layout: "lesson",
    title: `${guide.title}: ${lesson.reference}`,
    intro: "Read the passage before comparing your answers with the worked notes. Each example separates what the text says, how its meaning follows from context, and one possible response. Use a Bible and paper or your preferred study tool.",
    reference: lesson.reference,
    translation: `${lesson.translation} · ${translationNames[lesson.translation]}`,
    sourceUrl: excerpt.sourceUrl,
    scriptureHtml: excerpt.verses.map(verse => `<span class="study-verse"><sup>${verse.verse}</sup> ${renderEmphasizedVerse(verse.text, (scriptureEmphasis[guide.lesson] || []).filter(([number]) => number === verse.verse))}</span>`).join(" "),
    notes: [
      ["Read in context", lesson.context],
      ["1. Observation · what does it say?", lesson.observation],
      ["2. Meaning · how does the context explain it?", lesson.meaning],
      ["3. Application · one possible response", lesson.application],
      [guide.title, `Try it yourself: ${guide.question}\n\n${guide.practice}`],
      ["A reading to avoid", lesson.caution],
      ["Pray and revisit", `${lesson.prayer}\n\nAfter trying your response, return to the passage: what did you learn, what did you do, and what still needs thought? You can revise your notes as your understanding grows.`]
    ]
  };
}

function renderEmphasizedVerse(text, annotations) {
  const ranges = annotations.map(([, phrase, kind]) => {
    if (kind !== "mark" && kind !== "underline") throw new Error(`Unknown Scripture emphasis: ${kind}`);
    const start = text.indexOf(phrase);
    if (start < 0) throw new Error(`Scripture emphasis phrase is missing: ${phrase}`);
    return { start, end: start + phrase.length, kind };
  }).sort((a, b) => a.start - b.start);
  let cursor = 0;
  let html = "";
  for (const { start, end, kind } of ranges) {
    if (start < cursor) throw new Error("Scripture emphasis phrases overlap");
    html += escape(text.slice(cursor, start));
    const phrase = escape(text.slice(start, end));
    html += kind === "mark" ? `<mark>${phrase}</mark>` : `<span class="scripture-underline">${phrase}</span>`;
    cursor = end;
  }
  return html + escape(text.slice(cursor));
}

export function buildPracticeWorksheet(path) {
  if ((!path.includes("worksheet") && path !== "/printable-bible-study-journal") || path === "/printable-bible-word-study-worksheet") return null;
  const guide = studyPages[path];
  if (!guide) return null;
  const lesson = studyLessons[guide.lesson];
  const sheet = Object.values(resources).find(item => item.path === path && item.prompts);
  const opening = {
    "/printable-bible-study-worksheets": "Read Romans 8:1–4 twice. Find the claim in verse 1, then look for the reasons in verses 2–3. Use a verse number to support each answer.",
    "/bible-study-app-with-printable-worksheets": "Read Micah 6:6–8. List the offerings in verses 6–7, then compare them with the actions in verse 8. Give a verse number for each observation.",
    "/bible-study-worksheet-for-church-groups": "Read Acts 2:42–47 aloud. List what the believers did before discussing which practices your church could adopt. Let everyone check the text before answering."
  };
  const sample = {
    romans8: "Verse 3 contrasts what the law could not do with what God did by sending his Son.",
    justice: "The speaker asks about costly offerings (vv. 6–7). The answer in verse 8 names justice, mercy and humility.",
    church: "Verse 42 says the believers continued in prayer. One possible response is to set aside time to pray together at our next gathering."
  };
  const firstQuestion = {
    romans8: "Who is described in verse 1? What does Paul say about them?",
    justice: "Which questions does the speaker ask in verses 6–7? Who answers in verse 8?",
    church: "Who is described here? Read Acts 2:41–42 to see what happened just before this scene."
  };
  return {
    type: "worksheet",
    title: path.includes("soap") ? "Your printable SOAP worksheet" : "Your printable study worksheet",
    eyebrow: "Bible Study Tutor · " + (sheet?.title || "Practise the method"),
    intro: sheet ? `Try ${lesson.reference} (${lesson.translation}). ${sheet.instructions}` : opening[path],
    sample: sheet ? sheet.examples[guide.lesson][0] : sample[guide.lesson],
    meta: ["Name (optional)", "Date", "Passage", "Translation"],
    sections: sheet ? sheet.prompts.map(([title, prompt]) => ({ title, prompt, lines: 4 })) : [
      { title: "Read in context", prompt: firstQuestion[guide.lesson], lines: 3 },
      { title: "Observe", prompt: "Write two details from the passage with verse numbers. How are they connected?", lines: 4 },
      { title: "Understand", prompt: "In one sentence, explain the main point. Which words in the passage support your reading?", lines: 4 },
      { title: "Respond", prompt: "What is one faithful response in your circumstances? Explain how it follows from the text.", lines: 3 },
      { title: "Pray and revisit", prompt: "Write a prayer, a realistic next step, and a time to return to your notes.", lines: 3 }
    ]
  };
}
