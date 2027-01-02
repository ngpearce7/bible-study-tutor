import type { LessonCopy, Guide, Example } from "./lessons/types";
import { soapLessons } from "./lessons/soap";
import { inductiveLessons } from "./lessons/inductive";
import { lectioLessons } from "./lessons/lectio";
import { readLessons } from "./lessons/read";
import { hearLessons } from "./lessons/hear";
import { comaLessons } from "./lessons/coma";
import { oiaExamplePassage, oiaLessons } from "./oiaGuidance";

type Lesson = {
  general: Guide;
  guided: Example;
};

export type StudyStep = {
  lesson: Lesson;
  id: string;
  title: string;
  action: string;
  prompt: string;
  checklist: string[];
  output: string;
  example: string;
  responseType: "none" | "text";
  nextLabel?: string;
};

export type StudyMethod = {
  id: string;
  short: string;
  name: string;
  tone: string;
  description: string;
  labels?: string[];
  detail?: {
    purpose: string;
    bestFor: string[];
    duration: string;
    watchFor: string;
    examplePassage: string;
    exampleFocus: string;
    exampleQuestion: string;
  };
  steps: StudyStep[];
};

function stepCopy(lesson: Lesson) {
  const { general, guided } = lesson;
  return {
    lesson,
    action: general.title,
    prompt: general.lead,
    checklist: general.how.map(([heading]) => heading),
    output: guided.goal,
    example: guided.sample.map(([ref, text]) => ref === "Today" ? text : `(${ref}) ${text}`).join(" "),
  };
}

function oiaStepCopy(id: string) {
  const { general, mark } = oiaLessons[id];
  return stepCopy({ general, guided: mark });
}

function lessonCopy(copy: LessonCopy, lead: string) {
  return stepCopy({
    general: {
      title: copy.title, lead, hint: copy.hint, chips: copy.chips,
      how: copy.how.map(({ heading, personal }) => [heading, personal]),
    },
    guided: {
      title: copy.question, lead, hint: copy.focusHint, chips: copy.focusChips,
      how: copy.how.map(({ heading, guided }) => [heading, guided]),
      sample: copy.sample, why: copy.why, goal: copy.goal,
      wrong: copy.wrong, better: copy.better, reason: copy.reason,
    },
  });
}

export const methods: StudyMethod[] = [
  {
    id: "oia",
    short: "OIA",
    name: "Observation, Interpretation, Application",
    tone: "Best starting point",
    description: "Read carefully, notice what is there, understand the meaning, then choose one response.",
    labels: ["Beginner", "Balanced", "Daily study"],
    detail: {
      purpose: "OIA builds a dependable habit: notice what the passage says, explain its meaning from the text and context, and only then choose a fitting response.",
      bestFor: ["Beginners", "Daily Bible study", "Small groups", "Readers learning to separate observation from application"],
      duration: "15–25 minutes",
      watchFor: "Distinguish what the narrator reports from what you infer. Mark tells us why Jesus goes to other towns, but does not record His prayer or prescribe a morning routine.",
      examplePassage: oiaExamplePassage,
      exampleFocus: "Mark 1:35-39",
      exampleQuestion: "What do Simon and his companions tell Jesus in verse 37? How does His reply in verses 38–39 redirect the scene?"
    },
    steps: [
      {
        id: "read",
        title: "Read Slowly",
        ...oiaStepCopy("read"),
        responseType: "none",
        nextLabel: "I noticed details"
      },
      {
        id: "observe",
        title: "Observe",
        ...oiaStepCopy("observe"),
        responseType: "text"
      },
      {
        id: "interpret",
        title: "Interpret",
        ...oiaStepCopy("interpret"),
        responseType: "text"
      },
      {
        id: "apply",
        title: "Apply",
        ...oiaStepCopy("apply"),
        responseType: "text"
      }
    ]
  },
  {
    id: "soap",
    short: "SOAP",
    name: "Scripture, Observation, Application, Prayer",
    tone: "Devotional rhythm",
    description: "Read the Scripture, observe what it says, apply it personally, then pray it back to God.",
    labels: ["Devotional", "Prayer", "Journal"],
    detail: {
      purpose: "SOAP is a short devotional rhythm that keeps personal response anchored in Scripture: choose the text, observe it, apply it, and pray from it.",
      bestFor: ["Daily devotions", "Prayer journaling", "Beginners", "Short passages"],
      duration: "10–20 minutes",
      watchFor: "Read the whole poem before applying one line. The Shepherd’s care in this psalm includes His presence in danger. It does not guarantee that we will get everything we desire.",
      examplePassage: "Psalm 23:1-6",
      exampleFocus: "Psalm 23:1",
      exampleQuestion: "How can David speak of lacking nothing when he still faces danger and enemies?"
    },
    steps: [
      {
        id: "scripture",
        title: "Read Scripture",
        ...lessonCopy(soapLessons.scripture, "Choose a line you can understand in the light of its neighbours. You’ll return to it as you observe, apply and pray."),
        responseType: "none",
        nextLabel: "I chose a focus"
      },
      {
        id: "observation",
        title: "Observation",
        ...lessonCopy(soapLessons.observation, "Describe what is happening in the Scripture. Stay with what the text says before thinking about your life."),
        responseType: "text"
      },
      {
        id: "application",
        title: "Application",
        ...lessonCopy(soapLessons.application, "What do your observations show when read together? Explain how that meaning shapes a specific choice or concern today."),
        responseType: "text"
      },
      {
        id: "prayer",
        title: "Prayer",
        ...lessonCopy(soapLessons.prayer, "Speak directly to God. Use your observations and application as the content of your prayer."),
        responseType: "text"
      }
    ]
  },
  {
    id: "inductive",
    short: "IND",
    name: "Inductive Study",
    tone: "Deeper investigation",
    description: "Read closely, map the passage, ask questions, summarize what the text teaches, then choose a grounded response.",
    labels: ["Deep study", "Analytical", "Teaching prep"],
    detail: {
      purpose: "Inductive Study slows down interpretation by tracing context, structure, details, and questions before stating the main point and responding.",
      bestFor: ["Deeper study", "Teaching preparation", "Longer passages", "Readers who enjoy careful investigation"],
      duration: "30–45 minutes",
      watchFor: "Follow Paul’s reasons and purpose before drawing a conclusion. He grounds the verdict in Christ. Walking according to the Spirit is not a way to earn that verdict.",
      examplePassage: "Romans 8:1-4",
      exampleFocus: "Romans 8:1-4",
      exampleQuestion: "How do verses 2–3 explain the verdict in verse 1, and what purpose does verse 4 give for God’s action?"
    },
    steps: [
      {
        id: "context",
        title: "Read for Context",
        ...lessonCopy(inductiveLessons.context, "Who writes or speaks, and to whom? Look at the previous and following paragraphs. Where does this passage fit in the argument, poem or story?"),
        responseType: "none",
        nextLabel: "I am oriented"
      },
      {
        id: "divide",
        title: "Divide the Passage",
        ...lessonCopy(inductiveLessons.divide, "Think of a heading as a signpost. It should help another reader follow the thought from one part to the next."),
        responseType: "text"
      },
      {
        id: "details",
        title: "Mark Key Details",
        ...lessonCopy(inductiveLessons.details, "A detail matters when it helps you explain how the parts fit together. Start with a word that occurs in more than one section."),
        responseType: "text"
      },
      {
        id: "questions",
        title: "Ask Questions",
        ...lessonCopy(inductiveLessons.questions, "Ask how the parts fit together. Which verses support each answer? Where evidence is limited, say what remains uncertain."),
        responseType: "text"
      },
      {
        id: "summarize",
        title: "Summarize",
        ...lessonCopy(inductiveLessons.summarize, "Use your sections, key details, and questions to explain the passage in plain language."),
        responseType: "text"
      },
      {
        id: "respond",
        title: "Respond",
        ...lessonCopy(inductiveLessons.respond, "Keep the passage’s original meaning distinct from your present response. Then name one fitting act of trust, obedience, repentance, prayer, encouragement, or further study."),
        responseType: "text"
      }
    ]
  },
  {
    id: "lectio",
    short: "LECT",
    name: "Lectio Divina",
    tone: "Prayerful listening",
    description: "Read slowly, meditate on one phrase, pray honestly, then rest with one truth.",
    labels: ["Prayerful", "Reflective", "Slow reading"],
    detail: {
      purpose: "Lectio Divina offers a slow, prayerful way to receive Scripture through reading, meditation, prayer, and quiet rest before God.",
      bestFor: ["Prayerful reading", "Contemplative reflection", "Psalms and Gospel passages", "People who need to slow down"],
      duration: "10–20 minutes",
      watchFor: "A feeling can be an honest response without being a message from God. Check your reflection against the whole passage. You can respond faithfully even if you still feel unsettled.",
      examplePassage: "Psalm 131:1-3",
      exampleFocus: "Psalm 131:2",
      exampleQuestion: "How do the rejection of pride in verse 1 and the call to Israel in verse 3 help explain the image of the child in verse 2?"
    },
    steps: [
      {
        id: "read",
        title: "Read",
        ...lessonCopy(lectioLessons.read, "Read slowly. Notice who is speaking and what comes before and after the phrase that draws your attention."),
        responseType: "none",
        nextLabel: "I noticed a phrase"
      },
      {
        id: "meditate",
        title: "Meditate",
        ...lessonCopy(lectioLessons.meditate, "How do the surrounding lines shape the phrase? Then name your response honestly. A feeling alone cannot establish what God is saying."),
        responseType: "text"
      },
      {
        id: "pray",
        title: "Pray",
        ...lessonCopy(lectioLessons.pray, "Bring your response to God in light of what the passage teaches. You can pray honestly about questions that remain."),
        responseType: "text"
      },
      {
        id: "rest",
        title: "Rest",
        ...lessonCopy(lectioLessons.rest, "Be quiet before God. Recall one truth from the passage, even if you do not feel settled."),
        responseType: "text"
      }
    ]
  },
  {
    id: "read",
    short: "READ",
    name: "Read, Explore, Apply, Do",
    tone: "Simple daily study",
    description: "A clear four-step rhythm for reading a passage, exploring what stands out, applying one truth, and choosing one next action.",
    labels: ["Beginner", "Practical", "Quick study"],
    detail: {
      purpose: "READ is designed for people who want a simple, memorable path through Scripture without feeling like they need specialist study skills. It keeps the study practical while still slowing the reader down enough to notice the text.",
      bestFor: ["Beginners", "Daily quiet time", "Short passages", "People who want one clear action step"],
      duration: "10–15 minutes",
      watchFor: "Trace the connection between receiving the word (21) and acting on it (22). James gives examples of obedience. Completing a task does not earn salvation.",
      examplePassage: "James 1:19-27",
      exampleFocus: "James 1:22-25",
      exampleQuestion: "What distinguishes the two people in verses 23–25? How might that difference be heard in a conversation?"
    },
    steps: [
      {
        id: "read",
        title: "Read",
        ...lessonCopy(readLessons.read, "Follow an idea from the first lines to the last. Notice how the writer develops it before choosing a detail to explore."),
        responseType: "none",
        nextLabel: "I see the flow"
      },
      {
        id: "explore",
        title: "Explore",
        ...lessonCopy(readLessons.explore, "Which detail explains the main point? Look for a reason, contrast or illustration nearby and explain how it helps."),
        responseType: "text"
      },
      {
        id: "apply",
        title: "Apply",
        ...lessonCopy(readLessons.apply, "Look for a moment when what you believe and what you usually do pull in different directions."),
        responseType: "text"
      },
      {
        id: "do",
        title: "Do",
        ...lessonCopy(readLessons.do, "What will you actually do, when and for whom? Show how that action follows from the passage."),
        responseType: "text"
      }
    ]
  },
  {
    id: "hear",
    short: "HEAR",
    name: "Highlight, Explain, Apply, Respond",
    tone: "Reflective and personal",
    description: "A devotional method that helps users highlight a key phrase, explain it in their own words, apply it personally, and respond to God.",
    labels: ["Reflective", "Highlighting", "Devotional"],
    detail: {
      purpose: "HEAR helps you explain a phrase in its setting and connect its meaning to a personal response.",
      bestFor: ["Devotional reading", "Journaling", "Prayerful reflection", "Users who like highlighting text"],
      duration: "10–20 minutes",
      watchFor: "Explain the highlighted words in their sentence before describing your feelings. David’s reason for courage is the Shepherd’s presence, even as he walks through danger.",
      examplePassage: "Psalm 23:1-6",
      exampleFocus: "Psalm 23:4",
      exampleQuestion: "What reason does David give for courage in verse 4? How does the way he addresses the LORD change?"
    },
    steps: [
      {
        id: "highlight",
        title: "Highlight",
        ...lessonCopy(hearLessons.highlight, "A useful highlight keeps enough of the sentence to show how the words fit together. Read the whole paragraph or poem first."),
        responseType: "none",
        nextLabel: "I chose a phrase"
      },
      {
        id: "explain",
        title: "Explain",
        ...lessonCopy(hearLessons.explain, "Use the surrounding passage to explain what the phrase means. Keep it simple and grounded."),
        responseType: "text"
      },
      {
        id: "apply",
        title: "Apply",
        ...lessonCopy(hearLessons.apply, "Ask how this phrase speaks to your day, relationships, decisions, fears, habits, or hopes."),
        responseType: "text"
      },
      {
        id: "respond",
        title: "Respond",
        ...lessonCopy(hearLessons.respond, "Turn your application into a short prayer, confession, thanksgiving, or action."),
        responseType: "text"
      }
    ]
  },
  {
    id: "coma",
    short: "COMA",
    name: "Context, Observation, Meaning, Application",
    tone: "Structured study",
    description: "A steady method for reading a passage in context, observing details, finding the main meaning, and applying it wisely.",
    labels: ["Structured", "Group friendly", "Meaning"],
    detail: {
      purpose: "COMA starts with the original setting, then traces what the passage says and means before asking how to respond. In a group, identify the instruction and promise together. Leave personal sharing optional.",
      bestFor: ["Small groups", "Teaching preparation", "Letters and teaching passages", "Users ready for a little more structure"],
      duration: "20–30 minutes",
      watchFor: "Distinguish the setting from an assumed cause. Paul mentions a disagreement, but he does not say it explains all the anxiety he addresses. Avoid promising immediate relief or a particular outcome.",
      examplePassage: "Philippians 4:2-9",
      exampleFocus: "Philippians 4:6-7",
      exampleQuestion: "What does Paul ask the congregation to do in verse 6, and what does he say God’s peace will do in verse 7?"
    },
    steps: [
      {
        id: "context",
        title: "Context",
        ...lessonCopy(comaLessons.context, "Who speaks or writes, to whom and in what situation? Read the surrounding section. Separate what it tells you from what you can only guess."),
        responseType: "text"
      },
      {
        id: "observation",
        title: "Observation",
        ...lessonCopy(comaLessons.observation, "List what you can point to in the text. Pay special attention to who gives an instruction and who makes a promise."),
        responseType: "text"
      },
      {
        id: "meaning",
        title: "Meaning",
        ...lessonCopy(comaLessons.meaning, "What did the author communicate to the original audience? Use a detail from the text and avoid adding promises the passage does not make."),
        responseType: "text"
      },
      {
        id: "application",
        title: "Application",
        ...lessonCopy(comaLessons.application, "Name one response grounded in that meaning. In a group, leave personal disclosure optional."),
        responseType: "text"
      }
    ]
  }
];
