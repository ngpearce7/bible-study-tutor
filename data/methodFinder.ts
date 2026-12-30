import { methods } from "./methods";

// Suggestions are ordered by fit. Shorter alternatives keep the same study goal.
export const goals = [
  {
    label: "Understand a passage in context",
    choices: [
      ["oia", "Separate what you notice from what it means before deciding how to respond."],
      ["coma", "Start with the original audience and setting, then use those clues to explain the passage."],
      ["inductive", "Divide the passage into sections and test how each part supports the main point."],
      ["hear", "Choose one phrase and explain it using a clue from the surrounding verses."],
      ["read", "Read the whole thought, then explore one detail that helps explain it."],
    ],
  },
  {
    label: "Pray and reflect",
    choices: [
      ["lectio", "Read slowly, consider a phrase in its setting, then bring your response to God in prayer."],
      ["soap", "Write what you observe in the passage and use it to shape a personal prayer."],
      ["hear", "Follow one phrase from its meaning in context to a prayer or act of obedience."],
    ],
  },
  {
    label: "Study a passage in depth",
    choices: [
      ["inductive", "Trace the structure, ask questions and check your answers against details in the text."],
      ["coma", "Use the setting and the writer’s argument to test your interpretation."],
      ["oia", "Build an interpretation from observations you can point to in the passage."],
      ["hear", "For a short study, examine one key phrase and use the surrounding lines to explain it."],
      ["read", "Begin with the main movement of the passage and investigate one important contrast."],
    ],
  },
  {
    label: "Prepare for a group discussion",
    choices: [
      [
        "coma",
        "Use the four steps as discussion questions, starting with the setting and ending with a possible response.",
      ],
      ["oia", "Invite everyone to share observations before discussing what the passage means."],
      ["inductive", "Give each person a section to examine, then trace the argument together."],
      ["read", "Ask the group to identify the main idea and suggest one way to put it into practice."],
      [
        "hear",
        "Invite each person to explain a phrase using a nearby verse before discussing possible responses.",
      ],
    ],
  },
  {
    label: "Build a daily study habit",
    choices: [
      ["read", "Follow a short routine that ends with one specific response you can make today."],
      ["soap", "Keep a daily record of a verse, your observations and a prayer you can revisit."],
      ["hear", "Choose one phrase to explain and carry into your day."],
    ],
  },
  {
    label: "Learn how to study the Bible",
    choices: [
      [
        "oia",
        "Practise three basic skills in order. Observe the text, interpret it in context and then apply it.",
      ],
      ["read", "Start with a short passage and practise connecting one detail to a concrete action."],
      ["soap", "Use a simple written sequence to connect a verse with an observation, a response and a prayer."],
    ],
  },
  {
    label: "Reflect on a particular verse",
    choices: [
      [
        "hear",
        "Highlight the phrase that caught your attention and explain it in its setting before applying it.",
      ],
      ["soap", "Write down the verse, notice what the surrounding lines show and respond in prayer."],
      [
        "lectio",
        "Pause over a phrase, consider it in light of the whole passage and make space for quiet prayer.",
      ],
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
