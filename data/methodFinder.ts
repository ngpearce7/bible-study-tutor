import { methods } from "./methods";

// Suggestions are ordered by fit. Shorter alternatives keep the same study goal.
export const goals = [
  {
    label: "Understand a passage in context",
    choices: [
      ["oia", "Observe the text, interpret it in context, then apply it."],
      ["coma", "Use the original setting and audience to explain the passage."],
      ["inductive", "Trace how each section supports the main point."],
      ["hear", "Explain a phrase using the surrounding verses."],
      ["read", "Explore one detail in light of the whole passage."],
    ],
  },
  {
    label: "Pray and reflect",
    choices: [
      ["lectio", "Read slowly, reflect on a phrase in context and pray."],
      ["soap", "Turn your observations into a personal prayer."],
      ["hear", "Explain a phrase in context, then respond in prayer."],
    ],
  },
  {
    label: "Study a passage in depth",
    choices: [
      ["inductive", "Trace the structure and test your answers against the text."],
      ["coma", "Test your reading against the setting and argument."],
      ["oia", "Support your interpretation with details from the passage."],
      ["hear", "Study one phrase closely using the surrounding verses."],
      ["read", "Explore a key contrast in the passage."],
    ],
  },
  {
    label: "Prepare for a group discussion",
    choices: [
      ["coma", "Discuss the setting, observations, meaning and response."],
      ["oia", "Share observations before discussing meaning."],
      ["inductive", "Study sections separately, then trace the argument together."],
      ["read", "Discuss the main idea and one way to apply it."],
      ["hear", "Take turns explaining a phrase using nearby verses."],
    ],
  },
  {
    label: "Build a daily study habit",
    choices: [
      ["read", "End each short study with one action for today."],
      ["soap", "Record a verse, observations and a daily prayer."],
      ["hear", "Explain one phrase to carry into your day."],
    ],
  },
  {
    label: "Learn how to study the Bible",
    choices: [
      ["oia", "Practise observation, interpretation and application in order."],
      ["read", "Connect one detail in a short passage to a concrete action."],
      ["soap", "Write a verse, an observation, a response and a prayer."],
    ],
  },
  {
    label: "Reflect on a particular verse",
    choices: [
      ["hear", "Highlight a phrase and explain it in context before applying it."],
      ["soap", "Read the surrounding verses and respond in prayer."],
      ["lectio", "Reflect on a phrase in context and pray."],
    ],
  },
] as const;

export const times = [
  { label: "10 minutes", minutes: 10 },
  { label: "15–20 minutes", minutes: 20 },
  { label: "30 minutes or more", minutes: 30 },
  { label: "No preference", minutes: Infinity },
];

export const experience = [
  { label: "I’m just starting", prefer: ["read", "soap", "oia"] },
  { label: "I’ve used guided studies", prefer: [] as string[] },
  { label: "I’m comfortable studying independently", prefer: ["inductive", "coma", "hear"] },
];

export const questions = [
  { title: "What would you like to do?", options: goals },
  { title: "How much time do you have?", options: times },
  { title: "How familiar are you with Bible study?", options: experience },
];

export function findMethods([goal, time, level]: readonly number[]) {
  if (!goals[goal] || !times[time] || !experience[level]) return [];
  // Use the lower end of each displayed time estimate. Experience can move a
  // close alternative ahead, but never override the time or goal constraints.
  return goals[goal].choices
    .flatMap(([id, reason], rank) => {
      const method = methods.find((item) => item.id === id);
      if (!method?.detail || parseInt(method.detail.duration, 10) > times[time].minutes) return [];
      const score = rank - (experience[level].prefer.includes(id) ? 1.5 : 0);
      return [{ method, reason, score }];
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 2);
}
