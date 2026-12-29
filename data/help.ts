import type { HelpGuideId } from "./helpGuides";

export type ContextHelp = {
  guideId?: HelpGuideId;
  related?: { id: HelpGuideId; label: string }[];
  title: string;
  icon: string;
  summary: string;
  tips: string[];
};

export type ContextHelpContext = {
  studyPhase?: string;
  studyMethodName?: string;
  studyStepDetails?: { title: string; action: string; prompt: string; checklist: string[]; output: string; responseType: string };
  memoryPracticeLevel?: number;
  memoryPracticeAllCorrect?: boolean;
  planView?: "browse" | "current";
  planTitle?: string;
  studyStep?: number;
  bibleSearchOpen?: boolean;
  bibleSearchResultCount?: number;
  selectedBibleVerseCount?: number;
  memoryView?: string;
  memoryPracticing?: boolean;
  memoryMeditating?: boolean;
  journalView?: string;
  journalFilter?: string;
  communityView?: string;
  signedIn?: boolean;
  accountPrivacyOpen?: boolean;
  journalLocked?: boolean;
  memoryCollectionsHome?: boolean;
  adminProfileSelected?: boolean;
};

export function getContextHelp(tab: string, context: ContextHelpContext = {}): ContextHelp {
  if (tab === "study" && context.studyPhase === "review") {
    return {
      guideId: "guided-study", title: "Study review help",
      icon: "checkmark-circle-outline",
      summary: "You are at the final review stage. This is where your study becomes something useful to keep, revisit, print, or share.",
      tips: ["Read your answers once more before saving.", "Use the shareable insight area for one clear takeaway.", "Choose a friend or circle only if you want to post the insight privately."]
    };
  }

  if (tab === "study" && context.studyPhase === "saved") {
    return { guideId: "saved-studies", title: "Your saved study", icon: "journal-outline", summary: "Your completed study is ready to revisit in Journal.", tips: ["Open Journal to read your saved answers.", "Begin another study when you are ready; you do not need to repeat this one."] };
  }
  if (tab === "study" && context.studyStepDetails) {
    const step = context.studyStepDetails;
    return {
      guideId: "guided-study", title: `${context.studyMethodName || "Study"} · ${step.title}`,
      icon: "book-outline",
      summary: step.action,
      tips: [step.prompt, ...step.checklist, step.responseType === "text" ? `What to write: ${step.output}` : step.output]
    };
  }
  if (tab === "plans") {
    if (context.planView === "current" && context.planTitle) return {
      guideId: "plan-progress", title: "Continue your reading plan", icon: "calendar-outline",
      summary: `Find ${context.planTitle} under Active plans. Choose its next reading or revisit a completed day.`,
      tips: ["Select a day tile to see that day’s passage, then choose Open in Bible or Study.", "Choose Mark complete when you finish. This is separate from marking a Bible chapter read.", "Catch me up moves the next incomplete reading to today while keeping completed progress.", "Pause plan keeps your progress. Starting over begins a new run."]
    };
    return {
      guideId: "start-plan", title: "Choose a reading plan", icon: "calendar-outline",
      summary: context.planView === "current" ? "You do not have a current plan selected. Browse the categories below to choose one." : "Open a category to explore plans by purpose, rather than duration alone.",
      tips: ["Start here offers approachable starting points. Other categories cover books, themes, the Bible’s story, and whole-Bible reading.", "Compare daily reading time as well as the number of days; intensive plans require more time each day.", "Open a plan’s details and preview a day before choosing Follow.", "Create a custom plan if you want to choose your own sequence."]
    };
  }

  if (tab === "bible" && context.selectedBibleVerseCount) {
    return {
      guideId: "verse-actions", title: "Selected verses help",
      icon: "checkbox-outline",
      summary: `${context.selectedBibleVerseCount} verse${context.selectedBibleVerseCount === 1 ? " is" : "s are"} selected. Use the floating action bar to decide what to do with the selection.`,
      tips: [
        "Tap Study to open the selected verses in Guided Study.",
        "Tap Memory to save the selection for review.",
        "Tap Print to make a worksheet for pen-and-paper study.",
        "Use Note for your own comment, or Bookmark when you simply want to return to the passage.",
        "Tap Clear or the close icon when you are finished selecting."
      ]
    };
  }

  if (tab === "bible" && context.bibleSearchOpen) {
    return {
      guideId: "scripture-search", title: "Scripture search help",
      icon: "search-outline",
      summary: context.bibleSearchResultCount
        ? "Search results are grouped by Testament so you can scan the whole Bible without losing your place."
        : "Use Scripture search for exact words, broad matches, themes, or questions.",
      tips: [
        "Use Word for exact whole-word searching.",
        "Use Exact phrase when the order of words matters.",
        "Use Any words or Theme when you want broader results.",
        "Tap Read to open the verse in context, or Study to begin a guided study.",
        "Use Clear when you want the passage view back without search results taking space."
      ]
    };
  }

  if (tab === "memory" && context.memoryMeditating) {
    return {
      guideId: "meditation", title: "Meditation help",
      icon: "sparkles-outline",
      summary: "Meditate mode slows one memory verse down so you can notice, reflect, pray, and carry it with you.",
      tips: ["Keep each response short if that helps you focus.", "Save the meditation to Journal when you want to revisit it.", "Close the focus panel when you are ready to return to Memory."]
    };
  }

  if (tab === "memory" && context.memoryPracticing) {
    if (context.memoryPracticeAllCorrect && context.memoryPracticeLevel === 2) return {
      guideId: "practice", title: "Continue to step 3", icon: "checkmark-circle-outline",
      summary: "All the alternating blanks are correct. You are ready to recall the whole verse.",
      tips: ["Choose Continue to move to step 3.", "Use Repeat if you would like another attempt at this step first."]
    };
    if (context.memoryPracticeAllCorrect && context.memoryPracticeLevel === 3) return {
      guideId: "practice", title: "Finish this verse", icon: "checkmark-circle-outline",
      summary: "Every word is correct. Finish the verse to record this review.",
      tips: ["Use Finish verse beneath the practice area.", "If the keyboard covers the action, dismiss it and scroll to the end.", "When reviewing a queue, the next due verse may open after you finish."]
    };
    const level = context.memoryPracticeLevel || 1;
    return {
      guideId: "practice", title: `Memory · step ${level}`, icon: "create-outline",
      summary: level === 1 ? "Read the verse and its reference slowly before practising recall." : level === 2 ? "Fill the alternating blanks, using the visible words to help you recall the passage." : "Recall every word of the verse, including its reference.",
      tips: level === 1 ? ["Read aloud if helpful and notice how the phrases connect.", "Move to step 2 when you are ready; this reading step has no blanks to fill."] : ["Type into the highlighted blank. A correct answer advances to the next word.", "Use Hint when you need a little more of the answer, or tap a blank to revisit it.", level === 2 ? "Complete the blanks, then choose Continue to move to step 3." : "Complete every blank, then use Finish verse to record your review."]
    };
  }

  if (tab === "memory" && context.memoryView === "browse") {
    return {
      guideId: context.memoryCollectionsHome === false ? "collections" : "practice",
      title: "Memory verses help",
      icon: "albums-outline",
      summary: "Verses opens with All Verses and your optional collections. Due verses are available through the review button or filters.",
      tips: ["Use Review all due verses to start a review session, or open All Verses and choose the Due filter to browse them.", "Create a collection from a saved verse, then use each verse’s options menu to add or remove it. With two or more collections, long press a collection or choose Reorder collections from the … menu beside the add button. Drag the handles, then choose Done to save the order.", "Inside a collection, tap the filter icon beside search for book, chapter, review status, and bulk review dates. Archived verses have their own tab."]
    };
  }

  if (tab === "memory" && context.memoryView === "archive") {
    return {
      guideId: "find-verse", title: "Memory archive help",
      icon: "archive-outline",
      summary: "Archived verses stay saved without scheduled reviews.",
      tips: ["Open a verse and choose Restore to return it to reviews.", "Notes and Memory history stay with an archived verse.", "Use search to find a verse in your archive."]
    };
  }

  if (tab === "memory" && context.memoryView === "history") {
    return {
      guideId: "memory-history", title: "Memory history help",
      icon: "time-outline",
      summary: "History shows your recent memory activity, milestones, and encouragement based on your review activity.",
      tips: ["Use milestones to choose what you want to track.", "Open verse history when you want to see progress for one verse.", "Recent activity shows the newest memory events first."]
    };
  }

  if (tab === "journal" && context.journalView === "calendar") {
    return {
      guideId: "saved-studies", title: "Journal calendar help",
      icon: "calendar-outline",
      summary: "Calendar view helps you return to entries by the day they were created.",
      tips: ["Tap a day to filter the journal.", "Use Clear date to return to all entries.", "Switch back to List when you want the simplest reading view."]
    };
  }

  if (tab === "journal" && context.journalView === "scripture") {
    return {
      guideId: "saved-studies", title: "Journal Scripture help",
      icon: "book-outline",
      summary: "Scripture view groups your journal by Bible book and chapter.",
      tips: ["Open a book to see chapters with saved entries.", "Tap a chapter to filter the journal.", "Use this when you remember the passage but not the date."]
    };
  }

  if (tab === "journal" && context.journalFilter && context.journalFilter !== "all") {
    return {
      guideId: context.journalFilter === "pinned" ? "pin-entry" : "saved-studies",
      title: "Journal filter help",
      icon: "funnel-outline",
      summary: "The Journal filter narrows your saved work without deleting or changing anything.",
      tips: ["Use Pinned for important entries.", "Use Meditation, Studies, Highlights, or Encouragements when you want one kind of entry.", "Clear the filter to return to everything."]
    };
  }

  if (tab === "accountability") {
    const history = context.communityView === "history";
    const connections = context.communityView === "connections";
    return {
      guideId: "community-overview", icon: "people-outline",
      title: history ? "Encouragement history help" : connections ? "Connections help" : "Community help",
      summary: !context.signedIn ? "Save encouragements privately as a guest. Sign in to connect, share and reply."
        : history ? "Filter your activity by audience. Tap your own entry to see its actions."
        : connections ? "Choose Add a friend or Share my code to connect one-to-one. For a group, choose Create a circle or Join a circle."
        : "Open Shared with me for posts. To keep a prayer request, open Prayer requests → Active and choose Add to my prayer list. The Praying reaction on a post is separate.",
      tips: history
        ? ["Each audience has its own reactions and replies. Check the name before responding."]
        : connections ? ["Accepted friends can see each other’s account email if available. Share circle invitations privately. Anyone with the code can join after signing in."]
        : ["Use the plus button for quick actions. Choose Save privately to keep an encouragement to yourself. Before sharing, check the selected friends or circle."],
      related: [
        { id: "community-privacy", label: "Who can see what I share?" },
        { id: "community-friends", label: "Adding friends and accepting requests" },
        { id: "community-invites", label: "Invitation links and QR codes" },
        { id: "community-circles", label: "Private circles and discussions" },
        { id: "community-replies", label: "Shared posts and replies" },
        { id: "community-prayers", label: "Prayer requests and lists" },
        { id: "community-notifications", label: "Community preferences and alerts" },
        { id: "community-scripture", label: "Open Scripture references" },
        { id: "share-insight", label: "Share a study insight" }
      ]
    };
  }

  if (tab === "account" && context.accountPrivacyOpen && context.signedIn) {
    return {
      guideId: context.journalLocked ? "unlock-journal" : "encryption",
      title: "Privacy & data help", icon: "shield-checkmark-outline",
      summary: "Writing sync controls uploads. Journal encryption protects eligible private writing.",
      tips: ["Unlock your journal here to manage its settings.", "Keep your recovery key private. Never include it in feedback."]
    };
  }

  if (tab === "resources") {
    return {
      guideId: "resources", title: "Resources help", icon: "library-outline",
      summary: "Open a public guide to see a worked example or find a printable worksheet.",
      tips: ["Choose Study by Bible book to explore a passage.", "Choose Printable worksheets for a blank sheet."]
    };
  }

  if (tab === "account" && !context.signedIn) {
    return {
      guideId: "guest-account", title: "Free account help",
      icon: "person-add-outline",
      summary: "You can use Bible Study Tutor locally, or create a free account to keep your work across devices.",
      tips: ["Create an account with an email address and confirm the code we send you. Existing username accounts can still sign in.", "Your name helps the app feel more personal.", "Read the Privacy Policy from Account if you want to see what is saved."]
    };
  }

  if (tab === "admin" && context.adminProfileSelected) {
    return {
      title: "User review help",
      icon: "shield-checkmark-outline",
      summary: "You are viewing one user's admin profile context. This is for safety, support, and privacy-aware review.",
      tips: ["Use activity counts and security events together.", "Avoid acting on raw profile count alone.", "Use suspension only for clear abuse or suspicious behaviour."]
    };
  }

  const help: Record<string, ContextHelp> = {
    home: {
      guideId: "navigation", title: "Home help",
      icon: "home-outline",
      summary: "Home gathers the next useful steps so you can move into reading, study, memory, or review without hunting around.",
      tips: ["Pick up where you left off shows outstanding reading or review tasks when there are any.", "Start a guided study or open the Bible reader to begin something new.", "Your rhythm reflects your recorded activity over time."]
    },
    study: {
      guideId: "guided-study", title: "Study help",
      icon: "book-outline",
      summary: "Study walks you through one method step at a time, with passage text, notes, highlighting, memory saving, and journal saving.",
      tips: ["Type a full reference or a shortcut like 1 thes 1:1, then press Use.", "Select verses to highlight, note, save to Memory, or print a worksheet.", "Use the editor settings gear to adjust Scripture insert options."]
    },
    bible: {
      guideId: "read-chapter", title: "Bible help",
      icon: "reader-outline",
      summary: "Bible lets you read by book and chapter, follow today’s reading plan passage, search Scripture, select verses, add notes, bookmark passages, and launch a study.",
      tips: [
        "Choose a book and chapter from the reader panel; it collapses after selection so the passage has room.",
        "Use Mark Chapter Read for normal chapter tracking.",
        "If the passage belongs to your active reading plan, choose Mark complete for that day in Plans.",
        "Use Search Scripture to find exact words, phrases, themes, or questions.",
        "Select verses when you want to Study, Memory, Print, Note, or Bookmark them."
      ]
    },
    plans: {
      guideId: "start-plan", title: "Plans help",
      icon: "calendar-outline",
      summary: "You can follow several reading plans. Each has its own dates and progress.",
      tips: [
        "Choose Follow under Browse plans and confirm the start details.",
        "Use the horizontal day tiles to select a day and see its passage.",
        "Dates are counted from the day you started following the plan.",
        "Use Catch me up if you miss days and want the next incomplete reading to become today.",
        "Choose Pause plan to keep your progress and Resume to continue later."
      ]
    },
    methods: {
      guideId: "methods", title: "Methods help",
      icon: "layers-outline",
      summary: "Methods explain different ways to study Scripture, from quick reflection to deeper observation and application.",
      tips: ["Use filters to narrow the method list.", "Tap the info button for details and examples.", "Press Practice to start Study with that method."]
    },
    memory: {
      guideId: "practice", title: "Memory help",
      icon: "sparkles-outline",
      summary: "Memory helps you keep saved verses through review, meditation, history, and printable verse cards.",
      tips: [
        "Save verses from Bible or Study first.",
        "Use Review all due verses to practise today’s verses, or open All Verses and choose the Due filter to browse them.",
        "Open a collection to filter by Testament, book, chapter, status, or review schedule.",
        "Use Practice for the three-step review flow, or Meditate to slow down with one verse.",
        "Open the ⋯ menu for Print cards and the book collection builder."
      ]
    },
    journal: {
      guideId: "saved-studies", title: "Journal help",
      icon: "journal-outline",
      summary: "Journal is where saved studies, drafts, highlights, reflections, encouragements, and reviews come back together.",
      tips: [
        "Use List for quick scanning and expand only the entry you need.",
        "Use Calendar when you remember the date.",
        "Use Scripture view when you remember the book or chapter.",
        "Filter by Study, Meditation, Highlight, Encouragement, Draft, Completed, or Pinned.",
        "Expand an entry to read, revisit, schedule, edit, pin, or delete it."
      ]
    },
    account: {
      guideId: "saved-data", title: "Account help",
      icon: "person-circle-outline",
      summary: "Account manages your name, sign-in, Bible translation, privacy notes, and future access choices.",
      tips: [
        "Add your name so the app can speak more personally.",
        "Create a free account with an email address and confirm the code we send you. Existing username accounts can still sign in.",
        "Signing in helps your saved work follow you across devices.",
        "Open App preferences to change your translation or appearance. Open Privacy & data to check writing sync and journal encryption.",
        "Read Privacy and Terms to understand what is saved and how deletion requests work."
      ]
    },
    admin: {
      title: "Admin help",
      icon: "analytics-outline",
      summary: "Admin brings together queues, user profiles, activity trends, and system health.",
      tips: ["Use Inbox to review feedback, blocked activity, and account deletion requests.", "Use Users to find an account by name, full email, or username.", "Use System to check provider reliability, cleanup progress, and the audit log."]
    },
    help: {
      title: "Help screen",
      icon: "help-circle-outline",
      summary: "Search all help topics or browse questions by category.",
      tips: ["Choose a question to see the steps.", "Try Troubleshooting if something went wrong.", "Use Feedback to ask a question or report a problem."]
    }
  };

  return help[tab] || help.help;
}
