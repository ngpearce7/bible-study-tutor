import type { HelpGuideId } from "./helpGuides";

export type ContextHelp = {
  guideId?: HelpGuideId;
  related?: { id: HelpGuideId; label: string }[];
  title: string;
  icon: string;
  summary: string;
  tips: string[];
};

export type MethodsHelpView = "library" | "finder" | "suggestions" | "compare" | "example";

export type ContextHelpContext = {
  methodsView?: MethodsHelpView;
  studyPhase?: string;
  studyMethodName?: string;
  studyStepDetails?: { title: string; action: string; prompt: string; checklist: string[]; output: string; responseType: string };
  phoneLayout?: boolean;
  memoryReviewSet?: boolean;
  memorySaveFailed?: boolean;
  memoryFiltering?: boolean;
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
      related: [
        { id: "passage-context", label: "Context and cross-references" },
        { id: "compare-translations", label: "Compare translations" },
        { id: "original-language", label: "Explore original words" },
        { id: "passage-history", label: "Passage history" }
      ],
      icon: "checkbox-outline",
      summary: `${context.selectedBibleVerseCount} verse${context.selectedBibleVerseCount === 1 ? " is" : "s are"} selected. Use the floating action bar to decide what to do with the selection.`,
      tips: [
        ...(context.phoneLayout ? ["Tap More for Context, Compare, Memory and Print. Tap Less to return to the compact toolbar."] : []),
        "Tap Study to open the selected verses in Guided Study.",
        "Tap Memory to save the selection for review.",
        "Tap Print to make a worksheet for pen-and-paper study.",
        "Choose Bookmark to save the passage. Tap Bookmarked to remove it and keep your note.",
        "Choose Context for related passages or Compare for other translations. Tap × to finish selecting."
      ]
    };
  }

  if (tab === "bible" && context.bibleSearchOpen) {
    return {
      guideId: "scripture-search", title: "Scripture search help",
      related: [{ id: "bible-search-empty", label: "Troubleshoot a search" }],
      icon: "search-outline",
      summary: context.bibleSearchResultCount
        ? "Search results are grouped by Testament so you can scan the whole Bible without losing your place."
        : "Use Scripture search for exact words, broad matches, themes, or questions.",
      tips: [
        "Use Word for exact whole-word searching.",
        "Use Phrase when the order of words matters. On a phone, expand Search criteria first.",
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
    const end = context.phoneLayout ? "End review" : "Stop";
    const related: ContextHelp["related"] = [
      { id: "memory-continue", label: "Trouble finishing a verse?" },
      { id: "memory-review", label: "Review sets and schedules" }
    ];
    if (context.memorySaveFailed) return {
      guideId: "memory-continue", title: "Retry this review", icon: "refresh-outline",
      summary: "The save failed. Your answers are still in place.",
      tips: ["Check your connection and choose Try again. Repeat clears your answers and starts the step over."]
    };
    if (context.memoryPracticeAllCorrect && context.memoryPracticeLevel === 2) return {
      guideId: "practice", title: "Continue to step 3", icon: "checkmark-circle-outline", related,
      summary: "Every blank is correct. Choose Continue to recall the whole passage and its reference.",
      tips: ["For another attempt with different blanks, choose Repeat."]
    };
    if (context.memoryPracticeAllCorrect && context.memoryPracticeLevel === 3) return {
      guideId: "practice", title: "Finish this verse", icon: "checkmark-circle-outline", related,
      summary: "Every word is correct. Choose Finish verse below your answers to save the review.",
      tips: [context.memoryReviewSet ? "The next verse opens automatically if there are more in this set." : "You’ll return to your list after saving."]
    };
    const level = context.memoryPracticeLevel || 1;
    const tips = level === 1
      ? ["Read the verse aloud, including the reference. Choose Ready for Step 2 to practise with blanks."]
      : ["Type in the highlighted blank. A correct answer moves you forward. Choose Show hints, then Hint beneath a word for another clue.",
        ...(context.phoneLayout ? ["Check answers takes you to the first missed word without saving the review."] : []),
        level === 2 ? "Choose Continue when every blank is correct." : "Choose Finish verse when every word is correct to record the review."];
    if (context.memoryReviewSet) tips.push(`${end} keeps finished reviews. Unfinished verses stay due.`);
    return {
      guideId: "practice", title: `Step ${level} of 3 · ${["Read", "Fill", "Recall"][level - 1]}`, icon: "create-outline", related,
      summary: level === 1 ? "Read the whole passage before you try it from memory." : level === 2 ? "Fill the alternating blanks using the visible words as clues." : "Recall every word, including the reference.",
      tips
    };
  }

  if (tab === "memory" && context.memoryView === "browse") {
    if (context.memoryCollectionsHome === false) return {
      guideId: context.memoryFiltering ? "memory-filters" : "collections",
      title: context.memoryFiltering ? "Find a verse" : "Inside a collection", icon: "albums-outline",
      summary: context.memoryFiltering ? "Search and filters narrow the list. The review button still starts every due verse in this collection." : "Choose Practice for one verse. The collection review button starts all due verses here.",
      tips: context.memoryFiltering ? [
        "Reset filters keeps the words you typed. Use × in the search box to clear those too.",
        "Use the up and down arrows to change the order. Sorting leaves the review dates unchanged."
      ] : [
        "Open Filters (sliders) to see only due, upcoming or memorised verses.",
        "The progress bar counts memorised verses. A memorised verse can still be due for review.",
        "Expand a verse and choose More (…) → Collections to change where it appears."
      ],
      related: [
        context.memoryFiltering ? { id: "collections", label: "Organise collections" } : { id: "memory-filters", label: "Search, sort and filter" },
        { id: "memory-progress", label: "How memorisation progress works" },
        { id: "memory-review", label: "Change review dates" },
        { id: "memory-archive", label: "Archive, remove or delete?" }
      ]
    };
    return {
      guideId: "practice", title: "Memory verses", icon: "albums-outline",
      summary: "Open All Verses to see your active passages or choose a collection to focus on one theme.",
      tips: ["To save a passage, select it in Bible and choose Memory. On a phone, tap More first.", "Review all due verses starts a set across your collections. To practise just one verse, choose Practice on its card."],
      related: [
        { id: "collections", label: "Create and organise collections" },
        { id: "memory-progress", label: "Why a memorised verse can be due" },
        { id: "find-verse", label: "Find a missing verse" },
        { id: "memory-cards", label: "Print memory cards" }
      ]
    };
  }

  if (tab === "memory" && context.memoryView === "archive") {
    return {
      guideId: "memory-archive", title: "Archived verses", icon: "archive-outline",
      summary: "Archiving pauses reviews across all collections. Your notes and Memory history stay with the verse.",
      tips: [context.phoneLayout ? "Expand the verse and choose … → Restore to reviews. It will be due today." : "Expand the verse and choose Restore. It will be due today.",
        "Permanent removal deletes the verse, note and history from every collection."],
      related: [{ id: "find-verse", label: "Find a missing verse" }]
    };
  }

  if (tab === "memory" && context.memoryView === "history") {
    return {
      guideId: "memory-history", title: "Memory history help",
      icon: "time-outline",
      summary: "History shows your recent memory activity, milestones, and encouragement based on your review activity.",
      tips: ["Under Memory milestones, tap Choose goals to track up to five goals.", "For one passage, open its card in Verses and choose More (…) → View history."],
      related: [{ id: "memory-progress", label: "How memorisation progress works" }]
    };
  }

  if (tab === "journal" && context.journalView === "calendar") {
    return {
      guideId: "saved-studies", title: "Journal calendar help",
      icon: "calendar-outline",
      summary: "Calendar view helps you return to entries by the day they were created.",
      tips: ["Choose Today or tap the month title to jump to an earlier month. Longer histories include a year picker.", "Numbers show entry counts and dots show entry types. Choose a day to see the entries below, or Clear date to see all dates.", "Switch back to Entries for a simple list."]
    };
  }

  if (tab === "journal" && context.journalView === "scripture") {
    return {
      guideId: "saved-studies", title: "Journal Scripture help",
      icon: "book-outline",
      summary: "Scripture view groups your journal by Bible book and chapter.",
      tips: ["Search for a book or chapter, such as Psalm 23. Book counts show how many chapters have entries.", "Choose a chapter to see matching entries below. Read opens Scripture and related history.", "Use Change passage to browse again or Clear to remove the passage filter."]
    };
  }

  if (tab === "journal" && context.journalFilter === "archive") {
    return {
      guideId: "saved-studies", title: "Journal archive", icon: "archive-outline",
      summary: "Archived writing stays in your account and keeps its pins, highlights and progress.",
      tips: ["Open an entry’s menu and select Restore to return it to Entries.", "Scheduled reviews still appear when due. Shared posts remain visible to their original audience.", "Search checks your entire archive. Choose Show more to display more matches."]
    };
  }
  if (tab === "journal" && context.journalFilter === "personal") {
    return { guideId: "personal-entry", title: "Personal entries", icon: "journal-outline",
      summary: "Write privately without starting a study or posting to Community.",
      tips: ["Choose New entry (+) → Personal entry.", "A title and Scripture reference are optional. Choose Save entry before leaving."] };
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
      related: [
        { id: "reader-preferences", label: "Reading preferences and focus mode" },
        { id: "book-introductions", label: "Book introductions" },
        { id: "bible-activity", label: "Bookmarks, notes and recent chapters" },
        { id: "bible-highlights", label: "Manage Bible highlights" },
        { id: "passage-history", label: "Journal, Study and Memory history" }
      ],
      icon: "reader-outline",
      summary: "Bible lets you read by book and chapter, follow today’s reading plan passage, search Scripture, select verses, add notes, bookmark passages, and launch a study.",
      tips: [
        "Select the book name to browse or enter a reference such as John 3:16. Choose Aa to adjust the text and colours on this device.",
        "Choose Bookmark at the end of a chapter to save it. Choose Bookmarked to remove it. Mark as read tracks your progress separately. Open Reader actions (…) and choose My Bible activity for highlights, saved passages and recent reading.",
        "If the passage belongs to your active reading plan, choose Mark complete for that day in Plans.",
        "Use Search Scripture to find exact words, phrases, themes, or questions.",
        "Select verses to study, memorise, print, annotate or bookmark them. Choose Context (under More on a phone), then Original language to explore words on Bible Hub."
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
    methods: methodsHelp(context.methodsView),
    memory: {
      guideId: "practice", title: "Memory help",
      icon: "sparkles-outline",
      summary: "Memory helps you keep saved verses through review, meditation, history, and printable verse cards.",
      tips: [
        "Save verses from Bible or Study first.",
        "Use Review all due verses to practise today’s verses, or open All Verses and choose the Due filter to browse them.",
        "Open a collection to filter by book, chapter or review status. Use Sort to change the order.",
        "Use Practice for the three-step review flow, or Meditate to slow down with one verse.",
        "Open the ⋯ menu for Print cards and the book collection builder."
      ]
    },
    journal: {
      guideId: "saved-studies", title: "Journal help",
      icon: "journal-outline",
      summary: "Journal is where saved studies, drafts, highlights, reflections, encouragements, and reviews come back together.",
      tips: [
        "Choose New entry (+) → Personal entry to write privately without a study.",
        "In Entries, choose Resume to continue your latest draft or tap a title to open an entry.",
        "Use Load complete history for older entries. Search, filters and Calendar automatically check earlier pages.",
        "Tap a reference in an open entry to preview Scripture, start a study or add verses to Memory. Related entries shows writing about the same passage.",
        "Use Scripture view when you remember the book or chapter.",
        "Open Filters to find drafts, highlights, reviews or pinned entries.",
        "Tap the star to pin or unpin an entry. Use its three-dot menu to archive it. Find archived entries in Filters."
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

function methodsHelp(view: MethodsHelpView = "library"): ContextHelp {
  const switching = { id: "method-switch", label: "Switch methods or continue a study" } as const;
  const compare = { id: "compare-methods", label: "Compare two methods" } as const;
  const example = { id: "method-example", label: "Follow a worked example" } as const;
  const icon = "layers-outline";
  if (view === "example") return {
    icon, guideId: example.id, title: "Worked example", related: [switching],
    summary: "Read the whole passage and answer the question before comparing your notes.",
    tips: [
      "Collapse Scripture hides the text. Back to Scripture brings it back into view.",
      "Try guided example uses the sample passage. Use this method keeps your passage."
    ]
  };
  if (view === "compare") return {
    icon, guideId: compare.id, title: "Compare methods", related: [example, switching],
    summary: "Change replaces one column without changing your study.",
    tips: ["Compare time and writing prompts, then read What to watch for alongside the example passage.", "Explore method opens the details. Comparison brings you back to this pair."]
  };
  const finder = view === "finder";
  const results = view === "suggestions";
  return {
    icon, guideId: "methods", title: finder ? "Method finder" : results ? "Your suggestions" : "Methods help",
    related: [compare, example, switching],
    summary: finder ? "Choose what fits today. Your answers only guide the suggestions." : results ? "Read why each method fits your answers." : "A method guides how you study a passage.",
    tips: finder ? ["Choose a goal, time and experience level. Use No preference if your time is flexible.", "Back revisits a question. See suggestions shows two options."]
      : results ? ["Compare suggestions to see both methods side by side.", "Edit answers keeps your choices. Start over clears them."]
      : ["Choose Beginner to narrow the list or Help me choose for two suggestions.", "Explore method previews the steps without starting a study."]
  };
}
