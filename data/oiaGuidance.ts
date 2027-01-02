export const oiaExamplePassage = "Mark 1:29-39";
type Guide = {
  title: string;
  lead: string;
  how: [string, string][];
  hint: string;
  chips: string[];
};
type Example = Guide & {
  sample: [string, string][];
  why: string;
  wrong: string;
  better: string;
  reason: string;
  goal: string;
};
export const oiaLessons: Record<string, { general: Guide; mark: Example }> = {
  read: {
    general: {
      title: "How does the passage unfold?",
      lead: "Read the whole passage once for the flow. Read it again more slowly, pausing where the speaker, scene or thought changes.",
      how: [
        [
          "Get your bearings",
          "Who is speaking, and to whom? In a story, picture the setting. In a poem or letter, listen for the voice behind the words.",
        ],
        [
          "Listen for a change",
          "Compare the opening and closing lines. Where does a new idea, image or action first appear? If you’re reading one verse, look at the lines on either side.",
        ],
        [
          "Carry a question",
          "Which words surprised you or made you pause? Keep one question in mind as you move to Observe.",
        ],
      ],
      hint: "Read the first line aloud. Now read the last one. What stayed the same? What changed?",
      chips: ["The passage begins…", "By the end…", "I wonder why…"],
    },
    mark: {
      title: "Where does the scene change?",
      lead: "Read the whole passage once to follow the story. On your second reading, slow down where the time, place or speaker changes.",
      how: [
        [
          "Follow the people",
          "Who is with Jesus in the house? Who arrives later? Picture the difference between those two moments.",
        ],
        [
          "Listen for a change",
          "Read the opening words of verses 32 and 35 aloud. How much time passes? Where is Jesus when the new day begins?",
        ],
        [
          "Hold a question",
          "Listen to Simon and his companions, then to Jesus. What surprises you about His reply? Carry that question into Observe.",
        ],
      ],
      sample: [
        [
          "29–31",
          "In the house, Jesus helps Simon’s mother-in-law to her feet.",
        ],
        ["32–34", "After sunset, the whole town gathers at the door."],
        [
          "35–37",
          "Before daylight, Jesus goes out to pray. Simon and his companions find Him.",
        ],
        [
          "38–39",
          "Jesus speaks about other towns. Mark then takes us across Galilee.",
        ],
      ],
      why: "The movement from a crowded doorway to a solitary place makes me pause. When the others find Jesus, will He go back with them?",
      wrong:
        "I’ll read verse 35 on its own because I want to learn about prayer.",
      better:
        "Read verses 32–39 together first. What happened the evening before Jesus prayed? What did He do afterwards?",
      reason:
        "The surrounding scene gives you a question to investigate before drawing a lesson from one verse.",
      hint: "Start with the doorway in verse 33. Picture the crowd. Now read verse 35 and picture the solitary place. What changed?",
      goal: "Try retelling what you read in your own words. No writing is needed. If it helps, finish one of these thoughts aloud.",
      chips: ["The scene begins…", "By morning…", "I wonder why…"],
    },
  },
  observe: {
    general: {
      title: "What do you notice in this passage?",
      lead: "Choose one detail another reader could find in the text. A good observation tells us who did or said something and where to find it.",
      how: [
        [
          "Start with one detail",
          "Choose one line. Who speaks or acts? Write the action or image in a few words and add the verse number.",
        ],
        [
          "Compare two lines",
          "Look for a repeated word, a contrast or a change of speaker. What is different the second time? In poetry, notice how the next line echoes or develops the first.",
        ],
        [
          "Check your wording",
          "Could another reader point to the words you used? If you’ve explained someone’s motives, check whether the passage gives them. Save possible explanations for Interpret.",
        ],
      ],
      hint: "Pick one verse and finish “In this verse, I see…” with a person, action or image. Add the verse number. That’s your first observation.",
      chips: [
        "In verse …, I notice…",
        "The wording changes when…",
        "Both lines mention…",
      ],
    },
    mark: {
      title: "What do you notice in this passage?",
      lead: "Choose one detail another reader could find in the text. A good observation tells us who did or said something and where to find it.",
      how: [
        [
          "Start with one action",
          "In verse 35, find the person and the verbs. What does Jesus do? Which words tell you when and where?",
        ],
        [
          "Compare the speakers",
          "Read verses 37 and 38 side by side. What do Simon and his companions report? What does Jesus propose?",
        ],
        [
          "Check the next verse",
          "Compare the plan in verse 38 with the actions in verse 39. Which activity appears in both?",
        ],
      ],
      sample: [
        [
          "35",
          "While it is still dark, Jesus goes to a solitary place to pray.",
        ],
        [
          "37",
          "Simon and his companions tell Jesus that everyone is looking for Him.",
        ],
        [
          "38",
          "Jesus proposes going to neighbouring towns and gives a reason for going.",
        ],
        [
          "39",
          "Jesus preaches in synagogues throughout Galilee and drives out demons.",
        ],
      ],
      why: "You can check each line against a verse. The contrast between what the others report and what Jesus proposes gives us something to explore in Interpret.",
      wrong: "Jesus was overwhelmed by the crowd and needed time away.",
      better:
        "Jesus went to a solitary place to pray while it was still dark (v. 35).",
      reason:
        "Mark tells us where Jesus went and what He went to do. He does not tell us how Jesus felt about the crowd.",
      hint: "Read verse 35. Where does Jesus go, and what does He go there to do? Write those two details together.",
      goal: "Start with one detail and its verse number. Aim for three to five observations if the passage allows.",
      chips: [
        "In verse …, Jesus…",
        "The speakers change when…",
        "Verses … and … both mention…",
      ],
    },
  },
  interpret: {
    general: {
      title: "What do these details mean together?",
      lead: "Return to two observations that belong together. Explain how one helps you understand the other. Give the words that support your reading.",
      how: [
        [
          "Return to your observations",
          "Choose two details that seem connected. What question does the first raise? How might the second help answer it?",
        ],
        [
          "Look for a reason",
          "Words such as “because” or “so that” can explain a claim or purpose. In a poem, ask how the next image develops the thought. In a story, listen to what the people say about their actions.",
        ],
        [
          "Test your explanation",
          "Read the surrounding lines again. Would your explanation make sense to the original audience? Name the words that support it and leave room for what remains uncertain.",
        ],
      ],
      hint: "Try “I think the writer wants us to understand … because verse … says …” If two explanations seem possible, note what supports each.",
      chips: [
        "These details suggest…",
        "Verse … helps explain…",
        "I’m less certain about…",
      ],
    },
    mark: {
      title: "Why does Jesus want to go elsewhere?",
      lead: "Return to two observations that belong together. Explain how one helps you understand the other. Give the words that support your reading.",
      how: [
        [
          "Bring back the question",
          "Look at the report in verse 37. What might you expect Jesus to do next? Keep that expectation separate from what Mark records.",
        ],
        [
          "Find the reason",
          "Read verse 38 again. Which words tell you why Jesus wants to travel? Compare His reason with what happens next.",
        ],
        [
          "Test your explanation",
          "Does verse 39 show Jesus doing what He said? Check verses 29–34 too. Would your reading leave room for His care for the sick?",
        ],
      ],
      sample: [
        [
          "37–38",
          "Although people are looking for Jesus, He wants to take His preaching to other towns. He gives that purpose as the reason for going.",
        ],
        [
          "34, 39",
          "His ministry extends beyond the people gathered at one door. As He travels, Mark describes both preaching and driving out demons.",
        ],
      ],
      why: "The first sentence draws on Jesus’ own explanation. The wider conclusion about the reach of His ministry comes from comparing the scenes.",
      wrong:
        "During prayer, Jesus received new instructions to leave the town.",
      better:
        "Jesus prays in verse 35 and later explains why He wants to travel in verse 38. Mark leaves the content of the prayer unreported.",
      reason:
        "The order of two events can raise a good question. It cannot by itself establish that one caused the other.",
      hint: "Read only Jesus’ reply in verse 38. Finish the sentence “Jesus wants to go to the other towns so that…” Now check your answer against verse 39.",
      goal: "Explain the main point in one or two sentences. Include a verse and show how it supports your conclusion.",
      chips: [
        "Jesus gives this reason…",
        "Verse … helps explain…",
        "I’m less certain about…",
      ],
    },
  },
  apply: {
    general: {
      title: "How might you respond to what you’ve learned?",
      lead: "Begin with your interpretation. Ask what it gives you reason to trust, pray about or do. A response can be small and specific.",
      how: [
        [
          "Name the truth",
          "Revisit your interpretation. What does the passage show about God, people or faithful living? Say it in your own words.",
        ],
        [
          "Consider your situation",
          "Who was originally addressed? If you’re reading a story, distinguish what happened from what readers are asked to do. Where might the same truth matter in your life?",
        ],
        [
          "Choose a fitting response",
          "You might give thanks, seek forgiveness, trust God in uncertainty or act on a command. Choose one response and explain how it follows from the passage.",
        ],
      ],
      hint: "Think of one conversation or decision ahead of you. How could the truth you identified shape your words, your attitude or your prayer?",
      chips: [
        "Because this passage shows…",
        "This changes how I…",
        "When …, I will…",
      ],
    },
    mark: {
      title: "How might you respond to what you’ve learned?",
      lead: "Begin with your interpretation. Ask what it gives you reason to trust, pray about or do. A response can be small and specific.",
      how: [
        [
          "Name the truth",
          "Jesus wants people in other towns to hear His preaching too. Which part of that purpose has caught your attention?",
        ],
        [
          "Consider your situation",
          "Who comes to mind beyond your familiar circle? Think of a person or community you rarely remember in prayer.",
        ],
        [
          "Choose a fitting response",
          "Decide what you can do and when. If you choose prayer, what will you ask God for? Check how your choice follows from verse 38.",
        ],
      ],
      sample: [
        [
          "38–39",
          "Jesus makes room in His ministry for people in other towns. I tend to pray only for people I already know.",
        ],
        [
          "Today",
          "At lunch I’ll pray for the people of a neighbouring town to hear the good news about Jesus, and for those sharing it there.",
        ],
      ],
      why: "The first line explains the connection to the passage. The second gives one possible response. Another reader might choose a different way to support the same purpose.",
      wrong:
        "To follow Jesus faithfully, every Christian must get up before dawn to pray.",
      better:
        "Jesus prayed before dawn on this occasion (v. 35). I could choose a quiet time to pray that fits my responsibilities.",
      reason:
        "Mark describes Jesus’ practice here. He gives no universal rule about the hour of prayer. Ask whether a detail is an example, a command or part of the setting.",
      hint: "Think of one community beyond your own. What could you ask God to do there? Choose a moment today to pray for it.",
      goal: "Connect one truth from the passage to a response you can make. Include a time or situation if that helps.",
      chips: ["Because Jesus…", "This changes how I…", "When …, I will…"],
    },
  },
};
