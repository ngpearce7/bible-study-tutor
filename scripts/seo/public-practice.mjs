import { resources, scriptureExcerpts, studyPages } from "./study-content.mjs";

const aliases = {
  "/bible-study-methods/soap": "soap",
  "/bible-study-methods/inductive": "inductive",
  "/how-to-start-a-bible-reading-plan": "tracker",
  "/bible-study-for-beginners": "beginner",
  "/scripture-memorization-app": "recall",
  "/how-to-memorize-bible-verses": "recall"
};

function handout(key, item, directory, previews) {
  const file = `/downloads/${key}.pdf`;
  return `<article class="handout"${directory ? "" : ' id="handout"'}>
    <a href="${file}" target="_blank" rel="noopener"><picture>${previews[key] ? `<source type="image/webp" srcset="${previews[key]}">` : ""}<img loading="lazy" src="/downloads/${key}.png" width="453" height="640" alt="Preview of ${item.title} (PDF)"></picture></a>
    <div><h3>${item.title}</h3><p>${item.intro}</p>
    <p class="paper-guide">Page 1 · ${item.days ? "Seven guided readings" : "Study " + scriptureExcerpts[studyPages[item.path].lesson].reference}<br>Page 2 · Worked answers<br>Page 3 · ${key === "cards" ? "Six blank cards" : "Reusable blank sheet"}</p>
    <div class="paper-actions"><a class="button" download="bible-study-tutor-${key}.pdf" href="${file}">Download free PDF</a>
    <a href="${file}" target="_blank" rel="noopener">Open to print</a>
    ${directory ? `<a href="${item.path}#practice">Try online</a>` : ""}</div></div>
  </article>`;
}

function passage(key, escape) {
  const { reference, translation, verses, superscription } = scriptureExcerpts[key];
  return `<div class="reading"><strong>${reference} · ${translation}</strong>${superscription ? `<p><em>${escape(superscription)}</em></p>` : ""}<p>${verses.map(v => `<sup>${v.verse}</sup> ${escape(v.text)}`).join(" ")}</p></div>`;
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
    const [reference, verse, words] = path === "/how-to-memorize-bible-verses"
      ? ["Philippians 4:6–7", scriptureExcerpts.prayer.verses.slice(2, 4).map(v => v.text).join(" "), /thanksgiving|guard/g]
      : ["Proverbs 3:5", scriptureExcerpts.trust.verses[0].text, /heart|understanding/g];
    const blanks = verse.replace(words, word =>
      `<input aria-label="Missing word starting with ${word[0]}" data-word="${word}" size="${word.length}" spellcheck="false" autocomplete="off">`);
    return `<strong>${reference} · BSB</strong><p class="recall">${blanks}</p>
      <div class="paper-actions"><button type="button" data-action="check">Check answers</button>
      <button type="button" data-action="hint">Show hint</button><button type="button" data-action="reveal">Reveal answers</button></div>`;
  }
  const lesson = studyPages[path].lesson;
  const study = kind === "beginner" ? {
    context: "Read Mark 1:14–20. Listen for what Jesus announces before He speaks to the fishermen.",
    steps: [
      { title: "1 minute · Read", question: "What news does Jesus announce in verse 15? What two responses does He ask for?",
        answer: "God’s Kingdom is at hand. Jesus calls people to repent and believe the Good News (v. 15)." },
      { title: "2 minutes · Notice", question: "What are the two pairs of brothers doing in verses 16 and 19? How does Jesus use their work to describe His call?",
        answer: "Simon and Andrew cast a net. James and John mend nets. When Jesus speaks of fishing for people (v. 17), He uses work they know to describe a new task He will teach them." },
      { title: "1 minute · Compare", question: "What does each pair leave behind? How does their response illustrate taking the kingdom announcement in verse 15 seriously?",
        answer: "Simon and Andrew leave their nets (v. 18). James and John leave their father in the boat with the hired servants (v. 20). Both pairs immediately change direction to follow the One who announced God’s kingdom. Their actions show what trusting His call looks like in this scene." },
      { title: "1 minute · Respond", question: "A reader says everyone must quit their job to follow Jesus. Who receives the call in verse 17? What does verse 15 ask of the wider audience?",
        answer: "Jesus speaks to Simon and Andrew in verse 17. His public invitation in verse 15 is to repent and believe. I could begin by admitting that I took credit for a colleague’s work and correcting the record." }
    ]
  } : resources[kind].studies[lesson];
  const reading = `<p class="exercise-instructions">${escape(study.context)}</p>` + passage(lesson, escape);
  if (kind === "cards") {
    const practice = study.steps.map(({ title, question, answer }) =>
      `<p><strong>${escape(title)}</strong> ${escape(question)}</p>${sample(answer, escape)}`).join("");
    return reading + practice + `<p>Edit the card below or print it as it is. Cover the words and practise from the reference.</p><label>Reference and translation<input id="ref" maxlength="48" value="Psalm 121:2 · WEB"></label>
      <label>Verse<textarea maxlength="220" rows="4">${escape(scriptureExcerpts.help.verses[1].text)}</textarea></label>
      <div class="sample-card"><strong></strong><p></p></div>
      <button type="button" data-action="print">Print this card</button>`;
  }
  return reading + study.steps.map(({ title, question, answer }) =>
    `<label><strong>${escape(title)}</strong><span>${escape(question)}</span><textarea rows="2" autocomplete="off"></textarea></label>
     ${sample(answer, escape)}`).join("");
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
      status.textContent = done === fields.length ? "Study complete. Compare your notes with the answer under each question." : done + " of " + fields.length + " responses";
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

export function publicPractice(path, escape, previews = {}) {
  const directory = path === "/printable-bible-study-worksheets";
  const kind = aliases[path] || Object.keys(resources).find(key => resources[key].path === path);
  if (!directory && !kind) return "";
  const item = resources[kind];
  const names = { cards: "Make a memory card", tracker: "Explore seven days of readings", beginner: "Try a five-minute study", recall: "Fill in the missing words" };
  const heading = directory ? "Free printable library" : names[kind] || `Try ${item.title} online`;
  const introduction = {
    "/bible-study-methods/soap": "The online exercise uses Psalm 23. The PDF gives you a second SOAP study on Psalm 121.",
    "/bible-study-methods/inductive": 'The online exercise uses Romans 8. The PDF offers a second study on Ephesians 2:8–10. To work on Romans offline, <a href="/how-to-study-romans#book-worksheet">print the Romans 8 study sheet</a>.',
    "/bible-reading-plan-app": "The worked study in Mark is a separate example. Begin the seven-day tracker with its own first reading."
  }[path];
  const content = directory ? `<div class="paper-grid">${Object.entries(resources).map(([key, data]) => handout(key, data, true, previews)).join("")}</div>` :
    `${introduction ? `<p>${introduction}</p>` : ""}${item ? handout(kind, item, false, previews) : ""}
    <details id="practice" ${item ? "" : "open"}><summary>${heading}</summary>
      ${item?.days ? `<p class="exercise-instructions">${escape(item.instructions)}</p>` : ""}
      <p class="practice-note">${kind === "recall" ? "" : "Try your answer before opening the example. "}Refreshing clears your work.</p>
      ${exercise(kind, path, escape)}
      <div role="status"></div><button type="button" data-action="reset">${kind === "recall" ? "Try again" : "Reset exercise"}</button>
    </details><script>(${activatePractice.toString()})();</script>`;
  return `<section class="practice-panel" aria-label="Free resources">
    ${directory ? '<h2 id="printables">Free printable library</h2>' : ""}
    <div class="eyebrow">${directory || item ? "Fillable PDF · A4 · " : ""}No account required</div>${content}</section>`;
}
