import { parseBsbPassageReference } from "./biblePassage";
import { BIBLE_CHAPTER_COUNTS, displayBibleBookName } from "./bibleLibrary";
import { bibleBooks } from "./bibleBooks";

// These are reading suggestions. A book can contain several literary forms.
type Guide = Record<
  "read" | "focus" | "observe" | "meaning" | "apply" | "prayer" | "caution",
  string
>;
export const genreGuides = {
  Narrative: {
    read: "Picture the opening scene. Who wants something, what stands in the way, and what has changed by the last line?",
    focus:
      "Choose a line of dialogue or an action that changes the scene. Read the reaction that follows it.",
    observe:
      "Follow one person through the scene. Which words or actions does the narrator repeat, and who responds differently?",
    meaning:
      "Compare what the characters expect with what happens. How does the narrator or God’s own speech help you judge their choices?",
    apply:
      "Which response does the story commend or expose? Think of a similar choice you face and where your circumstances differ.",
    prayer:
      "Recall one action of God in the scene. What can you thank Him for or ask Him to help you trust?",
    caution:
      "A faithful person can make a poor choice. Check how the story evaluates an action before treating it as an example.",
  },
  Poetry: {
    read: "Read aloud in pairs of lines. Where does the singer’s mood change, or the person being addressed shift?",
    focus:
      "Choose an image and read the line beside it. Listen for the words that deepen or challenge your first impression.",
    observe:
      "Set two neighbouring lines alongside each other. What does the second repeat, add or reverse?",
    meaning:
      "Picture the image in its setting. Which quality does the next line bring out, and how does it express the speaker’s trust or distress?",
    apply:
      "Which part of this poem gives words to something you face? Consider how its movement could shape an honest response today.",
    prayer:
      "Borrow a phrase of praise, grief or longing. Speak to God about what you can honestly echo and what still feels difficult.",
    caution:
      "An image can express real trust without promising freedom from danger. Let the surrounding lines set its limits.",
  },
  Letters: {
    read: "Read back to the issue the writer is addressing. Follow the thought through to the reason, appeal or encouragement that follows.",
    focus:
      "Choose a phrase and keep its reason or condition beside it. Who does a word like “you” or “we” include here?",
    observe:
      "Find a connecting word such as “for”, “but” or “therefore”. Which two thoughts does it join, and in what order?",
    meaning:
      "How does the writer’s reasoning address the recipients’ situation? Explain how the claim supports the appeal or reassurance.",
    apply:
      "If the appeal addresses a whole church, what could you do together? Name a present situation where the writer’s reason still applies.",
    prayer:
      "Turn the writer’s concern for the recipients into a request for your community. Include the reason the writer gives.",
    caution:
      "A promise or instruction may address particular people in a specific situation. Check the recipients and conditions before applying it more widely.",
  },
  Wisdom: {
    read: "Listen for the speaker and the problem under discussion. Is this a short saying, a sustained argument or one voice in a debate?",
    focus:
      "Keep both halves of a comparison together. In a dialogue, check whose words you are choosing and how the next speaker answers.",
    observe:
      "Trace the choices, consequences or puzzling exceptions named here. What contrast or repeated question stands out?",
    meaning:
      "What pattern of life is being described or questioned? How does the wider discussion qualify the speaker’s claim?",
    apply:
      "Where would this counsel be wise today? Name a circumstance that calls for discernment before you offer it to someone else.",
    prayer:
      "Ask God for wisdom about a particular choice, or bring Him a question the passage leaves unresolved.",
    caution:
      "Proverbs often describe usual outcomes. Job’s friends show the harm of using general principles to explain another person’s suffering.",
  },
  Law: {
    read: "Find the covenant setting. Who receives this instruction, when does it apply, and what situation does it address?",
    focus:
      "Keep the instruction together with its conditions. Look nearby for a reason, a remembered act of God or a person being protected.",
    observe:
      "Identify who must act, what is required or forbidden, and any exceptions. Which words explain why?",
    meaning:
      "How would this instruction shape Israel’s worship or life together? Look for a stated purpose and distinguish it from a possible inference.",
    apply:
      "Trace how Scripture develops this command, including Christ’s teaching and fulfilment. What faithful response follows in your setting?",
    prayer:
      "Consider the purpose of the instruction. Ask God to shape your worship or treatment of others in light of what it reveals.",
    caution:
      "First establish the command’s place in Israel’s covenant. A modern practice needs a reasoned connection to that setting.",
  },
  Prophecy: {
    read: "Look for names, places and events that locate the message. Who is addressed and what situation calls for a word from God?",
    focus:
      "Choose a warning or hope with its audience in view. Include any condition, time marker or invitation to return.",
    observe:
      "Mark changes of speaker and audience. Which words name a wrong, announce consequences or offer restoration?",
    meaning:
      "What did the message confront or promise for its first hearers? Where does the text itself point beyond their immediate situation?",
    apply:
      "Which attitude or practice comes under scrutiny? Compare it with a specific practice in your community before drawing a parallel.",
    prayer:
      "Answer a particular charge with confession or a promise with hope. Keep the people originally addressed in mind.",
    caution:
      "A message to a particular nation has its own historical setting. Similarities alone cannot identify a modern event as its fulfilment.",
  },
  Apocalyptic: {
    read: "Follow the vision scene by scene. Notice who sees, who explains and what the first hearers were facing.",
    focus:
      "Choose a striking image and read through to any explanation given by the speaker or messenger.",
    observe:
      "List what is seen and what is heard separately. Where does the vision explain a symbol or echo an earlier passage of Scripture?",
    meaning:
      "Begin with an explanation inside the vision. Compare an earlier biblical image in context. What might these details communicate to the first hearers?",
    apply:
      "What does the vision invite its hearers to resist, trust or endure? Identify one way to live faithfully under pressure.",
    prayer:
      "Use a scene of worship or hope to name what you trust God to do, even where the details of the vision remain difficult.",
    caution:
      "Keep the order of scenes distinct from a proposed timetable of events. Leave uncertain symbols open where the text gives little explanation.",
  },
  Parables: {
    read: "Read the exchange that prompted the story. Who is listening to Jesus, and what question or complaint is in the air?",
    focus:
      "Choose a surprising action or a closing question. Reread the opening exchange to hear why it might unsettle the audience.",
    observe:
      "Compare the characters’ choices and their consequences. Where might a listener expect a different ending?",
    meaning:
      "How does the surprise answer the opening question or challenge the listeners? Give particular weight to any explanation Jesus supplies.",
    apply:
      "Which assumption does Jesus challenge in His audience? Identify a comparable attitude and a concrete way to respond.",
    prayer:
      "Bring the story’s challenge to God. Ask for help responding where you recognise resistance in yourself.",
    caution:
      "Jesus sometimes explains individual details. Where He leaves them unexplained, test any proposed symbolism against the story’s main emphasis.",
  },
  Teaching: {
    read: "Identify the listeners and the question or occasion. Follow the teaching from its opening claim through its supporting examples.",
    focus:
      "Choose a claim or command with the reason attached. Read the illustration or contrast around it.",
    observe:
      "Track repeated phrases, contrasts and questions. Where does the speaker move from an example to a direct appeal?",
    meaning:
      "What does the speaker want the listeners to understand? How does the illustration or striking language make that point?",
    apply:
      "What change of heart or conduct does the teaching call for? Name a situation in which that change would be visible.",
    prayer:
      "Use the speaker’s stated reason to guide a request for help living out this teaching.",
    caution:
      "Strong images can press home a serious demand. Consider how the listeners would hear the image before turning it into a rule.",
  },
} satisfies Record<string, Guide>;

export type StudyGenre = keyof typeof genreGuides;
export const genres = Object.keys(genreGuides) as StudyGenre[];

const tasks: Record<string, Record<string, keyof Omit<Guide, "caution">>> = {
  oia: {
    read: "read",
    observe: "observe",
    interpret: "meaning",
    apply: "apply",
  },
  soap: {
    scripture: "focus",
    observation: "observe",
    application: "apply",
    prayer: "prayer",
  },
  inductive: {
    context: "read",
    divide: "observe",
    details: "observe",
    questions: "meaning",
    summarize: "meaning",
    respond: "apply",
  },
  lectio: { read: "focus", meditate: "meaning", pray: "prayer", rest: "focus" },
  read: { read: "read", explore: "meaning", apply: "apply", do: "apply" },
  hear: {
    highlight: "focus",
    explain: "meaning",
    apply: "apply",
    respond: "prayer",
  },
  coma: {
    context: "read",
    observation: "observe",
    meaning: "meaning",
    application: "apply",
  },
};

export function genrePrompt(genre: StudyGenre, method: string, step: string) {
  const guide = genreGuides[genre];
  const task = tasks[method]?.[step] ?? "read";
  if (method === "inductive") {
    if (step === "divide")
      return (
        guide.read + " Mark each shift with a verse number and a short heading."
      );
    if (step === "questions")
      return (
        guide.observe +
        " Turn a detail you cannot yet explain into a “how” or “why” question."
      );
  }
  if (method === "lectio" && step === "rest")
    return (
      "Return quietly to the words you chose. " +
      guide.read +
      " Let the whole passage shape what you carry with you."
    );
  if (method === "read" && step === "do")
    return (
      guide.apply +
      " Decide when you will take the first step and how you will follow up."
    );
  if (method === "hear" && step === "respond")
    return "If you choose to respond in prayer, try this. " + guide.prayer;
  return guide[task];
}

// Only suggest an embedded form when the selection fits inside its bounds.
const sections: Record<string, [number, number, StudyGenre][]> = {
  "Exodus 15": [[1, 21, "Poetry"]],
  "Deuteronomy 32": [[1, 43, "Poetry"]],
  "1 Samuel 2": [[1, 10, "Poetry"]],
  "Luke 1": [
    [46, 55, "Poetry"],
    [67, 79, "Poetry"],
  ],
  "Luke 8": [[4, 15, "Parables"]],
  "Luke 10": [[25, 37, "Parables"]],
  "Luke 12": [[13, 21, "Parables"]],
  "Luke 13": [
    [6, 9, "Parables"],
    [18, 21, "Parables"],
  ],
  "Luke 14": [[7, 24, "Parables"]],
  "Luke 16": [
    [1, 13, "Parables"],
    [19, 31, "Parables"],
  ],
  "Luke 18": [[1, 14, "Parables"]],
  "Luke 19": [[11, 27, "Parables"]],
  "Luke 20": [[9, 19, "Parables"]],
  "Luke 6": [[20, 49, "Teaching"]],
  "Matthew 7": [[24, 27, "Parables"]],
  "Matthew 13": [[1, 52, "Parables"]],
  "Matthew 18": [
    [10, 14, "Parables"],
    [21, 35, "Parables"],
  ],
  "Matthew 20": [[1, 16, "Parables"]],
  "Matthew 21": [[28, 46, "Parables"]],
  "Matthew 22": [[1, 14, "Parables"]],
  "Matthew 25": [[1, 30, "Parables"]],
  "Mark 4": [[1, 34, "Parables"]],
  "Mark 12": [[1, 12, "Parables"]],
  "Acts 2": [[14, 36, "Teaching"]],
  "Acts 17": [[22, 31, "Teaching"]],
  "John 6": [[25, 59, "Teaching"]],
  "Philippians 2": [[6, 11, "Poetry"]],
};

function chapterGenre(book: string, ch: number): StudyGenre {
  switch (book) {
    case "Psalm":
    case "Lamentations":
    case "Song of Solomon":
      return "Poetry";
    case "Job":
      return ch <= 2 ? "Narrative" : "Wisdom";
    case "Proverbs":
    case "Ecclesiastes":
      return "Wisdom";
    case "Daniel":
      return ch <= 6 ? "Narrative" : "Apocalyptic";
    case "Revelation":
      return ch === 2 || ch === 3 ? "Letters" : "Apocalyptic";
    case "Jonah":
      return ch === 2 ? "Poetry" : "Narrative";
    case "Judges":
      return ch === 5 ? "Poetry" : "Narrative";
    case "2 Samuel":
      return ch === 22 ? "Poetry" : "Narrative";
    case "Habakkuk":
      return ch === 3 ? "Poetry" : "Prophecy";
    case "Isaiah":
      return ch >= 36 && ch <= 39 ? "Narrative" : "Prophecy";
    case "Exodus":
      return (ch >= 20 && ch <= 23) || (ch >= 25 && ch <= 31)
        ? "Law"
        : "Narrative";
    case "Leviticus":
      return ch >= 8 && ch <= 10 ? "Narrative" : "Law";
    case "Numbers":
      return [5, 6, 15, 18, 19, 27, 28, 29, 30, 34, 35].includes(ch)
        ? "Law"
        : "Narrative";
    case "Deuteronomy":
      return ch === 32 || ch === 33
        ? "Poetry"
        : ch <= 3 || ch >= 31
          ? "Narrative"
          : "Law";
    case "Luke":
      return ch === 15 ? "Parables" : "Narrative";
    case "Matthew":
      return [5, 6, 7, 10, 18, 23, 24, 25].includes(ch)
        ? "Teaching"
        : ch === 13
          ? "Parables"
          : "Narrative";
    case "John":
      return ch >= 14 && ch <= 16 ? "Teaching" : "Narrative";
  }
  const index = bibleBooks.indexOf(book);
  if (index >= bibleBooks.indexOf("Romans")) return "Letters";
  if (
    index >= bibleBooks.indexOf("Isaiah") &&
    index <= bibleBooks.indexOf("Malachi")
  )
    return "Prophecy";
  return "Narrative";
}

export function suggestGenre(reference: string): StudyGenre | undefined {
  const normalized = reference.replace(/[–—]/g, "-").trim();
  const range = normalized.match(
    /^(.+?\d+)(?::(\d+))?\s*-\s*(\d+)(?::(\d+))?$/,
  );
  const multi = range && !!range[2] === !!range[4];
  const parsed = parseBsbPassageReference(multi ? range[1] : normalized);
  if (!parsed) return;
  const { bookName, chapter, startVerse, endVerse } = parsed;
  const last = multi ? Number(range[3]) : chapter;
  if (
    chapter < 1 ||
    last < chapter ||
    last > BIBLE_CHAPTER_COUNTS[displayBibleBookName(bookName)] ||
    startVerse === 0 ||
    (endVerse !== undefined && endVerse < (startVerse ?? 1))
  )
    return;
  if (startVerse) {
    const section = sections[bookName + " " + chapter]?.find(
      ([from, to]) => startVerse >= from && (endVerse ?? startVerse) <= to,
    );
    if (section) return section[2];
  }
  const suggested = chapterGenre(bookName, chapter);
  for (let i = chapter + 1; i <= last; i++)
    if (chapterGenre(bookName, i) !== suggested) return;
  return suggested;
}
