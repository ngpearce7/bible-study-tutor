import { methods } from "./methods";

export function buildStudyWritingPrompts(
  methodId: string,
  stepId: string,
  customPrompts: string[] = [],
  guided = false,
) {
  const step = methods
    .find((method) => method.id === methodId)
    ?.steps.find((item) => item.id === stepId);
  const defaults =
    step?.responseType === "text"
      ? (guided ? step.lesson.guided : step.lesson.general).chips
      : [];
  return Array.from(new Set([...defaults, ...customPrompts]));
}

// A cue can change the order of two invitations, never mark an answer right or wrong.
// Neither prompt contains the reader’s words. IDs remain stable when titles change.
type Coaching = readonly [first: string, alternative: string, cue?: RegExp];
const citation = /\b(?:vv?\.?|verses?)\s*\d+|\b\d+:\d+|[“"][^”"\n]+[”"]/i;
const question = /[?？]/;
const coaching: Record<string, Record<string, Coaching>> = {
  oia: {
    observe: [
      "Pick one detail in your note. Which words could another reader find in the passage? You can put the verse number beside them.",
      "Read the lines around a detail you noticed. Who is speaking or acting, and what changes from one line to the next?",
      citation,
    ],
    interpret: [
      "Choose one observation. How does the sentence before or after it support your understanding of the passage?",
      "Which part of your explanation does the text state directly? Where are you drawing an inference, and what supports it?",
      citation,
    ],
    apply: [
      "Picture one situation where this passage matters. What could you say or do differently when it happens?",
      "Look back at Interpret. Which part of the meaning gives you a reason for this response?",
      citation,
    ],
  },
  soap: {
    observation: [
      "Read your chosen line with the one beside it. What does the second line add to the first?",
      "Who speaks or acts in the words you chose? Try describing the action in the order it happens.",
      citation,
    ],
    application: [
      "How does your observation shape the meaning of the line you chose? Think of one decision that meaning could affect.",
      "What is similar between your situation and the setting of the passage? Where might the differences matter?",
      question,
    ],
    prayer: [
      "You can leave your prayer as it is. If it helps, return to one word from your Scripture focus and pray with it.",
      "Is there a concern from Application you would like to bring to God? A few words are enough.",
    ],
  },
  inductive: {
    divide: [
      "Read your passage aloud. Where would a change in speaker, setting or thought give you a reason to pause? A short passage may form one unit.",
      "Try reading just your headings in order. How do the opening and closing lines support your choice of headings?",
      citation,
    ],
    details: [
      "Choose one word or action. What would change in this part of the passage if you left it out?",
      "Compare one detail with another in the same section. Do they reinforce each other, introduce a contrast or explain a change?",
      citation,
    ],
    questions: [
      "Try two questions about one detail. What happens here, and how or why might it matter in this passage?",
      "Take your two questions in turn. Which verses could help answer each one? It is fine to leave a question open when the passage gives only part of the answer.",
      /[?？][^?？]*[?？]/,
    ],
    summarize: [
      "Read your section headings together. How would you explain the thought that holds the passage together to someone hearing it for the first time?",
      "Which words in the passage support your main point? Where could you leave room for a question you could not resolve?",
      question,
    ],
    respond: [
      "Which part of your summary gives you a reason to respond? Think of a moment when that response could take shape.",
      "Compare your summary with the passage again. What can you put into practice while leaving room for further understanding?",
      question,
    ],
  },
  lectio: {
    meditate: [
      "Return to the surrounding verses. How do they shape the meaning of the words you are lingering over?",
      "What do the surrounding verses say, and what do you notice in yourself as you read them? You can name each separately.",
      citation,
    ],
    pray: [
      "You can speak to God in your own words, even if a question remains unanswered. There is no need to lengthen your prayer.",
      "If you wish, read the phrase from Meditate once more. Is there something you would like to thank God for or ask Him about?",
    ],
    rest: [
      "You can pause here in silence. If your attention wanders, gently return to the words you chose.",
      "If it helps, carry a phrase from the passage into your day. You can finish without writing anything more.",
    ],
  },
  read: {
    explore: [
      "Choose one detail and read it in the whole paragraph. What would be harder to understand without that detail?",
      "How does one detail connect the opening thought to what follows? Try explaining that connection in your own words.",
      citation,
    ],
    apply: [
      "Where does the point you explored meet an everyday habit? Recall one moment when you noticed that habit.",
      "What makes this teaching difficult or encouraging in your situation? You can save a plan of action for Do.",
      question,
    ],
    do: [
      "Think of the situation you named in Apply. What is the first thing you could do, and when will the opportunity arise?",
      "What might get in the way? Choose a reminder that connects your next action with the passage.",
      /\b(?:when|before|after|during|next time)\b/i,
    ],
  },
  hear: {
    explain: [
      "Read your highlighted phrase in its sentence. What does it help the reader understand about the words around it?",
      "Try saying the sentence without the phrase. What reason, contrast or assurance would a listener miss?",
      citation,
    ],
    apply: [
      "Where might the meaning you explained meet a real need or choice? You can describe a situation without naming anyone.",
      "What grounds for trust or action does the phrase give you? Which outcomes does it leave open?",
      question,
    ],
    respond: [
      "A prayer or a practical response can stand on its own. Which best expresses what you want to do with the words you chose?",
      "If you wish, return to the need you named in Apply. What could you bring to God or put into practice in that situation?",
    ],
  },
  coma: {
    context: [
      "Read a few lines before and after the passage. What clues identify the speaker, the audience or the occasion?",
      "Which parts of the setting are stated in the text? What would you need more evidence to establish?",
      citation,
    ],
    observation: [
      "Choose one sentence and name who does what. What do you notice when you compare it with the next sentence?",
      "If you see an instruction or a promise, who is asked to act and who gives the assurance? Keep their roles distinct.",
      citation,
    ],
    meaning: [
      "Bring together one clue from Context and one from Observation. How might the first hearers have understood the point?",
      "Which words best support your reading for the original audience? What might go beyond what the passage actually says?",
      citation,
    ],
    application: [
      "How does the meaning for the first hearers guide a personal or shared response today? You can keep identifying details private.",
      "What would this look like in a group with different circumstances? Consider one way to respond together without asking anyone to disclose private experiences.",
      /\b(?:we|our|group|together)\b/i,
    ],
  },
};

export function buildCoachingFeedback(
  methodId: string,
  stepIdOrTitle: string,
  answer: string,
) {
  const value = answer.trim();
  if (!value) return [];
  const method = methods.find((item) => item.id === methodId);
  const key = stepIdOrTitle.trim().toLowerCase();
  const step = method?.steps.find(
    (item) => item.id === key || item.title.toLowerCase() === key,
  );
  if (!step || step.responseType !== "text") return [];
  const prompts = coaching[methodId]?.[step.id];
  if (!prompts) return [step.lesson.general.hint];
  const [first, alternative, cue] = prompts;
  return cue?.test(value) ? [alternative, first] : [first, alternative];
}
