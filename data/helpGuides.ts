import type { Walkthrough } from "./helpWalkthroughs";

export const helpTopics = [
  "Getting started", "Bible", "Study", "Editor", "Plans", "Memory", "Journal",
  "Account", "Privacy", "Community", "Resources & printing", "Seasons", "Troubleshooting"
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
  privacy?: boolean;
  preview?: Walkthrough;
};

// Infer a closed set of link targets without coupling navigation to display titles.
function defineGuides<Id extends string>(guides: (HelpGuide & { id: Id })[]) {
  return guides;
}

export const helpGuides = defineGuides([
  {
    id: "insert-scripture",
    topic: "Editor", title: "How do I insert Scripture into my notes?", target: "study", popular: true, fix: true, preview: "insert",
    keywords: "insert scripture bible verse popup not showing missing quote reference text",
    steps: [
      "In a Study answer, type Psalm 1:1. Leave the cursor just after the final 1 and pause. You can also type a range such as John 3:16-17.",
      "When “Add text for Psalm 1:1” appears, choose Insert to add the verse in your selected translation. Choose × to keep just the reference.",
      "If the prompt doesn’t appear, open the editor’s ••• menu and select the gear. Untick “Disable scripture insert popup”, choose Save and type the reference again."
    ]
  },
  {
    id: "personal-entry",
    topic: "Journal", title: "How do I write a personal Journal entry?", target: "journal",
    keywords: "personal standalone private journal writing prayer reflection title scripture reference",
    steps: [
      "In Journal, choose New entry (+) and then Personal entry. You can write without starting a study.",
      "Add an optional title or Scripture reference such as John 15:1–5. Write up to 6,000 characters and choose Save entry before leaving. Unsaved writing is not stored.",
      "Find it under Filters → Personal or search for your words. Use the entry menu to edit, archive or delete it.",
      "Personal entries stay out of Community. Journal encryption, when enabled, covers the title, reference and writing."
    ]
  },
  {
    id: "saved-studies",
    topic: "Journal", title: "Where are my saved studies and notes?", target: "journal", popular: true, fix: true, preview: "journal",
    keywords: "archive archived recover restore see lost missing draft find older notes go entries reflections meditation encouragement pinned",
    steps: [
      "Open Journal and clear any filters. Choose Load complete history to browse older entries, or search for a passage such as Mark 1 or a phrase you wrote. Search automatically checks older entries. Use Filters to narrow the results to studies or drafts.",
      "To browse by passage, choose Scripture, then the book and chapter. If you remember the date, choose Calendar and tap the month title to jump to an earlier month.",
      "Choose Archive in the three-dot menu on an entry or the Continue studying panel. For other drafts, expand the draft and choose Archive. Reviews stay scheduled and Community sharing stays unchanged.",
      "Open Journal actions or Filters and choose Archive. Select Restore on a draft or in an entry’s menu. Search checks the whole archive.",
      "Looking for a note you wrote in Bible? Find the note icon in Bible, select the verse and choose Note. A bookmark alone marks a verse without adding a note."
    ]
  },
  {
    id: "start-plan",
    topic: "Plans", title: "How do I start a reading plan?", target: "plans", popular: true, preview: "plans",
    keywords: "choose follow multiple current daily schedule",
    steps: [
      "Open Plans and scroll to Browse plans. Expand a category and select a plan to see its daily passages and reading time.",
      "Choose Follow, then choose a start date. For example, choose Start today to begin with Day 1. Find the plan under Active plans.",
      "Select a day and choose Open in Bible to read the passage. Return to that day in Plans and choose Mark complete. Use Study if you want to explore the passage further."
    ]
  },
  {
    id: "unlock-journal",
    topic: "Account", title: "How do I unlock my journal?", privacy: true, target: "account", popular: true, fix: true, preview: "unlock",
    keywords: "encryption locked journal password private writing passkey recovery key",
    steps: [
      "In Account, expand Privacy & data. If your journal is locked, look for the unlock options under journal encryption.",
      "If you see Unlock with passkey, select it and confirm on your device. To unlock manually, choose the password or recovery key option shown, enter it and select Unlock journal.",
      "When the prompt closes, “Journal encryption enabled” means your writing is still protected. Open Journal to see your entries. Keep your password and recovery key private."
    ]
  },
  {
    id: "translation",
    topic: "Account", title: "How do I change my Bible translation?", target: "account", popular: true, preview: "translations",
    keywords: "version BSB WEB KJV language",
    steps: [
      "Open Account, expand App preferences and find Bible translations.",
      "Choose a translation, such as BSB for the Berean Standard Bible. Open Bible and check the translation shown with your passage."
    ]
  },
  {
    id: "first-study",
    topic: "Getting started", title: "What should I try first?", target: "bible", popular: true, preview: "first",
    keywords: "beginner new first study read home menu",
    steps: [
      "In Bible, select the book name, then New Testament, Mark, 1 and Read whole chapter. Read verses 16–20. Who does Jesus call?",
      "Select verse 16, then verse 20. Check that the selection says Mark 1:16–20. Choose Study in the verse toolbar.",
      "Follow the reading prompt. When asked what you notice, describe how the fishermen respond. For example, “Simon and Andrew leave their nets and follow Jesus. James and John leave their father in the boat with the hired men.”",
      "Finish the remaining steps and choose Review study. Check your answers and choose Save study. Open Journal to find your entry under Mark 1:16–20."
    ]
  },
  {
    id: "navigation",
    topic: "Getting started", title: "How do I find my way around the app?", target: "home",
    keywords: "tabs navigation sidebar menu full help screen tools",
    steps: [
      "Home shows where you can pick up again. Use the sidebar on a larger screen or More on a phone to find other tabs.",
      "Bible is for reading. Plans schedules readings. Methods explains ways to study. Study guides you through a passage, and Journal keeps your saved responses.",
      "Use Memory to practise verses, Resources for guides and worksheets, Community to share privately and Account for preferences.",
      "In the Study editor, choose Tips for writing shortcuts such as inserting Scripture."
    ]
  },
  {
    id: "rhythm",
    topic: "Getting started", title: "How does my daily rhythm work?", target: "home",
    keywords: "streak missed day grace",
    steps: [
      "Check Home to see your pattern of activity. Reading, studying, practising verses, searching, bookmarking, printing worksheets and sharing encouragements can count.",
      "A grace day can bridge a missed day without adding to the active-day count. Another becomes available at least 14 days after the last grace day."
    ]
  },
  {
    id: "read-chapter",
    topic: "Bible", title: "How do I read a chapter and track my place?", target: "bible", preview: "bible",
    keywords: "jump go to reference book picker arrows chapter progress unread",
    steps: [
      "Select the book name in Bible. Type Ps 23 and choose Open Ps 23. For a specific verse, try Ps 23:4. A number on its own opens a chapter in the current book.",
      "To browse instead, choose Old Testament, Psalms, then 23. Choose Read whole chapter or jump to a verse by number.",
      "Use the arrows beside the heading to change chapters. When you finish a chapter, choose Mark as read at the end. Choose Mark unread to undo it.",
      "Following a plan? Finish all the readings for that day, then open the day in Plans and choose Mark complete. Chapter marks and plan progress are separate."
    ]
  },
  {
    id: "reader-preferences",
    topic: "Bible", title: "How do I adjust the text and use focus mode?", target: "bible", preview: "readerStyle",
    keywords: "Aa font size typeface dark mode spacing verse numbers hide annotations reading width section headings superscriptions poetry red letters",
    steps: [
      "Choose Aa in Bible or Study to open their shared Reading preferences. Adjust the text size and typeface. On larger screens you can also change Reading width.",
      "Try Relaxed line spacing for more space between lines. Reading layout lets you switch between separate verses and paragraphs.",
      "Choose an appearance. Turn off Section headings to hide editorial titles. Psalm superscriptions stay visible. Headings and poetic line breaks depend on the translation.",
      "Turn on Words of Jesus in red to see speech marked by the translation’s editors. Markings can vary by edition. Turn off Highlights & annotations to hide your markings without deleting them. Choose Done. These settings apply to this profile on this device.",
      "In Bible, select the four outward arrows beside Aa to hide the reader controls. Choose Exit focus mode to bring them back."
    ]
  },
  {
    id: "scripture-search",
    topic: "Bible", title: "How can I find a verse without its reference?", target: "bible", preview: "search",
    keywords: "search scripture word phrase theme question testament",
    steps: [
      "Select the magnifying glass in Bible. Enter words you remember, such as good shepherd, without quotation marks.",
      "On a phone, expand Search criteria. Choose Phrase for those words in order or All words if you are unsure of the order.",
      "Choose Search. To narrow the results, select John in the book filter and search again.",
      "Choose Read beside John 10:11 to see who Jesus is speaking to and what He says about the shepherd. Choose Study to start a guided study."
    ]
  },
  {
    id: "book-introductions",
    topic: "Bible", title: "Where can I find a Bible book introduction?", target: "bible", preview: "readerIntro",
    keywords: "overview background genre introduction outline context",
    steps: [
      "Open Psalms and select Reader actions (…). You can also find a book’s introduction above its chapter numbers in the book picker.",
      "Choose Introduction to Psalms. Expand a topic or one of the five books to explore its setting and themes.",
      "Choose Read or select a linked reference to preview Scripture in your translation. Choose Hide passage to return to the introduction without moving your reading position."
    ]
  },
  {
    id: "verse-actions",
    topic: "Bible", title: "Should I highlight, bookmark or add a note?", target: "bible", preview: "readerSelection", fix: true,
    keywords: "select range save passage verse icon undo print worksheet toolbar",
    steps: [
      "Tap verse 16, then 20. Check that Mark 1:16–20 is selected. Tap a selected verse to remove it or use Undo when available.",
      "Choose Bookmark to save the selection. To remove it, select the same verse or range and tap Bookmarked. Any note you added with Note stays saved.",
      "To mark the text, choose Highlight and a colour. To clear the colour, select the same verses and choose Highlight, then Remove.",
      "Choose Study for guided questions. On a phone, More also reveals Memory for practice and Print for worksheets. Choose Less to hide the extra actions. The × closes the selection toolbar."
    ]
  },
  {
    id: "compare-translations",
    topic: "Bible", title: "How do I compare Bible translations?", target: "bible", preview: "readerCompare",
    keywords: "compare versions parallel BSB WEB KJV verse translations",
    steps: [
      "Select Psalm 23:1 and choose Compare. On a phone, tap More first. For a whole chapter, clear the selection, tap the translation initials beside the book name and choose Compare translations.",
      "Choose a second translation or Both for all three. Match verse numbers across columns on a wide screen or down the page on a phone.",
      "How does each translation express what the shepherd provides? Check nearby verses if numbering differs. Choose × to return to your selection. Comparing leaves your preferred translation unchanged."
    ]
  },
  {
    id: "passage-context",
    topic: "Bible", title: "How do I explore a verse in context?", target: "bible", preview: "readerContext",
    keywords: "cross-references cross references related passages surrounding verses",
    steps: [
      "Select Psalm 23:3 and choose Context. On a phone, tap More first. For a range, use Choose verse to focus on one verse.",
      "Choose Read surrounding verses. What does the shepherd do in verses 1–3? How does that help explain the speaker’s confidence in verse 4?",
      "Choose John 10:11-15. What does Jesus say the good shepherd does for the sheep? Compare the two passages while keeping each speaker and setting in view.",
      "Choose the back link labelled ‹ Psalm 23:3 to return to the first passage. Close the panel to return to the reader."
    ]
  },
  {
    id: "original-language",
    topic: "Bible", title: "How do I explore Hebrew, Aramaic or Greek words?", target: "bible", preview: "readerWords",
    keywords: "original language interlinear lexicon Bible Hub Strong’s numbers dictionary word study",
    steps: [
      "Select John 10:11 and choose Context. On a phone, tap More first. Read the surrounding verses. How does Jesus contrast the shepherd with the hired hand?",
      "Expand Original language. Check the reference and language. If several verse numbers appear, choose the one you want.",
      "Choose Interlinear to see the Greek words alongside English equivalents. Find the word translated “shepherd”. This opens Bible Hub externally. The link contains the reference only.",
      "Return to the panel and choose Lexicon to open Bible Hub’s word list. Follow the Strong’s number for “shepherd”. Which meaning fits what Jesus says in verses 11–15? A word rarely carries every dictionary meaning at once."
    ]
  },
  {
    id: "bible-activity",
    topic: "Bible", title: "Where are my bookmarks, notes and recent chapters?", target: "bible", preview: "readerActivity",
    keywords: "my bible activity saved recent history private notes locked remove bookmark manage reading",
    steps: [
      "Open Reader actions (…) and choose My Bible activity. For a shortcut to editing notes, chapter marks and reading plans, choose Manage reading directly from Reader actions.",
      "In My Bible activity, choose Saved for bookmarks and notes. Remove bookmark keeps your note. If notes are locked, unlock private notes before looking for them. Select a reference to reopen the passage.",
      "Choose Recent to revisit a chapter you opened. Opening a chapter is different from marking it as read."
    ]
  },
  {
    id: "bible-highlights",
    topic: "Bible", title: "How do I find, recolour or remove Bible highlights?", target: "bible", preview: "readerHighlights",
    keywords: "manage edit filter missing highlights colour gold blue green annotations",
    steps: [
      "Open Reader actions (…) → My Bible activity → Highlights. Choose a colour to filter the list or All to see every colour.",
      "Choose a reference to read the verse. To change its colour in the list, choose Edit beside the reference and pick a new colour.",
      "To erase a highlight, choose Remove and confirm the reference. If markings are hidden in the reader, check Aa → Highlights & annotations before editing."
    ]
  },
  {
    id: "passage-history",
    topic: "Bible", title: "How do I find Journal, Study and Memory history for a passage?", target: "bible", preview: "readerHistory",
    keywords: "passage history drafts practice reflections meditations private notes unlock",
    steps: [
      "Select a verse and open Reader actions (…) → Passage history. For the whole chapter, clear the selection and open Reader actions → My Bible activity → Passage history.",
      "Unlock private notes if prompted. Choose Journal for Bible notes, meditations and highlight reflections. A verse selection also includes entries for the whole chapter.",
      "Choose Study for saved drafts and completed studies. Where available, choose Read to expand an entry.",
      "Choose Memory for saved verses and recent practice. This panel checks a limited history. If an older item is missing, look in its original tab."
    ]
  },
  {
    id: "methods",
    topic: "Study", title: "How do I choose a study method?", target: "methods",
    keywords: "SOAP OIA inductive lectio divina READ HEAR COMA method finder help me choose suggestions beginner filters",
    steps: [
      "In Methods, try Beginner for a first study or Groups for discussion. More filters includes Prayer journal and Teaching prep. Clear filter restores all seven methods.",
      "For a recommendation, choose Help me choose. Pick a goal, select Next, then choose your time and experience. Select See suggestions.",
      "Read the reasons under Recommended and Another option. Edit answers keeps your choices. Start over clears them. Leaving Methods clears the finder answers.",
      "Try OIA to separate observation, interpretation and application. Try SOAP to turn a response to Scripture into prayer. Explore method lets you look first."
    ]
  },
  {
    id: "compare-methods",
    topic: "Study", title: "How do I compare study methods?", target: "methods", preview: "compareMethods",
    keywords: "compare suggestions side by side time writing prompts change",
    steps: [
      "Select Compare beside Explore methods, or Compare suggestions after using the finder.",
      "Select Change under either illustration. Choose a different method from the list. The other column stays in place.",
      "Compare the time and writing prompts. Choose Explore method to read an example, then return with Comparison. Your study stays as it is."
    ]
  },
  {
    id: "method-example",
    topic: "Study", title: "How do I follow a worked example in Methods?", target: "methods", preview: "methodExample",
    keywords: "scripture preview passage retry sample answers highlight collapse",
    steps: [
      "Choose Explore method on OIA. Under How it works, select a step to read its question.",
      "Read Mark 1:29-39 before the sample answers. What do the disciples report in verse 37? How does Jesus respond in verses 38–39? Highlighting marks the focus within the passage.",
      "Choose Back to Scripture to reopen the passage and check the sample answers. If the passage fails to load, choose Retry.",
      "Read Handle Scripture carefully. Mark tells us Jesus prayed but doesn’t record His words. To write your own answers in Study, choose Try guided example."
    ]
  },
  {
    id: "method-switch",
    topic: "Study", title: "How do I switch methods or continue my study?", target: "methods",
    keywords: "use this method try guided example keep draft resume passage review saved study connected history other drafts",
    steps: [
      "Use this method keeps the passage selected in Study. For example, if you’re reading John 1, choosing SOAP keeps John 1.",
      "Try guided example starts at step one with the passage shown on the button. For SOAP that’s Psalm 23. Sample answers stay separate from your writing.",
      "If prompted, choose Keep draft & continue to save your work before switching. Choose Cancel to stay with your current study.",
      "Resume the latest draft from Home or choose Study actions → Study drafts. Connected history in Study actions shows related studies, Journal reflections and Memory verses without leaving your work. Continue study returns to your step. Continue review reopens the review before saving. View saved study opens the saved summary."
    ]
  },
  {
    id: "guided-study",
    topic: "Study", title: "How do I finish and save a guided study?", target: "study", preview: "study",
    keywords: "review steps next questions journal coaching pin unpin scripture insert verse note highlight evidence",
    steps: [
      "In Bible, open Mark 1. Select verse 16, then verse 20. Choose Study in the verse toolbar.",
      "This example uses OIA (Observation, Interpretation, Application). Read Mark 1:16–20 twice. Use Aa to adjust the Scripture display in both Study and Bible. On a phone, tap Notebook. Choose Continue to reach Observe. Other methods have different step names.",
      "Select one or more verses in Scripture. Pin keeps them above your notebook for this study session. Select a pinned verse and choose Unpin, or use × on the card to remove all pins. On a writing step, Insert adds the selected words to your answer.",
      "Choose Highlight to mark a verse. For a verse note, select one verse and choose Note, under More if needed. Choose a highlight first if the verse has none.",
      "In Observe, write what you see in verse 18. What do Simon and Andrew leave behind? How quickly do they respond? Use Show guidance for extra help. Choose Continue to explore what their response means.",
      "Open Resources for context, cross-references, translations, book introductions and original languages. In Interpret and Apply, open Earlier answers to read your previous responses in this study without leaving your current step. If you’re stuck on a blank answer, open Study actions (••• at the top) and choose Skip for now. You need at least one written response to save. Choose Review study after the last answer.",
      "Check your answers. Choose Back to edit to make changes, or Save study to finish. Wait for “Saved to Journal” before leaving."
    ]
  },
  {
    id: "scripture-style",
    topic: "Editor", title: "How do I change the colour and position of inserted verses?", target: "study", preview: "style",
    keywords: "scripture style formatting bold italic reference front end",
    steps: [
      "In a Study answer, use the book icon to insert verses from the current passage. To change their style, open ••• and choose the gear beside Tips for Editor settings.",
      "If the options are greyed out, untick “Disable scripture insert popup”. Choose a colour and any bold or italic styling. Under Reference position, choose At end to put the reference after the verse, or At front to put it first.",
      "Choose Save. Type Psalm 1:1 in your answer and choose Insert to see the new style."
    ]
  },
  {
    id: "formatting",
    topic: "Editor", title: "How do I format text or undo an edit?", target: "study", preview: "format",
    keywords: "highlight underline bold italic list bullets numbered clear formatting insert scripture redo",
    steps: [
      "Select words and choose B for bold, I for italics or U for underline. Use the list icon for bullets or 1. for a numbered list.",
      "Open ••• and choose H to highlight a selection. The colour swatch changes the highlighter colour. In the web editor, Clear text formatting removes styling from selected words.",
      "In the web editor, open ••• above your answer and choose the curved left arrow to undo your last edit. Choose the curved right arrow to redo it."
    ]
  },
  {
    id: "note-starters",
    topic: "Editor", title: "How do I use or customise Note starters?", target: "study", preview: "starters",
    keywords: "customize custom prompts add phrase remove sentence ideas writing",
    steps: [
      "In a Study answer, open ••• above the writing area and find Note starters. Choose a phrase to insert it, then complete the sentence in your own words.",
      "To add your own phrase, choose Customize on desktop or Edit on a phone. Type “I notice that Jesus…” and choose Add, then Close.",
      "Choose your new starter to use it in an answer. To remove it from the list, choose × beside the phrase. Save only reusable phrases here and keep personal reflections in your answer."
    ]
  },
  {
    id: "highlight",
    topic: "Editor", title: "How do I change the highlighter colour or remove a highlight?", target: "study",
    keywords: "text highlight colour picker background erase clear mobile toolbar",
    steps: [
      "Select words in your Study answer. On a phone, tap the coloured square beside H in the floating toolbar. On desktop, open ••• and choose the swatch beside H. You can also hold H or right-click it.",
      "Choose a colour and select Save. Use H to apply that colour to selected words. In the web editor, select text highlighted in the same colour and choose H again to remove the highlight.",
      "To change the lettering of inserted verses instead, open the gear and change Colour under Inserted Scripture style."
    ]
  },
  {
    id: "reference-only",
    topic: "Editor", title: "Can I keep Scripture references without inserting the verse?", target: "study",
    keywords: "disable turn off cancel hide stop insert popup pop up scripture prompt",
    steps: [
      "For one reference, type Psalm 1:1 and choose × on the prompt. The reference stays in your answer.",
      "To stop future prompts, open the editor’s ••• menu and select the gear beside Tips. Tick Disable scripture insert popup and choose Save.",
      "To bring the prompt back, untick the same box, save and type a new reference. Pause after the last number."
    ]
  },
  {
    id: "writing-area",
    topic: "Editor", title: "How do I make the writing area bigger?", target: "study",
    keywords: "expand editor resize compact size note box space keyboard tips",
    steps: [
      "Above your Study answer, open ••• and choose Expand writing area for a taller editor. Choose Use compact size to return to the smaller box.",
      "Choose ••• again to hide the extra editing tools. If the floating toolbar covers a line, use × on the toolbar to dismiss it."
    ]
  },
  {
    id: "feature-tips",
    topic: "Getting started", title: "How do I turn off first-time tips or see them again?", target: "account",
    keywords: "disable hide stop hints tooltip annoying tips popup reset dismiss got it",
    steps: [
      "Tips appear beside relevant controls. For example, selecting one Bible verse shows how to select a range. Choose Got it to close a tip. Each tip appears once on this device.",
      "Choose Turn off tips on any tip, or open Account → App preferences and switch off First-time tips. Study coaching and Help stay available.",
      "To see all the tips again, switch First-time tips on and choose Reset tips. Repeat the action, such as selecting a verse, to see its tip again. Repeat on other devices or browsers as needed."
    ]
  },
  {
    id: "coaching",
    topic: "Study", title: "How do I turn study coaching on or off?", target: "account",
    keywords: "tutor prompts suggestions feedback AI",
    steps: [
      "Sign in and open Account → App preferences → Coaching preference. Select the switch and check whether it says Coaching is on or Coaching is off.",
      "Open Tutor feedback below your answer or in Resources. Use the Local coaching switch there to turn suggestions on or off. These are local suggestions. Check your observations against the passage and its context."
    ]
  },
  {
    id: "plan-progress",
    topic: "Plans", title: "How do I catch up or correct a completed day?", target: "plans", fix: true,
    keywords: "missed overdue dates wrong day progress reading",
    steps: [
      "Find the right plan under Active plans. Select the day and check its passage before changing anything.",
      "If you marked it by mistake, choose Mark incomplete. If you already read it, choose Mark complete.",
      "When you are behind, Catch me up moves the next incomplete reading to today and keeps completed readings. Use this if you want to shift dates rather than skip readings."
    ]
  },
  {
    id: "pause-plan",
    topic: "Plans", title: "Can I pause a plan and keep my progress?", target: "plans",
    keywords: "restart resume stop unfollow completed plans",
    steps: [
      "For a plan with completed readings, choose Pause plan and confirm. A plan with no completed readings shows Unfollow.",
      "Find the plan again under Browse plans and choose Resume to continue. Starting over begins a new run from day one.",
      "Look under Completed plans for plans you have finished."
    ]
  },
  {
    id: "practice",
    topic: "Memory", title: "How do I memorise a passage?", target: "memory", preview: "memory",
    keywords: "add verse save verse memory review due practise practice hints read fill recall",
    steps: [
      "In Bible, select John 3:16 and choose Memory. On a phone, tap More first. If you see Add to Memory, choose any collections you want and select Save to Memory. All Verses is included automatically.",
      "In Memory → Verses, open All Verses and choose Practice beside John 3:16. If you have practised before, you may start on a later step.",
      "In Read, read the verse and its reference aloud. Choose Ready for Step 2.",
      "In Fill, type every second word. Choose Show hints for a clue. On a phone, Check answers takes you to the first missing or incorrect word. Choose Continue when every blank is correct.",
      "In Recall, type the whole verse and its reference. Choose Finish verse to save the review. Repeat clears this attempt so you can try the step again."
    ]
  },
  {
    id: "memory-progress",
    topic: "Memory", title: "Why is a memorised verse still due for review?", target: "memory",
    keywords: "memory progress percentage memorisation memorization bar count due today overdue upcoming shared collections",
    steps: [
      "Open a collection in Memory → Verses. The bar counts memorised passages among the active passages in that collection. For example, 3 of 12 memorised is 25%. Archived passages are excluded.",
      "A passage counts as memorised after a successful Recall with at least two recorded reviews in total. Completing Read or Fill alone does not count. A passage saved as one range counts once.",
      "Due means the next review falls today or earlier, or the verse has no review date yet. Upcoming means the review falls after today. A memorised verse can still be due. Practising it again helps you retain it.",
      "If Psalm 40:1 belongs to both Trust and Prayer, each collection counts it once. All Verses counts it once too. Finishing a review in either collection updates the same verse."
    ]
  },
  {
    id: "memory-filters",
    topic: "Memory", title: "How do I search, sort and filter Memory verses?", target: "memory",
    keywords: "find reference text search filters sorting reset clear due upcoming biblical order least memorised recently added review date",
    steps: [
      "Open All Verses to search across your library, or open a collection to search within it. Try Psalm 40:1 or a phrase such as waited patiently. Psalm and Psalms both work.",
      "Open Filters (sliders). Under Status, choose Due, Upcoming or Memorised. The counts reflect your search and book or chapter filters. Choose All to clear only the status filter.",
      "For a specific chapter, open Filters and choose the book and chapter. On a phone, open the Old Testament or New Testament list first.",
      "Open Sort (up and down arrows). Review date has separate Soonest and Latest choices for Due and Upcoming. Biblical order follows the books of the Bible. Recently added shows newest saves first. Least memorised puts unmemorised verses first, then fewer reviews and lower practice steps.",
      "Use the × in the search box to clear the words. Reset filters keeps your search and sort order. If nothing matches, Clear search and filters shows the whole collection again. The × beside a custom sort restores Review date."
    ]
  },
  {
    id: "memory-review",
    topic: "Memory", title: "How do I review a set or change review dates?", target: "memory",
    keywords: "memory review all due schedule timing interval bulk shared collections stop end review",
    steps: [
      "Choose Review all due verses on the Memory dashboard to practise across collections. Inside Trust, Review all due in Trust includes every due verse in Trust, even when a search or Upcoming hides it. Choose Practice on a single card to review just that passage.",
      "The verse number shows your place in the set. The bar advances as you finish verses. End review on a phone or Stop on desktop keeps completed reviews. Unfinished verses stay due.",
      "To change one date, expand the verse and open More (…). Choose Change review date and select the timing.",
      "To change several dates, narrow the list first. Open Filters, check the count under Change review schedule and choose a timing. This applies to the matching verses, unlike the collection review button.",
      "A shared verse has one review date across all its collections. If a warning appears, check the affected collections before choosing Change review timing."
    ]
  },
  {
    id: "collections",
    topic: "Memory", title: "How do I group verses into collections?", target: "memory",
    keywords: "memory folder organise organize new create book chapter range reorder shared rename",
    steps: [
      "In Memory → Verses, choose New collection beside My collections. If your library is empty, choose Create collection.",
      "Choose Collection folder and enter a name such as Trust. To include verses you already saved, tick Add saved verses now and select them. Choose Create collection.",
      "To practise whole chapters, choose From Bible book instead. Select a book and either Whole book or Chapter range. Check the collection name and choose Create from Bible.",
      "To add a saved verse to another collection, expand its card, open More (…) and choose Collections. Select an existing name or enter a new name and choose Add. The same verse keeps its progress in every collection.",
      "To reorder two or more collections, open the top … menu, choose Reorder collections, move the handles and choose Done. To rename one, open … beside its name and choose Rename collection."
    ]
  },
  {
    id: "memory-archive",
    topic: "Memory", title: "Should I archive a verse, remove it from a collection or delete it?", target: "memory",
    keywords: "memory archive restore reviews remove permanently delete collection keep notes history",
    steps: [
      "To take a verse out of just one collection, expand its card and choose More (…) → Collections. Tap the × beside the collection name. The verse stays in All Verses with its notes and progress.",
      "To pause reviews, choose More (…) → Archive from reviews, then Archive verse. This pauses the verse in every collection and keeps its notes and history.",
      "To bring it back, open Memory → Archive and expand the verse. Choose Restore on desktop or … → Restore to reviews on a phone. The verse is due again today.",
      "To delete a collection, open … beside its name and choose Delete collection. Keep all verses removes only the collection. Delete verses only in this collection also permanently deletes its exclusive verses, including archived ones, with their notes and history.",
      "Remove permanently deletes the saved verse, its note and its Memory history from every collection. This cannot be undone. Choose Cancel if you only meant to remove a collection link."
    ]
  },
  {
    id: "memory-history",
    topic: "Memory", title: "How do I check my memory review history?", target: "memory",
    keywords: "practice progress milestones activity goals",
    steps: [
      "Open Memory → History. Recent memory activity lists the latest events first. Repeating a step and finishing a review are different events.",
      "Under Memory milestones, tap Choose goals. Select up to five goals to keep in view.",
      "For one passage, open it in All Verses or a collection and choose More (…) → View history. Choose Practice to revisit it."
    ]
  },
  {
    id: "find-verse",
    topic: "Memory", title: "Why can’t I find a saved verse?", target: "memory", fix: true,
    keywords: "find memory verse missing lost browse history archived restore",
    steps: [
      "Open Memory → Verses → All Verses. If you are inside a collection, choose My collections first.",
      "Clear the search with × and choose Reset filters if shown. Try the reference or a short phrase. If no results appear, choose Clear search and filters.",
      "Check Archive. Clear any search there and expand the verse. Choose Restore on desktop or … → Restore to reviews on a phone."
    ]
  },
  {
    id: "missing-writing",
    topic: "Journal", title: "Why is my writing missing on another device?", privacy: true, target: "account", fix: true,
    keywords: "sync cloud offline lost draft account",
    steps: [
      "Keep the original screen open if a save is pending. Check the save message before refreshing or signing out.",
      "Check that both devices use the same account. A local guest profile on one device does not sign you in on another.",
      "Open Account → Privacy & data and check Writing sync. A draft saved only on one device may still need to be submitted from that device. Unlock the journal if prompted."
    ]
  },
  {
    id: "guest-account",
    topic: "Account", title: "Can I use the app without signing in?", target: "account",
    keywords: "guest local profile email confirmation code username create register signup free name",
    steps: [
      "You can start with a local profile. To use your account on other devices, open Account and create a free account with an email address.",
      "Enter the confirmation code sent to your email. If you already have a username account, use your existing sign-in details.",
      "In Account, open Personal details to change the name shown in the app."
    ]
  },
  {
    id: "encryption",
    topic: "Privacy", title: "What does journal encryption protect?", target: "account",
    keywords: "privacy security encrypted data private notes shared copies backups",
    steps: [
      "In Account → Privacy & data, check the Journal privacy panel. Encryption covers personal entries (including titles and references), study answers, drafts, review notes, private encouragements, bookmark notes and memory verse notes.",
      "Passage references, dates and account details remain visible to the service. For example, the reference Mark 1:16–20 can remain visible while your written reflection is encrypted.",
      "Posting an insight sends a separate readable copy to the people you choose. Edit shared copies in Community. Older backups and previously shared copies may remain readable after setup."
    ]
  },
  {
    id: "setup-encryption",
    topic: "Privacy", title: "How do I set up journal encryption?", target: "account",
    keywords: "turn on enable encrypt set up protect signup skip later existing writing",
    steps: [
      "Save open drafts and close other sessions. Sign in and open Account → Privacy & data → Set up journal encryption. At signup, you can choose Skip for now and return here later.",
      "Save the new journal recovery key in a password manager you can access separately from this device. Enter the saved key again to confirm it. Never send it to support.",
      "If offered, enter your current account password for automatic unlock at web sign-in, or choose Use recovery key only. With key-only setup, keep the saved key available for new devices.",
      "Choose Encrypt existing and future writing. Keep the screen open while your device processes saved entries. If interrupted, unlock again to resume."
    ]
  },
  {
    id: "recovery-key",
    topic: "Privacy", title: "Where can I find my journal recovery key?", target: "account", fix: true,
    keywords: "lost forgot missing show view retrieve backup copy password",
    steps: [
      "Check the password manager or other safe place where you saved the key during setup. A password reset code or account recovery code cannot unlock your journal.",
      "If you linked your journal to your account password, open Account → Privacy & data on the web. When Show recovery key is available, open it, enter your account password and choose Confirm and show key.",
      "Save the key privately and choose Hide recovery key. It also hides automatically after one minute. Key-only journals do not offer this password-based option.",
      "If you have lost the key, keep any working session open while you check your options. Resetting your account password alone cannot restore access to encrypted writing."
    ]
  },
  {
    id: "disable-encryption",
    topic: "Privacy", title: "How do I turn off journal encryption without resetting my password?", target: "account",
    keywords: "disable remove decrypt encryption current recovery key",
    steps: [
      "Turning off encryption sends existing writing to the service in readable form. People with database access may be able to read synced writing and backups. If you only want to stop uploads, change Writing sync instead.",
      "Save drafts and close other sessions. Open Account → Privacy & data, unlock the journal and check that Writing sync is on. For a password-linked journal, use the web app.",
      "Expand How to turn off journal encryption and choose Turn off journal encryption. Enter your current account password if requested and the journal recovery key. Your account password stays the same.",
      "Choose Decrypt writing and turn off encryption. Check that encryption is off and keep your old key for encrypted backups. Large journals may exceed the size limit."
    ]
  },
  {
    id: "writing-sync",
    topic: "Privacy", title: "How do I turn writing sync on or off?", target: "account",
    keywords: "change enable disable cloud uploads consent local only stop syncing",
    steps: [
      "Writing sync controls whether personal writing can be uploaded. Encryption controls how eligible writing is protected. Open Account → Privacy & data and select Writing sync to check your choice.",
      "To allow uploads, read the information and choose I consent to saving and syncing my writing. To stop future uploads, choose Turn off writing sync. Existing records stay in place.",
      "You can keep reading the Bible with sync off. A local recovery copy may remain on this device. Check the save message before leaving a draft, especially if you plan to switch devices."
    ]
  },
  {
    id: "auto-lock",
    topic: "Privacy", title: "How do I lock my journal or change auto-lock?", target: "account",
    keywords: "automatic timeout inactivity fifteen minutes idle sign out",
    steps: [
      "Save unfinished writing. In Bible or Memory, tap the open padlock beside the theme and choose Lock now. Tap the closed padlock to unlock. In Bible focus mode, the padlock is beside Exit focus mode. You can also lock from Account → Privacy & data.",
      "To change the timer, unlock your journal and expand Auto-lock. Select Lock after 15 minutes to switch the inactivity timer on or off.",
      "Signing out or restarting locks the journal. With the timer off, anyone using your open session could read your writing until you lock it or leave the session."
    ]
  },
  {
    id: "sign-in-unlock",
    topic: "Privacy", title: "Can signing in unlock my journal automatically?", target: "account",
    keywords: "link account password sign in automatic login browser",
    steps: [
      "On a trusted browser, unlock your journal in Account → Privacy & data. If your password already opens the journal at sign-in, no further setup is needed.",
      "If Account password is offered, open it, enter your current password and choose Enable sign-in unlock. Keep your recovery key for password resets.",
      "If you see Unlock with sign-in instead, choose Enable on this browser. Enter your current sign-in password twice and choose Save on this browser. This option is local to the browser. Use Update saved unlock if you change your password."
    ]
  },
  {
    id: "quick-unlock",
    topic: "Privacy", title: "How do I set up or remove a passkey for quick unlock?", target: "account",
    keywords: "passkey face id touch id biometric fingerprint device passcode remember forget",
    steps: [
      "On a trusted device, unlock your journal and open Account → Privacy & data → Quick unlock on this device.",
      "Choose Set up passkey unlock on the web or Set up device unlock where offered. Follow the device prompt. You may be offered Face ID, Touch ID or a passcode.",
      "Set up each trusted browser separately. Keep your journal recovery key even if your password manager syncs the passkey.",
      "To stop using quick unlock here, choose Remove passkey unlock or Forget this device. Journal encryption stays on."
    ]
  },
  {
    id: "repair-passkey",
    topic: "Privacy", title: "Why didn’t passkey verification unlock my journal?", target: "account", fix: true,
    keywords: "forgot lost repair passkey failed quick unlock not working broken locked",
    steps: [
      "In the affected browser, open Account → Privacy & data. Choose Use password instead or Use recovery key instead, whichever appears, and unlock manually.",
      "Open Quick unlock on this device and choose Repair passkey unlock. Verify with the same passkey to refresh this browser’s saved key.",
      "After repair succeeds, save your work and choose Lock now to test quick unlock. If repair is unavailable, keep using your usual manual unlock method."
    ]
  },
  {
    id: "encryption-error",
    topic: "Privacy", title: "What if encryption setup stops or fails?", target: "account", fix: true,
    keywords: "retry interrupted too large incomplete encrypting entries error frozen",
    steps: [
      "Keep your saved recovery key. Check your connection, then reopen Account → Privacy & data to see the current status before trying again.",
      "If conversion was interrupted, unlock the journal again. Choose Retry encryption if offered and keep the screen open.",
      "If setup reports a study or draft is too large, use Feedback to report the error. Leave out your writing, passwords, codes and recovery key."
    ]
  },
  {
    id: "delete-account",
    topic: "Privacy", title: "How do I check my saved data or request account deletion?", target: "account",
    keywords: "delete remove data cancel request privacy policy terms",
    steps: [
      "Sign in and open Account → Privacy & data → Your saved data. Unlock if prompted. The summary shows what is saved without displaying your private notes.",
      "To request deletion, read Before requesting deletion under Account deletion. Choose Request account deletion. Choose Go back to stop, or Confirm deletion request to submit it for administrator review.",
      "While the request is pending, choose Cancel request if you change your mind. Turning off writing sync alone does not request deletion."
    ]
  },
  {
    id: "reset-password",
    topic: "Account", title: "What if I forgot my account password?", target: "account", fix: true,
    keywords: "reset password email sign in login recovery code",
    steps: [
      "If you use journal encryption, locate your journal recovery key before resetting your password. A reset code is for your account and cannot decrypt your writing.",
      "At sign-in, select “Need help signing in?” to see both recovery options. Choose Reset password by email if available. Enter the email used to create the account and choose Send reset code.",
      "Enter the emailed code and your new password, then choose Reset password. Username-only accounts cannot receive email resets. Use a saved account recovery code if that option is available to you."
    ]
  },
  {
    id: "browse-locked",
    topic: "Privacy", title: "Which tabs can I browse while locked?", target: "account", preview: "privacy",
    keywords: "browse locked tabs community private writing",
    steps: [
      "Open Account, expand Privacy & data and unlock your journal. Scroll to Browse while locked.",
      "Tick the tabs you want available while locked. For example, ticking Memory lets anyone using this signed-in device see your verses and practise them. Private notes still require an unlock.",
      "Leave the choices on this device, or choose Sync these choices across devices to apply them elsewhere. If the settings already sync, changes apply to your other signed-in devices too."
    ]
  },
  {
    id: "saved-data",
    topic: "Account", title: "What is saved and who can see it?", privacy: true, target: "account",
    keywords: "privacy encryption data delete terms recovery key",
    steps: [
      "Your saved work can include studies, notes, memory verses, bookmarks, reading progress and preferences. Review Writing sync and Journal encryption under Account → Privacy & data.",
      "Posting an insight creates a separate copy for the people you chose. Edit shared copies separately in Community.",
      "Read Privacy and Terms for details. You can request account deletion from Account."
    ]
  },
  {
    id: "community-friends",
    topic: "Community", title: "How do I add a friend or accept a friend request?", target: "accountability",
    keywords: "add a friend friend code account email pending friend requests accept decline cancel remove",
    steps: [
      "Sign in and open Community → Connections. For a one-to-one conversation, choose Add a friend. For a group discussion, create or join a private circle instead.",
      "Ask your friend to choose Share my code. Enter their code, or choose Email and enter the address they use for their account. Choose Send friend request.",
      "Requests appear in the app. An email lookup doesn’t confirm whether an account exists. If the other person has already sent you a request, sending one back connects you.",
      "Under Pending friend requests, choose Accept or Decline for a request you received. Choose Cancel to withdraw one you sent. Once connected, both of you can see each other’s account email if available.",
      "Under My friends, select someone’s name to mute their alerts or remove them. Muting keeps the friendship. Neither action gives anyone access to your journal."
    ]
  },
  {
    id: "community-invites",
    topic: "Community", title: "How do I use an invitation link or QR code?", target: "accountability", fix: true,
    keywords: "QR code scan invitation link invite not working invalid expired replace code camera clipboard",
    steps: [
      "For a friend request, open Community → Connections → Share my code. For a group, use the three dots beside your circle or open the circle and choose Settings.",
      "Choose Copy link to send a private message, or Show QR code for someone nearby. A friend link lets someone request a connection. A circle link lets anyone who has it join after signing in.",
      "To accept an invitation, open the link or scan the QR code with your phone camera. Sign in on that page. Check who sent it before choosing Send friend request or Join circle. Opening the link alone does neither.",
      "If you refreshed the page or changed browsers, reopen the original link. If scanning fails, ask for the code and enter it under Add a friend or Join a circle.",
      "If a circle invitation was shared too widely, ask the owner to choose Settings → Replace code. The old link, QR code and invite code stop working. Existing members keep access."
    ]
  },
  {
    id: "community-privacy",
    topic: "Community", title: "Who can see my Community posts and private writing?", target: "accountability", privacy: true,
    keywords: "who can see my posts journal private writing audience public shared copies encryption email",
    steps: [
      "Adding friends or joining a circle gives no one access to your journal. Choose Save privately to keep an encouragement to yourself. To start this way each time, open the bell → Community preferences → Start encouragements privately.",
      "Before choosing Post, check the names and Scripture reference. The service and selected recipients can read the shared copy, even when journal encryption is on. Leave out private details about other people.",
      "For example, if you post to two friends, each gets a separate conversation. If you post to a circle, members who were there when you posted can discuss it together while they remain members.",
      "In History, check the audience before editing or removing a shared post. Editing your original study does not update a separate insight you posted.",
      "My list is personal, but shared prayer requests and updates are readable by the service and their audience. The author sees how many people are praying without their names.",
      "Accepted friends can see each other’s account email when available. Only the circle owner can open the member list. Other members can see your name when you post or reply."
    ]
  },
  {
    id: "community-circles",
    topic: "Community", title: "How do I manage or post to a private circle?", target: "accountability",
    keywords: "group membership discussion invite code QR scan invitation link rename replace remove member leave delete circle",
    steps: [
      "Open Community → Connections. Choose Create a circle, enter a name and choose Create circle. Share the invitation privately.",
      "Have a code? Choose Join a circle, enter the circle invite code and choose Join circle. Under My private circles, choose Open discussion or use the three dots for Settings.",
      "Discussion shows posts shared during your current membership. Reply or react under a post. Choose Write to circle to start an encouragement, check the audience and choose Post.",
      "If you already have a draft, Continue your draft keeps its audience. Select the circle yourself before posting.",
      "In Settings, choose Copy link or Show QR code. Anyone with the link or code can join after signing in. Share privately. You can leave here. Owners can rename or delete the circle. Replace code invalidates the old code, link and QR code.",
      "Only the owner can open Members. Removing someone also replaces the code. Other members keep access and existing replies may remain visible."
    ]
  },
  {
    id: "community-overview",
    topic: "Community", title: "How do I get started in Community?", target: "accountability",
    keywords: "connections friends invite code circles encouragement history private plus quick actions menu",
    steps: [
      "Select the plus button at the top of Community to write an encouragement. When signed in, you can also share a prayer request, add a friend, create a circle or join one from any Community tab.",
      "Choose Save privately to keep an encouragement to yourself. Sign in to share with others and unlock your journal if prompted.",
      "In Connections, choose Add a friend for one-to-one sharing. Choose Create a circle or Join a circle for a group. Expand How connections work to compare who can see each conversation.",
      "Return to Community and check who you selected before sharing. Open Shared with me to reply, or Prayer requests to build your prayer list.",
      "In History, tap your own entry to see its actions. Each shared copy has its own replies and reactions.",
      "Unread counts beside the collapsed sections reflect alerts in the bell. Open an alert there to mark it as read."
    ]
  },
  {
    id: "notification-centre",
    topic: "Troubleshooting", title: "How do I use the Notification Centre?", target: "home",
    keywords: "notification center badge exclamation mark sync offline phone desktop reading plan pending changes drafts connection", preview: "notifications",
    steps: [
      "Open the Notification Centre using the bell at the top of the app. A number or dot indicates unread Community alerts. An exclamation mark means something on this device needs attention.",
      "Under Needs attention, check the message before leaving the app. The app reconnects automatically. Connection restored means you’re connected again. Check that pending changes have saved before closing the app. If a study draft is waiting, keep it open and choose Retry draft sync when connected.",
      "If reading progress differs between devices, check that both use the same account. On the device with pending reader changes, choose Review changes or Unlock to review.",
      "When Reader changes need attention appears, Reload saved version discards this device’s pending reader copy. Keep this device copy instead replaces the saved version after confirmation. Check which copy includes your latest work before choosing.",
      "Open Notification settings. Under Display & privacy, turn off Community badges or Show alert previews on this device. With previews off, select Show alerts this time to read them until you close the centre. Sync warnings stay visible until resolved.",
      "Choose Notification settings → Community preferences to change alert categories across devices. Turning a category off clears its alerts. Your posts, prayers and connections stay in place."
    ]
  },
  {
    id: "community-notifications",
    topic: "Community", title: "How do I read or turn off Community notifications?", target: "accountability",
    keywords: "alerts badge bell mute unread notifications settings dot preferences privacy layout private encouragement prayer reminder",
    steps: [
      "When badges are on, a dot beside Community or More means you have unread activity. Sign in, unlock your journal if needed and open the Notification Centre using the bell beside the theme control.",
      "An exclamation mark on the bell means something needs attention on this device. Check your connection or review pending reader changes. Resolved warnings disappear automatically.",
      "Unread alerts appear under New. Expand Earlier to revisit read alerts. Open an alert to view a post, prayer or your Friends list. Choose Mark all as read to remove the unread indicator. Repeated activity is grouped in a list of up to 25 alerts.",
      "In Connections, select Unread on a friend or circle card to see recent alerts. Open an alert to mark it as read. Circle activity appears with the group, even if the person is also a friend.",
      "Under the bell, choose Notification settings → Community preferences. Turning off an alert category clears its alerts on all your devices.",
      "To mute one person, open Connections → My friends and select their name. This includes their activity in circles. To mute a circle, choose My private circles → the circle → Settings. Muting clears matching alerts and keeps your connections intact.",
      "Turn on Start encouragements privately to hide posting options until you choose who to share with. Save privately keeps the entry for you.",
      "Daily prayer reminder and Remember my layout apply to this device. The layout remembers your tab, activity filters and open prayer and sharing panels. It never chooses a recipient for you.",
      "Notifications appear only in the app. Clearing them leaves your posts, prayers and connections unchanged."
    ]
  },
  {
    id: "community-replies",
    topic: "Community", title: "How do I reply to a shared post?", target: "accountability",
    keywords: "conversation reply replies friends circles shared with me edit delete",
    steps: [
      "Open Community → Shared with me. Choose Direct or a private circle to see shared encouragements and study insights.",
      "Choose Reply or View replies. For your own shared posts, look in Recent activity or History. Each friend has a separate conversation.",
      "Check who can read your reply before choosing Send reply. Circle replies are visible to current members who were there when the post was shared. Shared text is readable by the service.",
      "Choose Edit reply or Delete reply under your own message. Deleting the original post removes its replies. Private encouragements have no conversation."
    ]
  },
  {
    id: "community-prayers",
    topic: "Community", title: "How do I share a prayer request or keep a prayer list?", target: "accountability",
    keywords: "prayer requests praying answered prayers reminder updates private my list active count remove reopen",
    steps: [
      "Sign in and open Community → Prayer requests → Active. You’ll see your own active requests and those shared with you. If you have no one to share with yet, choose Open connections.",
      "Choose New prayer request and select up to ten accepted friends or one private circle. Check the audience before choosing Share request. The service and your chosen recipients can read it. For a prayer only you should read, use your Journal.",
      "Your requests go into My list automatically. Choose Add to my prayer list on someone else’s request. Only you can see your list. The author sees a count of people praying, without names. Remove from my list lowers that count and keeps the original request in Active.",
      "The Praying reaction on an encouragement is separate. It does not save anything to My list. For a reminder when you open Community, turn on Daily prayer reminder in My list on this device.",
      "On your own active request, choose Add update or Mark answered. You can include an answer before confirming. Answered requests move out of Active and My list. Open Answered to revisit them or reopen your own. Delete request removes it and its updates for everyone."
    ]
  },
  {
    id: "community-scripture",
    topic: "Community", title: "How do I open a Bible reference in Community?", target: "accountability",
    keywords: "verse Scripture link passage bookmark context memory encouragement",
    steps: [
      "In Community or History, tap an underlined reference such as Philippians 4:6–7. It opens in your preferred Bible translation.",
      "Choose Read in context to see the whole chapter with the cited verses highlighted. The actions still apply to the original reference.",
      "Open in Bible takes you to the passage. Start a study opens a guided study and prompts you if you have unfinished work.",
      "Choose Bookmark to save the reference, or Add to Memory to review your collection choices before saving. The post itself stays in Community."
    ]
  },
  {
    id: "share-insight",
    topic: "Community", title: "How do I share a study insight privately?", target: "accountability", preview: "share",
    keywords: "encouragement post friends invite circle history edit delete",
    steps: [
      "In Community, open Connections. If you have no connections yet, add a friend by code or email and wait for them to accept, or join a private circle.",
      "On the Study review screen, expand Shareable insight. Write a separate message, leaving out private notes. Choose friends or a circle. Check the names and your message before choosing Post insight.",
      "Open Community and choose History to find the post."
    ]
  },
  {
    id: "resources",
    topic: "Resources & printing", title: "Where are the worked examples and blank sheets?", target: "resources", preview: "resources",
    keywords: "printable worksheets PDF church groups free guides",
    steps: [
      "Open Resources and choose Study by Bible book. Select a book to see how a study question is answered from a specific passage.",
      "For a blank sheet, return to Resources and choose Printable worksheets. Choose a worksheet, download the PDF and fill it in or print it."
    ]
  },
  {
    id: "worksheet",
    topic: "Resources & printing", title: "How do I print a worksheet for my passage?", target: "bible",
    keywords: "study phone mobile save files",
    steps: [
      "Select verses in Bible and choose Print. On a phone, tap More first. In Study, open Study actions (••• at the top) and choose Print worksheet for the passage or Print selected worksheet for just the selected verses.",
      "Choose the method and worksheet options. Open the sheet and check the reference before printing.",
      "On a phone, use the browser menu or Share to find Print or Save to Files, depending on your device."
    ]
  },
  {
    id: "memory-cards",
    topic: "Resources & printing", title: "How do I print memory cards?", target: "memory",
    keywords: "Word download collection pocket large",
    steps: [
      "Open Memory and open the top three-dot menu beside Add verses (+). Choose Print cards.",
      "Select the verses or collection, card size and number of copies.",
      "Download the Word document and open it in Word, Pages or Google Docs to adjust and print. On a phone, check the document’s Share menu for printing options."
    ]
  },
  {
    id: "pin-entry",
    topic: "Journal", title: "How do I pin an entry so I can find it again?", target: "journal",
    keywords: "favourite favorite star unpin saved studies",
    steps: [
      "In Journal, find the entry in Entries and select its outlined star. A filled star marks a pinned entry.",
      "Use Filters to find pinned entries. Select the filled star to unpin an entry without deleting it."
    ]
  },
  {
    id: "meditation",
    topic: "Memory", title: "How do I save a meditation to Journal?", target: "memory",
    keywords: "meditate reflection prayer verse",
    steps: [
      "Open Memory → Verses, choose All Verses or a collection, open a verse and select Meditate.",
      "Read the surrounding passage before you write. For example, read Psalm 23 before reflecting on how the shepherd cares for the speaker in verse 4.",
      "Answer the prompts, then choose Save meditation. Open Journal and filter for meditations to revisit it."
    ]
  },
  {
    id: "seasonal-memory",
    topic: "Seasons", title: "How do I add seasonal verses to Memory?", target: "memory",
    keywords: "Advent Christmas Holy Week Easter seasonal memory collections",
    steps: [
      "In Memory, find Seasonal memory collections and choose Explore. Select Advent, Christmas, Holy Week or Easter.",
      "Choose Read beside a passage to see its context and a question. Choose Add all verses to save the set. Confirm the suggested collection, edit the new name or choose another existing collection.",
      "For one passage, choose Add verse. Select All Verses only or an existing collection, then choose Save verse. To create a collection, choose New collection, enter a name and choose Create and add.",
      "For a saved passage, choose Add to collection. Its translation, private notes and review schedule stay the same.",
      "Dismiss hides the panel without removing saved verses. To restore it, open Account → App preferences → Seasonal preferences and turn on Seasonal memory collections.",
      "If all the passages are archived, restore a passage in Memory → Archive before adding the collection."
    ]
  },
  {
    id: "seasonal-plan",
    topic: "Seasons", title: "Can I start a seasonal reading plan at another time of year?", target: "plans",
    keywords: "Advent Christmas Holy Week Easter seven days",
    steps: [
      "Open Plans → Browse plans and find the seasonal group. The plans are available year-round, even when seasonal suggestions are off.",
      "Preview the readings, then choose Follow and confirm the start details. Use Resume to continue a paused plan from your saved progress."
    ]
  },
  {
    id: "seasonal-studies",
    topic: "Seasons", title: "Where can I find seasonal studies?", target: "resources",
    keywords: "Christmas Advent Easter Holy Week reading plans memory verses",
    steps: [
      "Open Resources → Seasonal studies to explore Advent, Christmas, Holy Week or Easter at any time of year.",
      "Choose the season you want, then look through its readings and memory verses."
    ]
  },
  {
    id: "seasonal-settings",
    topic: "Seasons", title: "How do I turn off seasonal artwork or notices?", target: "account", preview: "seasons",
    keywords: "decorations theme notifications suggestions seasonal preferences",
    steps: [
      "In Account, expand App preferences and open Seasonal preferences.",
      "Turn off Seasonal themes to restore the usual Home artwork. Turn off Seasonal notifications to stop the in-app notices. You can keep reading and memory suggestions on."
    ]
  },
  {
    id: "blank-screen",
    topic: "Troubleshooting", title: "What if the screen goes blank or the app won’t load?", target: "home",
    keywords: "white blank page screen frozen stuck loading crash after passkey unlock journal study browser refresh not working",
    steps: [
      "If you still see an unsaved answer, keep that screen open and copy the answer somewhere private first. If the app offers Try again, choose it once.",
      "On the web, open biblestudytutor.org in a new tab in the same browser. Check your connection and open the affected tab again. Leave the original tab open until you’ve checked your work.",
      "Keep your browser data and saved passkey. If the problem returns, send feedback with the screen name, browser and last action, such as “Study went blank after passkey verification”. Leave out passwords, recovery keys and private writing."
    ]
  },
  {
    id: "study-save-error",
    topic: "Troubleshooting", title: "Why won’t my study save to Journal?", target: "study",
    keywords: "cannot not saving save failed stuck draft submit pending offline error lost answers",
    steps: [
      "Keep Study open. If you see Saving draft, wait for the status to change. If saving stalls, copy any unsaved answers somewhere private before refreshing or signing out.",
      "A draft lets you resume later. To finish, write at least one response, choose Review study after the last step, then Save study.",
      "If writing sync is off, you can enable it in Account → Privacy & data if you want to sync your writing. If the connection failed, reconnect and try saving again. Look for Saved to Journal before leaving."
    ]
  },
  {
    id: "bible-search-empty",
    topic: "Troubleshooting", title: "Why did my Bible search return no results?", target: "bible",
    keywords: "find verse bible search scripture missing no matches nothing not working filters words",
    steps: [
      "Open Search Scripture in Bible. On a phone, expand Search criteria. Check whether a book or Testament filter is excluding the passage.",
      "Try two distinctive words, such as good shepherd. Choose All words to find both words even if the order differs, or Any words to broaden the search.",
      "Translations may use different wording. Check the translation shown by Search Scripture and try a shorter phrase from that translation."
    ]
  },
  {
    id: "memory-continue",
    topic: "Troubleshooting", title: "Why can’t I continue or finish a memory verse?", target: "memory",
    keywords: "stuck practice practise missing button continue finish verse step 2 3 incorrect answers blanks hints",
    steps: [
      "In Step 2, fill in every second word. In Step 3, fill in the whole verse. Check each blank against the saved wording of the verse.",
      "Choose Show hints to check a word you can’t recall. Correct any remaining blanks. Continue appears when Step 2 is correct, and Finish verse appears when Step 3 is correct.",
      "Choose Finish verse to save your review. If saving fails, your answers stay in place. Choose Try again to retry the save. Repeat starts the current step again.",
      "On a phone, use Check answers to jump to a missed word. If the keyboard covers the buttons, dismiss it and scroll below the blanks. End review on mobile or Stop on desktop keeps completed reviews. Unfinished verses stay due."
    ]
  },
  {
    id: "missing-plan",
    topic: "Troubleshooting", title: "Why is my reading plan missing from Active plans?", target: "plans",
    keywords: "plan disappeared not showing lost progress paused finished completed restore",
    steps: [
      "Check Completed plans first. If you finished the last day, look for your plan there.",
      "If you paused the plan, find it under Browse plans and choose Resume to keep your progress. Starting over begins a new run.",
      "If you switched devices, check that you’re signed in to the same account. If you used a guest profile, return to the original browser on that device."
    ]
  },
  {
    id: "print-trouble",
    topic: "Troubleshooting", title: "Why didn’t my worksheet or memory cards print?", target: "resources",
    keywords: "print printing pdf download file missing blocked popup word document phone mobile",
    steps: [
      "Check your browser’s Downloads list and any new tabs. A worksheet may open as a preview. Choose Print in the preview or use the browser’s print command.",
      "Memory cards download as a Word document. Open the file in Word, Pages or Google Docs, check the page layout and print from there.",
      "On a phone, open the downloaded file and look for Print in the Share menu. For a blank study sheet, open Resources and choose Printable worksheets."
    ]
  },
  {
    id: "feedback-trouble",
    topic: "Troubleshooting", title: "How do I report a problem if feedback won’t send?", target: "home",
    keywords: "contact support bug report feedback cannot send disabled button error message",
    steps: [
      "Choose Bug for a broken feature or Confusing for unclear instructions. Describe the screen, what you tried and what happened. Leave out private writing, passwords and recovery keys.",
      "Send feedback becomes available when your message contains 8–2,000 characters. Spaces at the beginning and end don’t count.",
      "Check your connection and wait for your profile to load. Allow 15 seconds between messages. Each profile can send up to 20 messages in 24 hours. If you reach that limit, keep a copy and try later."
    ]
  },
  {
    id: "focus",
    topic: "Troubleshooting", title: "How do I make more room for reading or writing?", target: "study", preview: "space",
    keywords: "crowded screen focus mode panels hide mobile",
    steps: [
      "Open Study actions (••• at the top) and choose Turn study focus mode on. Use the same menu to turn it off. On a phone, switch between Scripture and Notebook without leaving your step.",
      "On a phone, open Search Scripture in Bible. After setting your filters, tap Search criteria again to hide the options and make room for the results."
    ]
  }
]);

export type HelpGuideId = typeof helpGuides[number]["id"];

export function getHelpGuide(id?: HelpGuideId) {
  return id ? helpGuides.find(guide => guide.id === id) : undefined;
}

export type HelpFilter = HelpTopic | "Popular" | "All";

function normalise(text: string) {
  return text.toLowerCase().replace(/colour/g, "color").replace(/memorise/g, "memorize")
    .replace(/practise/g, "practice").replace(/set[ -]?up/g, "set up").replace(/(?:sign|log)[ -]?in/g, "login")
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
    .replace(/\bpop up\b/g, "popup")
    .replace(/\b(verse|tip|friend|note|highlight|tooltip)s\b/g, "$1")
    .replace(/\bstudies\b/g, "study").replace(/\bforgotten\b/g, "forgot")
    .replace(/\bget (.+?) back\b/g, "recover $1");
}

const index = helpGuides.map(guide => ({
  guide,
  title: normalise(guide.title).split(" "),
  keywords: normalise(guide.keywords ?? "").split(" "),
  text: normalise([guide.title, guide.topic, guide.privacy ? "privacy" : "", guide.keywords, ...guide.steps].join(" "))
}));
const fillers = new Set("a an the how do i can my did to in on is for why where what are does me of im it cant wont these those this that with please want dont get".split(" "));

export function findHelpGuides(filter: HelpFilter, query: string) {
  const words = normalise(query).split(" ").filter(Boolean);
  if (!words.length) return helpGuides.filter(guide =>
    filter === "All" || guide.topic === filter ||
    (filter === "Popular" && guide.popular) ||
    (filter === "Troubleshooting" && guide.fix) ||
    (filter === "Privacy" && guide.privacy)
  );

  const terms = words.filter(word => !fillers.has(word) || (word === "on" && words.includes("turn")));
  const required = terms.length ? terms : words;
  const phrase = " " + required.join(" ") + " ";
  const problem = words.some(word => ["cant", "wont", "cannot", "missing", "lost", "failed", "not", "forgot"].includes(word));
  return index.filter(item => required.every(word => item.text.includes(word)))
    .map(({ guide, title, keywords }) => ({
      guide,
      // A direct match in the title or search terms beats a passing mention in the steps.
      score: required.reduce((score, word) =>
        score + (title.includes(word) ? 4 : keywords.includes(word) ? 2 : 0), 0)
        // A phrase such as "missing draft" is more specific than two scattered matches.
        + (required.length > 1 && [title, keywords].some(tokens => (" " + tokens.join(" ") + " ").includes(phrase)) ? 5 : 0)
        + (required.every(word => title.includes(word) || keywords.includes(word)) ? 5 : 0)
        + (guide.popular ? 1 : 0)
        + (problem && (guide.topic === "Troubleshooting" || guide.fix) ? 3 : 0)
    }))
    .sort((a, b) => b.score - a.score)
    .map(item => item.guide);
}
