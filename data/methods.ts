export type StudyStep = {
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
      examplePassage: "Mark 1:29-39",
      exampleFocus: "Mark 1:35-39",
      exampleQuestion: "What do Simon and his companions tell Jesus in verse 37? How does His reply in verses 38–39 redirect the scene?"
    },
    steps: [
      {
        id: "read",
        title: "Read Slowly",
        action: "Read the whole thought, then look closely at the details.",
        prompt: "Read the surrounding paragraph or scene. On the second reading, notice who speaks, what happens and where the emphasis changes.",
        checklist: ["Read the whole passage once", "Read it again looking for details", "Notice one phrase, action, or contrast that seems important"],
        output: "No writing yet. Choose Next when you have read and noticed details.",
        example: "Follow the changes of time and place from Simon and Andrew’s house to the solitary place and then to the towns of Galilee.",
        responseType: "none",
        nextLabel: "I noticed details"
      },
      {
        id: "observe",
        title: "Observe",
        action: "Write what you see in the passage.",
        prompt: "What can another reader check in these verses? Record the words or actions and their verse numbers before explaining them.",
        checklist: ["Identify significant words or phrases", "Name who is speaking or acting", "Notice commands, promises, contrasts, emotions, or images"],
        output: "Write 3–5 observations with verse references where possible.",
        example: "I notice the town gathers at the door that evening (32–34). I notice Jesus goes out to pray before daylight (35). I notice Simon and his companions report that everyone is looking for Jesus (36–37). I notice Jesus goes on to preach elsewhere (38–39).",
        responseType: "text"
      },
      {
        id: "interpret",
        title: "Interpret",
        action: "Write the main meaning of the passage.",
        prompt: "How do the details fit together? Support your reading with a verse. Distinguish what the author states from what you infer.",
        checklist: ["Use at least one observation as evidence", "Say what this shows about God, people, faith, sin, wisdom, or obedience", "Avoid application until the next step"],
        output: "Write 1–2 sentences with a supporting verse.",
        example: "Jesus has cared for people in this town. His reply in verse 38 shows that His mission includes preaching in other towns even while people here are looking for Him.",
        responseType: "text"
      },
      {
        id: "apply",
        title: "Apply",
        action: "Choose one specific response for today.",
        prompt: "What fitting response follows from that meaning? When reading a story, consider whether it describes an event or gives a command.",
        checklist: ["Name the real situation where this matters", "Choose one response you can actually do", "Make it specific to the next 24 hours"],
        output: "Name one response you can make today.",
        example: "Today I will pray about two competing demands on my time and consider which responsibility I may be neglecting.",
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
        action: "Read slowly and choose the verse or phrase you will carry into SOAP.",
        prompt: "Take in the whole passage, then settle on the Scripture line, verse, or phrase you want to observe, apply, and pray through.",
        checklist: ["Read the passage from beginning to end", "Choose one verse or phrase to focus on", "Keep the chosen phrase connected to the surrounding passage"],
        output: "No writing yet. Choose Next when you have chosen your Scripture focus.",
        example: "Read all six verses. Notice how the shepherd image in verse 1 develops in verses 2–4 and how the scene changes to a table in verse 5.",
        responseType: "none",
        nextLabel: "I chose a focus"
      },
      {
        id: "observation",
        title: "Observation",
        action: "Write your observations about the selected verse or passage.",
        prompt: "Describe what is happening in the Scripture. Stay with what the text says before thinking about your life.",
        checklist: ["What words or phrases stand out?", "Who is acting, speaking, receiving, or responding?", "Is there a promise, command, warning, prayer, image, or contrast?"],
        output: "Write 2–4 observations with details from the passage.",
        example: "David describes the LORD leading and restoring him (2–3). In the valley he addresses the LORD directly and takes courage from His presence (4). The LORD sets a table for David in front of David’s enemies (5).",
        responseType: "text"
      },
      {
        id: "application",
        title: "Application",
        action: "Explain the point of the passage, then apply it.",
        prompt: "What do your observations show when read together? Explain how that meaning shapes a specific choice or concern today.",
        checklist: ["Name one real-life situation", "Connect your response to a detail in the passage", "Choose a response that is concrete and doable"],
        output: "Write 1–3 sentences connecting meaning and response.",
        example: "For David, lacking nothing (1) includes the LORD’s presence in the valley (4) and His hospitality amid enemies (5). Before tomorrow’s difficult conversation I can ask for His guidance without assuming that the conversation will go well.",
        responseType: "text"
      },
      {
        id: "prayer",
        title: "Prayer",
        action: "Write a prayer based on the passage and your application.",
        prompt: "Speak directly to God. Use your observations and application as the content of your prayer.",
        checklist: ["Thank God for something shown in the passage", "Ask for help with your application", "Be honest and specific"],
        output: "Write a short prayer of 2–5 sentences.",
        example: "Lord, thank You for staying with Your people in danger. Guide my words tomorrow and help me trust Your presence even if the conversation is hard.",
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
        action: "Read the passage and identify its basic setting.",
        prompt: "Who writes or speaks, and to whom? Look at the previous and following paragraphs. Where does this passage fit in the argument, poem or story?",
        checklist: ["Read the whole passage carefully", "Identify the speaker, audience, or main person", "Notice whether this is story, poetry, teaching, law, prophecy, or letter"],
        output: "No writing yet. Choose Next when you are oriented.",
        example: "In his letter to the Romans, Paul moves from a cry for rescue (7:24) to thanks through Jesus Christ (7:25). Follow the connection to 8:1 and the contrast between flesh and Spirit that continues in 8:5–11.",
        responseType: "none",
        nextLabel: "I am oriented"
      },
      {
        id: "divide",
        title: "Divide the Passage",
        action: "Break the passage into smaller sections.",
        prompt: "Find where the idea, scene, speaker, command, or image changes.",
        checklist: ["Create 2–4 sections", "Give each section a short label", "Include verse numbers when possible"],
        output: "Give each section a verse range and a brief label for its main idea.",
        example: "Verse 1 gives the verdict. Verse 2 explains freedom through the Spirit. Verse 3 describes what God did through His Son. Verse 4 gives the purpose.",
        responseType: "text"
      },
      {
        id: "details",
        title: "Mark Key Details",
        action: "List the details that carry the meaning.",
        prompt: "Look for repeated words, strong verbs, commands, promises, contrasts, images, and changes in tone.",
        checklist: ["Look for repeated words or images", "Trace connections such as reasons, contrasts or results", "Identify one detail that seems central"],
        output: "Write a short list of key details and why they matter.",
        example: "Paul pairs no condemnation for those in Christ (1) with God condemning sin in the flesh (3). Freedom through the Spirit explains the verdict (2). Verse 4 gives the purpose of God’s action.",
        responseType: "text"
      },
      {
        id: "questions",
        title: "Ask Questions",
        action: "Ask questions raised by the passage.",
        prompt: "Ask how the parts fit together. Which verses support each answer? Where evidence is limited, say what remains uncertain.",
        checklist: ["Ask at least two questions", "Include one “why” or “how” question", "Write a first-pass answer for each"],
        output: "Write 2 questions and a short answer for each.",
        example: "Who receives the verdict, and what is condemned? Those in Christ face no condemnation (1). God condemned sin in the flesh (3). How did God do what the law could not? The flesh weakened the law, so God sent His own Son as an offering for sin (3).",
        responseType: "text"
      },
      {
        id: "summarize",
        title: "Summarize",
        action: "Write the main point of the passage.",
        prompt: "Use your sections, key details, and questions to explain the passage in plain language.",
        checklist: ["Name the main subject", "Name the main action or claim", "Use “because” or “therefore” if helpful"],
        output: "Write a one- or two-sentence summary of what the passage teaches.",
        example: "Those in Christ face no condemnation because the law of the Spirit of life in Christ has freed them from the law of sin and death (1–2). God dealt with sin through His Son so that the law’s righteous requirement might be fulfilled in us, whom Paul describes as walking according to the Spirit (3–4).",
        responseType: "text"
      },
      {
        id: "respond",
        title: "Respond",
        action: "Choose a response that grows from the passage’s main point.",
        prompt: "Keep the passage’s original meaning distinct from your present response. Then name one fitting act of trust, obedience, repentance, prayer, encouragement, or further study.",
        checklist: ["Begin from your summary, not an isolated phrase", "Name the present situation where the passage matters", "Choose a response that fits what the passage actually teaches"],
        output: "Write 1–2 sentences connecting your summary to one response.",
        example: "Because my assurance rests in Christ, I will acknowledge the wrong I did today and seek to put it right. Making amends does not earn that verdict.",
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
        action: "Read the whole passage prayerfully, then notice a phrase.",
        prompt: "Read slowly. Notice who is speaking and what comes before and after the phrase that draws your attention.",
        checklist: ["Read slowly and prayerfully", "Pause over the words rather than rushing", "Notice one word or phrase that stands out"],
        output: "No writing yet. Choose Next when you have read and noticed one phrase.",
        example: "Read the three verses slowly. Notice the image of a weaned child in verse 2 and the change from addressing the LORD to addressing Israel.",
        responseType: "none",
        nextLabel: "I noticed a phrase"
      },
      {
        id: "meditate",
        title: "Meditate",
        action: "Stay with the phrase that stood out.",
        prompt: "How do the surrounding lines shape the phrase? Then name your response honestly. A feeling alone cannot establish what God is saying.",
        checklist: ["Identify the phrase or image", "Connect it to the surrounding verses", "Describe your response"],
        output: "Write 2–4 sentences about the image and your response.",
        example: "The psalmist pictures his quieted soul as a weaned child with its mother (2). Between his rejection of pride (1) and his call for Israel to hope in the LORD (3), the image suggests humble trust. I recognise my impulse to master matters beyond me.",
        responseType: "text"
      },
      {
        id: "pray",
        title: "Pray",
        action: "Turn the phrase into prayer.",
        prompt: "Bring your response to God in light of what the passage teaches. You can pray honestly about questions that remain.",
        checklist: ["Address God directly", "Use plain honest words", "Ask God for help in responding to the passage"],
        output: "Write a short prayer.",
        example: "Lord, humble me where I insist on understanding everything. Help me place my hope in You alongside Your people.",
        responseType: "text"
      },
      {
        id: "rest",
        title: "Rest",
        action: "Receive one truth to carry with you.",
        prompt: "Be quiet before God. Recall one truth from the passage, even if you do not feel settled.",
        checklist: ["Keep it to one sentence", "Make it memorable", "Check it against the passage"],
        output: "Write one sentence to carry through the day.",
        example: "I can hope in the LORD even when I cannot explain everything.",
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
        action: "Read the passage and name its main movement.",
        prompt: "Read for the whole thought. Notice where the passage begins, where it moves, and whether a word, phrase, command, promise, warning, or image seems important.",
        checklist: ["Read the passage for the whole thought", "Notice one word or phrase that stands out", "Name the main movement of the passage"],
        output: "No writing yet. Choose Next when you can name the basic flow.",
        example: "Follow James from listening and receiving the word (19–21) to doing it (22–25). Notice the examples of speech and practical care in verses 26–27.",
        responseType: "none",
        nextLabel: "I see the flow"
      },
      {
        id: "explore",
        title: "Explore",
        action: "Explore what stands out and why it matters.",
        prompt: "Which detail explains the main point? Look for a reason, contrast or illustration nearby and explain how it helps.",
        checklist: ["Identify a key word, phrase or image", "Explain what is happening around it", "Name what it reveals about God, people, wisdom, or faith"],
        output: "Write 2–4 sentences explaining a detail in context.",
        example: "James compares hearing without doing to looking in a mirror and immediately forgetting one’s appearance (23–24). The other person keeps looking into the law of freedom and acts on it (25). Verse 26 shows how uncontrolled speech can expose self-deception.",
        responseType: "text"
      },
      {
        id: "apply",
        title: "Apply",
        action: "Connect the passage to one real area of life.",
        prompt: "Ask where this passage touches your thoughts, choices, relationships, habits, or fears today.",
        checklist: ["Name one real situation", "Say what the passage invites you to believe or change", "Keep it personal and specific"],
        output: "Describe one situation in 1–3 sentences.",
        example: "I often agree that I should listen patiently (19), yet I interrupt people when they question my decisions.",
        responseType: "text"
      },
      {
        id: "do",
        title: "Do",
        action: "Choose one concrete response.",
        prompt: "What will you actually do, when and for whom? Show how that action follows from the passage.",
        checklist: ["Choose one action", "Make it doable today", "Use plain concrete language"],
        output: "Name the action and when you will take it.",
        example: "Today, when my colleague raises a concern, I will let them finish and ask a clarifying question before defending myself.",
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
        action: "Choose one word or phrase from the passage.",
        prompt: "Read the whole paragraph or poem first. Choose a phrase and notice its role in the sentence or image.",
        checklist: ["Read the passage slowly", "Choose one phrase", "Notice why it drew your attention"],
        output: "No writing yet. Choose Next when you have chosen a phrase.",
        example: "I would highlight the clause in verse 4 about the LORD being with David. It explains why David can face danger.",
        responseType: "none",
        nextLabel: "I chose a phrase"
      },
      {
        id: "explain",
        title: "Explain",
        action: "Explain the phrase in your own words.",
        prompt: "Use the surrounding passage to explain what the phrase means. Keep it simple and grounded.",
        checklist: ["Identify the phrase", "Explain it in plain language", "Use one clue from the passage"],
        output: "Explain the phrase in 2–3 sentences using a nearby clue.",
        example: "David speaks about the LORD in verses 1–3 and speaks directly to Him in verse 4. David grounds his courage in the Shepherd’s presence in the valley. The rod and staff reinforce the picture of His care.",
        responseType: "text"
      },
      {
        id: "apply",
        title: "Apply",
        action: "Apply the phrase to your current life.",
        prompt: "Ask how this phrase speaks to your day, relationships, decisions, fears, habits, or hopes.",
        checklist: ["Name one real area of life", "Say what the phrase challenges or comforts", "Make the application specific"],
        output: "Connect the phrase to your life in 1–3 sentences.",
        example: "As I wait for tomorrow’s appointment, I can bring my fear to the LORD without assuming that faith requires me to feel calm.",
        responseType: "text"
      },
      {
        id: "respond",
        title: "Respond",
        action: "Respond to God in prayer or obedience.",
        prompt: "Turn your application into a short prayer, confession, thanksgiving, or action.",
        checklist: ["Address God honestly", "Name the help you need", "Choose one response if action is needed"],
        output: "Write a short response to God.",
        example: "Lord, as I wait for the result, help me remember that You are with me. Give me courage to take the next step.",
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
        action: "Notice where the passage sits and what is happening around it.",
        prompt: "Who speaks or writes, to whom and in what situation? Read the surrounding section. Separate what it tells you from what you can only guess.",
        checklist: ["Read the selected passage", "Identify the kind of writing", "Notice the nearby theme or situation"],
        output: "Describe the setting in 1–2 sentences.",
        example: "In his letter to the Philippians, Paul urges Euodia and Syntyche to agree in the Lord and asks a fellow worker to help them (2–3). He then calls the community to rejoice and show gentleness, reminding them that the Lord is near (4–5).",
        responseType: "text"
      },
      {
        id: "observation",
        title: "Observation",
        action: "List what the passage says.",
        prompt: "Who does what? Look for contrasts and connecting words. Where instructions and promises appear together, identify each separately.",
        checklist: ["List repeated or important words", "Notice commands or promises", "Identify contrasts or causes"],
        output: "Write 3–5 observations.",
        example: "Paul contrasts anxiety with bringing requests to God (6). Thanksgiving accompanies the requests (6). God’s peace guards hearts and minds in Christ Jesus (7). Paul then turns to thought and practice (8–9).",
        responseType: "text"
      },
      {
        id: "meaning",
        title: "Meaning",
        action: "Summarize what the passage teaches.",
        prompt: "What did the author communicate to the original audience? Use a detail from the text and avoid adding promises the passage does not make.",
        checklist: ["Use at least one observation", "Name the main claim or invitation", "Keep it tied to the passage"],
        output: "State the main point in 1–2 sentences.",
        example: "Paul directs believers to bring their concerns to God with thanksgiving. God’s peace will guard their hearts and minds in Christ Jesus (7), even if their situation remains unresolved.",
        responseType: "text"
      },
      {
        id: "application",
        title: "Application",
        action: "Choose a wise response.",
        prompt: "Name one response grounded in that meaning. In a group, leave personal disclosure optional.",
        checklist: ["Name the situation", "Choose one response", "Make it concrete for today or this week"],
        output: "Name one response and explain how it follows from the text.",
        example: "Because Paul connects prayer with thanksgiving and calls for gentleness, I will thank God for the person I am meeting tonight, ask for wisdom and speak gently.",
        responseType: "text"
      }
    ]
  }
];
