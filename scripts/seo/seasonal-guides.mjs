import { build } from "esbuild";

// Bundle only the public, built-in material. No account data or API calls at build time.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { seasonalReadingPlans } from "./data/seasonalReadingPlans";
      export { seasonalPlanIds } from "./data/seasons";
      export { memorySeasons } from "./data/seasonalMemory";`
  },
  bundle: true, format: "esm", platform: "node", write: false
});
const { seasonalReadingPlans, seasonalPlanIds, memorySeasons } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

export const seasonalGuides = {
  "/advent-bible-study": {
    lesson: "advent", book: "/how-to-study-luke",
    theme: "Zechariah’s song",
    intro: "At John’s birth, his father begins by praising God for a promise to David. When Zechariah turns to his own son in verse 76, what part will John play in the fulfilment of God’s promises?",
    description: "Study Zechariah’s song in Luke 1:67–79. Trace God’s promises to David and Abraham with seven Advent readings and four memory passages.",
    before: ["Luke 1:31–33", "Whose throne will Jesus receive?"],
    after: ["Luke 3:1–6", "How does John prepare the way?"],
    title: "Follow the change of address",
    question: "How does John’s role differ from that of the King promised to Mary?",
    practice: "Write Jesus and John in separate columns. Under each name record the title and task given in Luke 1:31–33 and 1:76–77.",
    answer: "Jesus is the Son of the Most High who will reign over Jacob’s house. John is a prophet of the Most High who will prepare the Lord’s way. The shared title for God makes the difference between Son and prophet especially clear."
  },
  "/christmas-bible-study": {
    lesson: "christmas", book: "/how-to-study-luke",
    theme: "The shepherds and the sign",
    intro: "A child lying in a manger is a sign the shepherds can recognise. What have they already heard about Him that they could never discover simply by looking?",
    description: "Read Luke 2:8–20 with the shepherds. Explore the angel’s message and the sign in Bethlehem with a seven-day Christmas Bible study and memory verses.",
    before: ["Luke 2:1–7", "Why is the family in Bethlehem?"],
    after: ["Luke 2:21–35", "What does Simeon say about this child?"],
    title: "Retell the news in two sentences",
    question: "How do verses 11 and 12 each help the shepherds tell others about Jesus?",
    practice: "Write one sentence about the news they heard and one about what they found. Check both against verses 16–17.",
    answer: "The angel announced that the Saviour, Christ the Lord, had been born in David’s city. In Bethlehem the shepherds found the Baby lying in the manger, just as the angel had described."
  },
  "/holy-week-bible-study": {
    lesson: "holyWeek", book: "/how-to-study-mark",
    theme: "The centurion at the cross",
    intro: "The mockers ask to see Jesus come down from the cross. A centurion watches Him die. Read the two scenes together and ask what Mark reveals about Jesus through them.",
    description: "Follow Jesus from His entry into Jerusalem to His burial in seven Holy Week readings. Study the cry from the cross and the centurion’s words in Mark 15.",
    before: ["Mark 15:29–32", "What would the mockers like to see?"],
    after: ["Mark 15:42–47", "Who confirms the death and who sees the burial?"],
    title: "Compare two verdicts at the cross",
    question: "What would count as evidence for the mockers, and what prompts the centurion to speak?",
    practice: "Read Mark 15:31–32 alongside verse 39. Write down what the mockers ask to see and what the centurion actually sees.",
    answer: "The chief priests and scribes ask for a public escape from the cross before they will believe. The centurion sees how Jesus dies and calls Him the Son of God. The scene overturns the assumption that saving Himself would prove His identity."
  },
  "/easter-bible-study": {
    lesson: "easter", book: "/how-to-study-the-gospel-of-john",
    theme: "Thomas and the risen Jesus",
    intro: "Thomas can see the risen Jesus standing before him. What does John offer readers who were never in that room? Follow the story into the closing lines of John 20.",
    description: "Explore Thomas’s encounter with the risen Jesus in John 20:24–31. Follow seven Easter readings from the empty tomb to Paul’s teaching on resurrection.",
    before: ["John 20:19–23", "What did the other disciples see?"],
    after: ["John 21:1–14", "How does John link this meal to earlier appearances?"],
    title: "Trace the testimony to the reader",
    question: "How does John expect readers to believe without seeing Jesus as Thomas did?",
    practice: "Underline the blessing in verse 29. Circle the verbs in verses 30–31 that describe what Jesus did, what John wrote and what the reader may receive.",
    answer: "Jesus performed signs in the disciples’ presence. John selected and recorded signs for readers who were absent. His stated purpose connects believing that Jesus is the Christ, the Son of God, with life in His name."
  }
};

export function seasonalPage(path, guide, reference) {
  const memory = memorySeasons[guide.lesson];
  const plan = seasonalReadingPlans.find(p => p.id === seasonalPlanIds[guide.lesson]);
  const heading = memory.label + " Bible study";
  return {
    path, file: path.slice(1) + ".html", heading, title: heading + " | " + guide.theme,
    intro: guide.intro, description: guide.description, sections: [],
    primaryLabel: "Study " + reference + " in the app",
    primaryHref: "/?tab=study&method=oia&passage=" + encodeURIComponent(reference),
    related: [guide.book, ...Object.keys(seasonalGuides).filter(other => other !== path)],
    extraBlocks: [
      {
        type: "previews", title: "Seven-day reading plan",
        intro: "Read each passage in your Bible and give verse numbers to support your answer. " + plan.rhythm,
        items: plan.days.map(d => [`Day ${d.day} · ${d.reference}`, d.context + "\n\n" + d.observationQuestion])
      },
      {
        type: "previews", title: "Memory passages",
        intro: "Choose one passage to learn. Read the surrounding verses first, then say the shorter selection from memory and check it against your Bible.",
        items: memory.readings.map(r => [r.reference, `Read ${r.passage}. ${r.context}\n\n${r.question}`])
      }
    ]
  };
}
