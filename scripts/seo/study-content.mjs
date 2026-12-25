import { seasonalGuides } from "./seasonal-guides.mjs";
import { bookGuides } from "./book-guides.mjs";
import { readFileSync } from "node:fs";

export const resources = JSON.parse(readFileSync(new URL("./resources.json", import.meta.url), "utf8"));
export const studyLessons = JSON.parse(readFileSync(new URL("./study-lessons.json", import.meta.url), "utf8"));
export const studyPages = {
  ...JSON.parse(readFileSync(new URL("./study-pages.json", import.meta.url), "utf8")),
  ...seasonalGuides,
  ...bookGuides
};
export const scriptureExcerpts = JSON.parse(readFileSync(new URL("./scripture-excerpts.json", import.meta.url), "utf8"));
export const scriptureEmphasis = JSON.parse(readFileSync(new URL("./scripture-emphasis.json", import.meta.url), "utf8"));
const translationNames = { BSB: "Berean Standard Bible", WEB: "World English Bible", KJV: "King James Version" };
const escape = (value) => String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

export function scriptureBlock(key) {
  const excerpt = scriptureExcerpts[key];
  const heading = excerpt.superscription ? `<em>${escape(excerpt.superscription)}</em><br>` : "";
  return {
    reference: excerpt.reference,
    translation: `${excerpt.translation} · ${translationNames[excerpt.translation]}`,
    sourceUrl: excerpt.sourceUrl,
    scriptureHtml: heading + excerpt.verses.map(verse => `<span class="study-verse"><sup>${verse.verse}</sup> ${renderEmphasizedVerse(verse.text, (scriptureEmphasis[key] || []).filter(([number]) => number === verse.verse))}</span>`).join(" "),
  };
}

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
    ...scriptureBlock(guide.lesson),
    notes: [
      ["Read in context", lesson.context],
      ["1. Observation · what does it say?", lesson.observation],
      ["2. Meaning · how does the context explain it?", lesson.meaning],
      ["3. Application · one possible response", lesson.application],
      [guide.title, `Try it yourself: ${guide.question}\n\n${guide.practice}${guide.answer ? `\n\nWorked answer: ${guide.answer}` : ""}`],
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
  const church = {
    context: "Read Acts 2:42–47 aloud. Give everyone time to check each observation in the passage before discussing how your church might respond.",
    steps: [
      { title: "Read together", question: "Which four practices do the believers devote themselves to in verse 42?",
        answer: "Verse 42 names the apostles’ teaching, fellowship, breaking bread and prayers. Verses 44–46 show what sharing their lives looked like." },
      { title: "Look at their giving", question: "How do the believers decide who receives help in verse 45? What makes that help possible?" },
      { title: "Compare places", question: "Which two places are named in verse 46? What happens in each, and how does that broaden your picture of fellowship?" },
      { title: "Plan a response", question: "A family has lost its income. How could we find out what they need and organise help this week in the spirit of verses 44–45?" }
    ]
  };
  const studies = { church, ...resources.inductive.studies, ...resources.mapping.studies };
  const study = sheet ? sheet.studies[guide.lesson] : studies[guide.lesson];
  if (!study) throw new Error(`Missing worksheet questions for ${path}`);
  const { context, steps } = study;
  return {
    type: "worksheet",
    title: path.includes("soap") ? "Your printable SOAP worksheet" : "Your printable study worksheet",
    eyebrow: "Bible Study Tutor · " + (sheet?.title || "Practise the method"),
    intro: `Try ${lesson.reference} (${lesson.translation}). ${context}`,
    sample: steps[0].answer,
    meta: ["Name (optional)", "Date", "Passage", "Translation"],
    sections: steps.map(({ title, question }) => ({ title, prompt: question, lines: 4 }))
  };
}
