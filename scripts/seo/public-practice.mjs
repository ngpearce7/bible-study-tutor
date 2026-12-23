import { resources, scriptureExcerpts, studyPages } from "./study-content.mjs";

const aliases = {
  "/bible-study-methods/soap": "soap",
  "/bible-study-methods/inductive": "inductive",
  "/how-to-start-a-bible-reading-plan": "tracker",
  "/bible-study-for-beginners": "beginner",
  "/scripture-memorization-app": "recall",
  "/how-to-memorize-bible-verses": "recall"
};

function handout(key, item, directory) {
  const file = `/downloads/${key}.pdf`;
  return `<article class="handout"${directory ? "" : ' id="handout"'}>
    <a href="${file}" target="_blank" rel="noopener"><img loading="lazy" src="/downloads/${key}.png" width="453" height="640" alt="Preview of ${item.title} (PDF)"></a>
    <div><h3>${item.title}</h3><p>${item.intro}</p>
    <p class="paper-guide">Page 1 · Fill in or print<br>Page 2 · ${item.days ? "Seven sample answers" : "Worked example with " + scriptureExcerpts[studyPages[item.path].lesson].reference}</p>
    <div class="paper-actions"><a class="button" download="bible-study-tutor-${key}.pdf" href="${file}">Download free PDF</a>
    <a href="${file}" target="_blank" rel="noopener">Open to print</a>
    ${directory ? `<a href="${item.path}#practice">Try online</a>` : ""}</div></div>
  </article>`;
}

function passage(key, escape) {
  const { reference, translation, verses } = scriptureExcerpts[key];
  return `<div class="reading"><strong>${reference} · ${translation}</strong><p>${verses.map(v => `<sup>${v.verse}</sup> ${escape(v.text)}`).join(" ")}</p></div>`;
}

function sample(text, escape) {
  return `<details class="sample-answer"><summary>See one possible answer</summary><p>${escape(text)}</p></details>`;
}

function exercise(kind, path, escape) {
  if (kind === "tracker") {
    return resources.tracker.days.map(([ref, prompt, key, answer], i) =>
      `<details><summary>Day ${i+1} · ${ref}</summary>${passage(key, escape)}<p>${escape(prompt)}</p>
      <label>My answer and verse number<textarea rows="2" autocomplete="off"></textarea></label>
      ${sample(answer, escape)}
      <label><input type="checkbox"> I’ve read day ${i+1}</label></details>`).join("");
  }
  if (kind === "recall") {
    const verse = scriptureExcerpts.trust.verses[0].text;
    const blanks = verse.replace(/heart|understanding/g, word =>
      `<input aria-label="Missing word starting with ${word[0]}" data-word="${word}" size="${word.length}" spellcheck="false" autocomplete="off">`);
    return `<strong>Proverbs 3:5 · BSB</strong><p class="recall">${blanks}</p>
      <div class="paper-actions"><button type="button" data-action="check">Check answers</button>
      <button type="button" data-action="hint">Show hint</button><button type="button" data-action="reveal">Reveal answers</button></div>`;
  }
  if (kind === "cards") {
    return `<p>Read Psalm 121:1–2. Verse 2 answers the question in verse 1. Use the example below or replace both fields with your own verse.</p><label>Reference and translation<input id="ref" maxlength="48" value="Psalm 121:2 · WEB"></label>
      <label>Verse<textarea maxlength="220" rows="4">${escape(scriptureExcerpts.help.verses[1].text)}</textarea></label>
      <div class="sample-card"><strong></strong><p></p></div>
      <button type="button" data-action="print">Print this card</button>`;
  }
  const prompts = kind === "beginner" ? [
    ["1 minute · Read", "Read Mark 1:14–20 slowly. Who is speaking and who is listening?"],
    ["2 minutes · Notice", "Find two things the fishermen were doing before Jesus called them."],
    ["1 minute · Think", "What does their response suggest about following Jesus?"],
    ["1 minute · Respond", "Write one question you would like to explore tomorrow."]
  ] : resources[kind].prompts;
  const mapping = kind === "mapping" ? `<p>Explore three phrases from Micah 6:8 before mapping the verse.</p>
    <details><summary>Act justly</summary><p>Notice the verb “act”. Whose treatment could change through a decision you make?</p></details>
    <details><summary>Love mercy</summary><p>How does loving mercy go beyond a single generous act?</p></details>
    <details><summary>Walk humbly</summary><p>Who walks with you in the final phrase? Compare this with the offerings in verses 6–7.</p></details>` : "";
  const lesson = studyPages[path].lesson;
  const answers = resources[kind]?.examples[lesson];
  return passage(lesson, escape) + mapping + prompts.map(([title, prompt], index) =>
    `<label><strong>${escape(title)}</strong><span>${escape(prompt)}</span><textarea rows="2" autocomplete="off"></textarea></label>
     ${answers ? sample(answers[index], escape) : ""}`).join("");
}

// Embedded only in the static guide. No form submission, storage or app session.
function activatePractice() {
  const panel = document.querySelector("#practice");
  if (location.hash === "#practice") panel.open = true;
  document.querySelector('.guide-links a[href="#practice"]')?.addEventListener("click", () => {
    panel.open = true;
  });
  const status = panel.querySelector('[role="status"]');
  const words = [...panel.querySelectorAll("[data-word]")];
  const fields = [...panel.querySelectorAll("input, textarea")];
  const card = panel.querySelector(".sample-card");
  function update() {
    status.textContent = "";
    if (card) {
      card.querySelector("strong").textContent = fields[0].value;
      card.querySelector("p").textContent = fields[1].value;
    } else if (panel.querySelector('input[type="checkbox"]')) {
      status.textContent = fields.filter(el => el.checked).length + " of 7 readings complete";
    } else if (!words.length) {
      const done = fields.filter(el => el.value.trim()).length;
      status.textContent = done === fields.length ? "Study complete. Compare your notes with the worked example below." : done + " of " + fields.length + " responses";
    }
  }
  panel.addEventListener("input", update);
  panel.addEventListener("click", event => {
    switch (event.target.dataset.action) {
      case "reset":
        fields.forEach(el => {
          el.value = el.defaultValue;
          if (el.type === "checkbox") el.checked = false;
        });
        panel.querySelectorAll(".sample-answer").forEach(el => { el.open = false; });
        update();
        fields[0].focus();
        break;
      case "check": {
        const correct = words.filter(el => el.value.trim().toLowerCase() === el.dataset.word).length;
        status.textContent = correct === words.length ? "Both correct. Try reciting the whole verse." : correct + " of 2 correct. Try again or use a hint.";
        break;
      }
      case "hint":
        status.textContent = words.map(el => el.dataset.word[0] + "… (" + el.dataset.word.length + " letters)").join(" · ");
        break;
      case "reveal":
        words.forEach(el => { el.value = el.dataset.word; });
        status.textContent = "Answers shown. Select Try again to start over.";
        break;
      case "print":
        document.body.classList.add("printing-card");
        window.print();
        break;
    }
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("printing-card"));
  update();
}

export function publicPractice(path, escape) {
  const directory = path === "/printable-bible-study-worksheets";
  const kind = aliases[path] || Object.keys(resources).find(key => resources[key].path === path);
  if (!directory && !kind) return "";
  const item = resources[kind];
  const names = { cards: "Make a memory card", tracker: "Explore seven days of readings", beginner: "Try a five-minute study", recall: "Fill in the missing words" };
  const heading = directory ? "Free printable library" : names[kind] || `Try ${item.title} online`;
  const content = directory ? `<div class="paper-grid">${Object.entries(resources).map(([key, data]) => handout(key, data, true)).join("")}</div>` :
    `${item ? handout(kind, item, false) : ""}
    <details id="practice" ${item ? "" : "open"}><summary>${heading}</summary>
      ${item ? `<p class="exercise-instructions">${escape(kind === "cards" ? "Choose a complete thought from your reading. After printing, cover the verse, recite it and check the wording against your Bible." : item.instructions)}</p>` : ""}
      <p class="practice-note">${item?.prompts || item?.days ? "Try your answer before opening the example. " : ""}Refreshing clears your work.</p>
      ${exercise(kind, path, escape)}
      <div role="status"></div><button type="button" data-action="reset">${kind === "recall" ? "Try again" : "Reset exercise"}</button>
    </details><script>(${activatePractice.toString()})();</script>`;
  return `<section class="practice-panel" aria-label="Free resources">
    ${directory ? '<h2 id="printables">Free printable library</h2>' : ""}
    <div class="eyebrow">${directory || item ? "Fillable PDF · A4 · " : ""}No account required</div>${content}</section>`;
}
