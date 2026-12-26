export const helpTopics = [
  "Getting started", "Bible", "Study", "Editor", "Plans", "Memory", "Journal",
  "Account", "Community", "Resources & printing", "Seasons", "Troubleshooting"
] as const;

export type HelpTopic = typeof helpTopics[number];
export type HelpGuide = {
  topic: HelpTopic;
  title: string;
  steps: string[];
  target: "home" | "bible" | "study" | "methods" | "plans" | "memory" | "journal" | "account" | "accountability" | "resources";
  keywords?: string;
  popular?: boolean;
  fix?: boolean;
  preview?: "bible" | "study" | "memory" | "journal";
};

export const helpGuides: HelpGuide[] = [
  {
    topic: "Editor", title: "How do I insert Scripture into my notes?", target: "study", popular: true, fix: true,
    keywords: "insert scripture bible verses popup pop up missing quote reference text",
    steps: [
      "In a Study answer, type Psalm 1:1 or a range like John 3:16-17. Pause with the cursor just after the last digit.",
      "Choose Insert to add the passage in your selected translation. Choose × to keep just the reference.",
      "No prompt? Open the editor gear, untick “Disable scripture insert popup” and choose Save. On a phone, expand Editing tools to find the gear."
    ]
  },
  {
    topic: "Journal", title: "Where are my saved studies and notes?", target: "journal", popular: true, fix: true, preview: "journal",
    keywords: "lost missing draft find older notes go entries reflections meditation encouragement pinned",
    steps: [
      "Open Journal and clear any filters. Search for the passage or a phrase you wrote. Use Filter to narrow the list to studies, drafts or another type of entry.",
      "Know when you wrote it? Try Calendar. Remember the passage? Use Scripture to browse by book and chapter.",
      "If you chose Note in Bible, return to the passage and look for the note icon. A verse note and a bookmark are saved separately."
    ]
  },
  {
    topic: "Plans", title: "How do I start a reading plan?", target: "plans", popular: true,
    keywords: "choose follow multiple current daily schedule",
    steps: [
      "In Plans, expand a category under Browse plans. Open a plan to compare the number of days, daily reading time and passages.",
      "Choose Follow and confirm the start details. You can follow several plans. Each has its own progress under Active plans.",
      "Choose a day, then Open in Bible to read or Study to explore the passage. Back in Plans, choose Mark complete for that day."
    ]
  },
  {
    topic: "Account", title: "How do I unlock my journal?", target: "account", popular: true, fix: true,
    keywords: "encryption locked password private writing passkey recovery key",
    steps: [
      "Open Account → Privacy & data and find Journal encryption. You can also open Journal to see the unlock prompt.",
      "Use the unlock method offered for your account. If you set up quick unlock on this device, you can use your passkey.",
      "Once unlocked, return to your writing. Keep your recovery key private. Never include it or your password in feedback."
    ]
  },
  {
    topic: "Account", title: "How do I change my Bible translation?", target: "account", popular: true,
    keywords: "version BSB WEB KJV language",
    steps: [
      "In Account, expand App preferences and find Bible translations.",
      "Choose BSB, WEB or KJV. Open Bible to read the passage in your chosen translation. You can also set your light or dark appearance in App preferences."
    ]
  },
  {
    topic: "Getting started", title: "What should I try first?", target: "bible", popular: true,
    keywords: "beginner new first study read home menu",
    steps: [
      "Open Bible and choose Mark 1. Read verses 16–20 and notice whom Jesus calls and how they respond.",
      "Select verse 16, then verse 20 to include the whole passage. Choose Study to work through it one step at a time.",
      "For example, in your observations you might write that Simon and Andrew leave their nets, while James and John leave their father in the boat.",
      "Choose Review study after the final step, then Save study. Look for the finished entry in Journal."
    ]
  },
  {
    topic: "Getting started", title: "How do I find my way around the app?", target: "home",
    keywords: "tabs navigation sidebar menu full help screen tools",
    steps: [
      "Home shows where you can pick up again. Use the sidebar on a larger screen or More on a phone to find other tabs.",
      "Bible is for reading. Plans schedules readings. Methods explains ways to study. Study guides you through a passage, and Journal keeps your saved responses.",
      "Use Memory to practise verses, Resources for guides and worksheets, Community to share privately and Account for preferences.",
      "Choose Help near a task for guidance on that screen. Full help opens this page. In the Study editor, choose Tips for writing shortcuts."
    ]
  },
  {
    topic: "Getting started", title: "How does my daily rhythm work?", target: "home",
    keywords: "streak missed day grace",
    steps: [
      "Check Home to see your pattern of activity. Reading, studying, practising verses, searching, bookmarking, printing worksheets and sharing encouragements can count.",
      "A grace day can bridge a missed day without adding to the active-day count. Another becomes available at least 14 days after the last grace day."
    ]
  },
  {
    topic: "Bible", title: "How do I read a chapter and track my place?", target: "bible", preview: "bible",
    steps: [
      "Choose Old Testament or New Testament, then a book and chapter. For Psalm 23, choose Old Testament, Psalms, then 23.",
      "Use Previous and Next to move between chapters. Choose Mark Chapter Read to record the chapter.",
      "A plan highlight shows that a reading overlaps this chapter. To record a plan day too, use Mark complete on the day in Plans."
    ]
  },
  {
    topic: "Bible", title: "How can I find a verse without its reference?", target: "bible",
    keywords: "search scripture word phrase theme question testament",
    steps: [
      "Expand Search Scripture. Try a phrase you remember, such as good shepherd, or enter a theme or question.",
      "Choose Search. To narrow your results, set a book, Testament or match type. On a phone, open Search criteria to see these options.",
      "Choose Read to see the verse in its chapter, or Study to work through the passage."
    ]
  },
  {
    topic: "Bible", title: "Should I highlight, bookmark or add a note?", target: "bible", fix: true,
    keywords: "select range save passage verse icon",
    steps: [
      "Select one verse in Bible or Study. To include a range, select the last verse too.",
      "Choose Highlight to mark the words visually, Bookmark to return to the passage, or Note to write about it.",
      "A note icon means a note is attached. If you also want the bookmark icon, choose Bookmark separately."
    ]
  },
  {
    topic: "Study", title: "How do I choose a study method?", target: "methods",
    keywords: "SOAP OIA inductive lectio divina READ verse mapping word study",
    steps: [
      "Open Methods to compare the steps. A reading plan tells you what to read each day. A method helps you examine what you read.",
      "Try SOAP for Scripture, Observation, Application and Prayer. Try OIA to focus on Observation, Interpretation and Application.",
      "In Study, choose your passage and method. Read the surrounding verses before deciding what the passage means for you."
    ]
  },
  {
    topic: "Study", title: "How do I finish and save a guided study?", target: "study", preview: "study",
    keywords: "review steps next questions journal coaching",
    steps: [
      "Choose a passage in Study or select verses in Bible and choose Study. Read the instruction above the answer box.",
      "Answer the current question and choose Next. Use Help at a step if you need another prompt.",
      "After the last step, choose Review study. Check your answers, choose Save study and wait for Saved to Journal before leaving."
    ]
  },
  {
    topic: "Editor", title: "How do I change the colour and position of inserted verses?", target: "study",
    keywords: "scripture style formatting bold italic reference front end",
    steps: [
      "Open the gear beside Tips. On a phone, open Editing tools first.",
      "Choose bold, italic and a colour for inserted Scripture. Choose At front or At end to place the reference before or after the passage.",
      "Choose Save, then insert a new verse to see the result."
    ]
  },
  {
    topic: "Editor", title: "How do I format text or undo an edit?", target: "study",
    keywords: "highlight underline bold italic list bullets redo",
    steps: [
      "Select your words. On a phone, expand Editing tools. Choose B for bold, I for italics, U for underline or H to highlight.",
      "On desktop, hold H to choose a highlight colour. To make a list, select several lines and choose the bullet list icon.",
      "In the web editor, the curved left arrow undoes an edit. The right arrow restores it."
    ]
  },
  {
    topic: "Plans", title: "How do I catch up or correct a completed day?", target: "plans", fix: true,
    keywords: "missed overdue dates wrong day progress reading",
    steps: [
      "Find the right plan under Active plans. Select the day and check its passage before changing anything.",
      "If you marked it by mistake, choose Mark incomplete. If you already read it, choose Mark complete.",
      "When you are behind, Catch me up moves the next incomplete reading to today and keeps completed readings. Use this if you want to shift dates rather than skip readings."
    ]
  },
  {
    topic: "Plans", title: "Can I pause a plan and keep my progress?", target: "plans",
    keywords: "restart resume stop unfollow completed plans",
    steps: [
      "For a plan with completed readings, choose Pause plan and confirm. A plan with no completed readings shows Unfollow.",
      "Find the plan again under Browse plans and choose Resume to continue. Starting over begins a new run from day one.",
      "Look under Completed plans for plans you have finished."
    ]
  },
  {
    topic: "Memory", title: "How do I memorise a passage?", target: "memory", preview: "memory",
    keywords: "review due practise practice meditation hints schedule",
    steps: [
      "Select verses in Bible or Study and choose Memory. For a long passage, use Split into collection when offered.",
      "Open Memory → Verses → All Verses. Open a verse and choose Practice or Review now. Read the verse, choose Ready for Step 2, then supply alternate words and finally all the words.",
      "Use Show hints if you get stuck. Choose Finish verse after the last step and set your next review. Choose Meditate to reflect on the passage separately."
    ]
  },
  {
    topic: "Memory", title: "How do I group verses into collections?", target: "memory",
    keywords: "book chapter range bulk review dates",
    steps: [
      "In Memory → Verses, open the three-dot menu and choose New collection. If you have no verses yet, choose Create collection.",
      "For example, keep sections of Psalm 23 together so you can practise a few verses at a time.",
      "Open a collection and use the filter beside search to narrow your verses before changing review dates together."
    ]
  },
  {
    topic: "Memory", title: "Why can’t I find a saved verse?", target: "memory", fix: true,
    keywords: "missing lost browse history archived restore",
    steps: [
      "Choose Verses in Memory. Clear your search and filters, then narrow the list by collection, book, chapter or review status.",
      "Check Archive if the verse is missing. Choose Restore to include it in reviews again. History shows previous practice."
    ]
  },
  {
    topic: "Journal", title: "Why is my writing missing on another device?", target: "account", fix: true,
    keywords: "sync cloud offline lost draft privacy account",
    steps: [
      "Keep the original screen open if a save is pending. Check the save message before refreshing or signing out.",
      "Check that both devices use the same account. A local guest profile on one device does not sign you in on another.",
      "Open Account → Privacy & data and check Writing sync. A draft saved only on one device may still need to be submitted from that device. Unlock the journal if prompted."
    ]
  },
  {
    topic: "Account", title: "Can I use the app without signing in?", target: "account",
    keywords: "guest local profile email confirmation code username create register signup free name",
    steps: [
      "You can start with a local profile. To use your account on other devices, open Account and create a free account with an email address.",
      "Enter the confirmation code sent to your email. If you already have a username account, use your existing sign-in details.",
      "In Account, open Personal details to change the name shown in the app."
    ]
  },
  {
    topic: "Account", title: "What is saved and who can see it?", target: "account",
    keywords: "privacy encryption data delete terms recovery key",
    steps: [
      "Your saved work can include studies, notes, memory verses, bookmarks, reading progress and preferences. Review Writing sync and Journal encryption under Account → Privacy & data.",
      "Posting an insight creates a separate copy for the people you chose. Edit shared copies separately in Community.",
      "Read Privacy and Terms for details. You can request account deletion from Account."
    ]
  },
  {
    topic: "Community", title: "How do I share a study insight privately?", target: "accountability",
    keywords: "encouragement post friends invite circle history edit delete",
    steps: [
      "Sign in and add a friend by code or email, or join an invite-only circle. Choose an accepted friend or circle before posting.",
      "On the Study review screen, open the shareable insight, check the text and recipient, then choose Post insight. You can also write an encouragement in Community.",
      "Use Community history to find, copy, edit or remove an encouragement you posted."
    ]
  },
  {
    topic: "Resources & printing", title: "Where are the worked examples and blank sheets?", target: "resources",
    keywords: "printable worksheets PDF church groups free guides",
    steps: [
      "Open Resources and choose Study by Bible book for a worked passage or Study methods to compare approaches.",
      "Choose Printable worksheets for downloadable sheets. For group discussion, try Small groups and churches."
    ]
  },
  {
    topic: "Resources & printing", title: "How do I print a worksheet for my passage?", target: "bible",
    keywords: "study phone mobile save files",
    steps: [
      "Select verses in Bible and choose Print. In Study, choose Print worksheet for the passage or Print selected worksheet for just the selected verses.",
      "Choose the method and worksheet options. Open the sheet and check the reference before printing.",
      "On a phone, use the browser menu or Share to find Print or Save to Files, depending on your device."
    ]
  },
  {
    topic: "Resources & printing", title: "How do I print memory cards?", target: "memory",
    keywords: "Word download collection pocket large",
    steps: [
      "Open Memory and choose the three-dot menu beside Verses, History and Archive. Choose Print cards.",
      "Select the verses or collection, card size and number of copies.",
      "Download the Word document and open it in Word, Pages or Google Docs to adjust and print. On a phone, check the document’s Share menu for printing options."
    ]
  },
  {
    topic: "Seasons", title: "Where can I find seasonal studies?", target: "resources",
    keywords: "Christmas Advent Easter Holy Week reading plans memory verses",
    steps: [
      "Open Resources → Seasonal studies to explore Advent, Christmas, Holy Week or Easter at any time of year.",
      "Choose the season you want, then look through its readings and memory verses."
    ]
  },
  {
    topic: "Seasons", title: "How do I turn off seasonal artwork or notices?", target: "account",
    keywords: "decorations theme notifications suggestions seasonal preferences",
    steps: [
      "Open Account → App preferences → Seasonal preferences.",
      "Turn off Seasonal themes for the standard Home appearance. Reading suggestions, memory suggestions and Seasonal notifications each have their own switch."
    ]
  },
  {
    topic: "Troubleshooting", title: "How do I make more room for reading or writing?", target: "study",
    keywords: "crowded screen focus mode panels hide mobile",
    steps: [
      "In Study, use Focus mode to give your passage and notes more space. Close panels you are not using.",
      "In Bible, collapse the reader controls after choosing a chapter. On a phone, close Search criteria after setting your filters."
    ]
  }
];

export type HelpFilter = HelpTopic | "Popular" | "All";

function normalise(text: string) {
  return text.toLowerCase().replace(/colour/g, "color").replace(/memorise/g, "memorize")
    .replace(/practise/g, "practice").replace(/(?:sign|log)[ -]?in/g, "login")
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

const index = helpGuides.map(guide => ({
  guide,
  title: normalise(guide.title),
  text: normalise([guide.title, guide.topic, guide.keywords, ...guide.steps].join(" "))
}));
const fillers = new Set("a an the how do i can my did to in on is for why where what are me of im it cant wont".split(" "));

export function findHelpGuides(filter: HelpFilter, query: string) {
  const words = normalise(query).split(" ").filter(Boolean);
  if (!words.length) return helpGuides.filter(guide =>
    filter === "All" || (filter === "Popular" ? guide.popular : guide.topic === filter || (filter === "Troubleshooting" && guide.fix))
  );

  const terms = words.filter(word => !fillers.has(word));
  const required = terms.length ? terms : words;
  return index.filter(item => required.every(word => item.text.includes(word)))
    .map(item => ({ guide: item.guide, score: required.filter(word => item.title.includes(word)).length }))
    .sort((a, b) => b.score - a.score)
    .map(item => item.guide);
}
