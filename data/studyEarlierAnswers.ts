import type { StudyStep } from "./methods";

export type StudyResponse = {
  stepId: string;
  stepTitle: string;
  answer: string;
};

export function earlierStudyAnswers(
  steps: StudyStep[],
  responses: StudyResponse[],
  current: number,
) {
  if (!steps[current]) return [];
  return responses.slice(0, current).filter(({ stepId, answer }, index) => {
    const step = steps[index];
    if (step.id !== stepId || step.responseType !== "text") return false;
    // Empty editor paragraphs and list items can still contain markup.
    return !!answer
      .replace(
        /<\/?(?:p|br|div|span|em|strong|b|i|u|ul|ol|li|mark|blockquote)\b[^>]*>/gi,
        "",
      )
      .replace(/&nbsp;|&#160;|&#xa0;|[\s\u200B-\u200D\uFEFF]/gi, "");
  });
}

// The lookup uses step IDs only. Never interpolate a private answer into a starter.
type Connection = readonly [question: string, starter: string];
const connections: Record<
  string,
  Record<string, Record<string, Connection>>
> = {
  oia: {
    interpret: {
      observe: [
        "Choose one observation. How do the surrounding verses help explain its significance?",
        "The detail that helps me understand this is…",
      ],
    },
    apply: {
      observe: [
        "What does this detail mean in context, and how might that meaning shape a choice?",
        "In context, this detail suggests…",
      ],
      interpret: [
        "Where could you put this understanding into practice? Keep the reason for your response in view.",
        "Because I understand the passage this way, I will…",
      ],
    },
  },
  soap: {
    application: {
      observation: [
        "Which detail helps explain your chosen line? How might that meaning shape a decision you face?",
        "This detail changes how I approach…",
      ],
    },
    prayer: {
      observation: [
        "Which words from your observation could you echo in thanks, confession or a request?",
        "Lord, as I consider these words…",
      ],
      application: [
        "What help would you like to ask God for in the situation you named?",
        "Lord, when that moment comes, help me…",
      ],
    },
  },
  inductive: {
    details: {
      divide: [
        "Look at the boundaries you marked. Which word or action holds a section together or signals a change?",
        "The words that hold this section together are…",
      ],
    },
    questions: {
      divide: [
        "Why might these parts appear in this order? Look for a clue where one part leads into the next.",
        "What connects the opening lines with…",
      ],
      details: [
        "Pick one detail. What question would help explain why it matters here?",
        "Why does the writer draw attention to…",
      ],
    },
    summarize: {
      divide: [
        "Read your headings together. What single thought accounts for the movement of the passage?",
        "The passage moves towards…",
      ],
      details: [
        "Which details support the central point? Try to express their connection in one sentence.",
        "Together these details suggest…",
      ],
      questions: [
        "Which answer has the clearest support? Keep any unresolved question separate from your main claim.",
        "The clearest point the text supports is…",
      ],
    },
    respond: {
      divide: [
        "Follow your outline to its conclusion. What response fits the whole passage?",
        "Reading the whole passage leads me to…",
      ],
      details: [
        "How does this detail support the main thought, and what might change in light of it?",
        "This part of the passage gives me reason to…",
      ],
      questions: [
        "What can you act on with confidence while leaving room for further study?",
        "While I keep exploring this question, I can…",
      ],
      summarize: [
        "Reread your summary. Which part gives a reason for the response you want to make?",
        "In light of that main point, I can…",
      ],
    },
  },
  lectio: {
    pray: {
      meditate: [
        "Return to the words you lingered over. What would you like to say to God about them?",
        "Lord, these words bring to mind…",
      ],
    },
    rest: {
      meditate: [
        "Which words from the passage would you like to return to quietly? You can leave the page blank.",
        "The words I want to carry with me are…",
      ],
      pray: [
        "Is there something from your prayer you want to leave with God? Silence is welcome here.",
        "I entrust to God…",
      ],
    },
  },
  read: {
    apply: {
      explore: [
        "Where does the point you explored meet a habit or attitude in your life?",
        "I see this most clearly in my habit of…",
      ],
    },
    do: {
      explore: [
        "Which action would express the point you explored? Choose a time to try it.",
        "One way I can put this into practice today is…",
      ],
      apply: [
        "Picture the situation you named. What will you do first when it happens again?",
        "The next time this happens, I will…",
      ],
    },
  },
  hear: {
    apply: {
      explain: [
        "Where does the meaning of your chosen phrase speak to a real need or decision?",
        "This meaning matters to me when…",
      ],
    },
    respond: {
      explain: [
        "What prayer or action would stay close to the meaning you explained?",
        "In response to these words, I want to…",
      ],
      apply: [
        "Bring the need you named into prayer or choose one practical response. What would that sound or look like?",
        "In that situation, my response could be…",
      ],
    },
  },
  coma: {
    observation: {
      context: [
        "With the setting in mind, which words identify who speaks, who acts and who listens?",
        "The words addressed to the listeners are…",
      ],
    },
    meaning: {
      context: [
        "How might the setting shape what the first hearers understood? Distinguish stated facts from possibilities.",
        "The setting helps explain why…",
      ],
      observation: [
        "Which details belong together? What would their connection have meant for the first hearers?",
        "The connection between these details suggests…",
      ],
    },
    application: {
      context: [
        "How does our situation differ from the original setting? What principle still carries across?",
        "One difference to keep in mind is…",
      ],
      observation: [
        "What does this detail mean in its setting? Consider how that meaning could guide you or your group.",
        "This detail matters for us because…",
      ],
      meaning: [
        "What personal or shared response follows from this meaning? You can describe it without naming anyone.",
        "One way we could live this out is…",
      ],
    },
  },
};

export function studyConnection(
  methodId: string,
  earlierId: string,
  currentId: string,
): Connection | undefined {
  return connections[methodId]?.[currentId]?.[earlierId];
}
