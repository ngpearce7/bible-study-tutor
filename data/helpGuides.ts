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
    keywords: "insert scripture bible verses popup pop up missing quote reference text",
    steps: [
      "In a Study answer, type Psalm 1:1 or a range like John 3:16-17. Pause with the cursor just after the last digit.",
      "Choose Insert to add the passage in your selected translation. Choose × to keep just the reference.",
      "No prompt? Open the editor gear, untick “Disable scripture insert popup” and choose Save. On a phone, expand Editing tools to find the gear."
    ]
  },
  {
    id: "saved-studies",
    topic: "Journal", title: "Where are my saved studies and notes?", target: "journal", popular: true, fix: true, preview: "journal",
    keywords: "lost missing draft find older notes go entries reflections meditation encouragement pinned",
    steps: [
      "Open Journal and clear any filters. Search for the passage or a phrase you wrote. Use Filter to narrow the list to studies, drafts or another type of entry.",
      "Know when you wrote it? Try Calendar. Remember the passage? Use Scripture to browse by book and chapter.",
      "If you chose Note in Bible, return to the passage and look for the note icon. A verse note and a bookmark are saved separately."
    ]
  },
  {
    id: "start-plan",
    topic: "Plans", title: "How do I start a reading plan?", target: "plans", popular: true, preview: "plans",
    keywords: "choose follow multiple current daily schedule",
    steps: [
      "In Plans, expand a category under Browse plans. Open a plan to compare the number of days, daily reading time and passages.",
      "Choose Follow and confirm the start details. You can follow several plans. Each has its own progress under Active plans.",
      "Choose a day, then Open in Bible to read or Study to explore the passage. Back in Plans, choose Mark complete for that day."
    ]
  },
  {
    id: "unlock-journal",
    topic: "Account", title: "How do I unlock my journal?", privacy: true, target: "account", popular: true, fix: true, preview: "unlock",
    keywords: "encryption locked journal password private writing passkey recovery key",
    steps: [
      "Open Account → Privacy & data and find Journal encryption. You can also open Journal to see the unlock prompt.",
      "Confirm quick unlock on your device, or use your password or journal recovery key when offered. Choose Unlock journal after entering it.",
      "Once unlocked, return to your writing. Keep your recovery key private. Never include it or your password in feedback."
    ]
  },
  {
    id: "translation",
    topic: "Account", title: "How do I change my Bible translation?", target: "account", popular: true, preview: "translations",
    keywords: "version BSB WEB KJV language",
    steps: [
      "In Account, expand App preferences and find Bible translations.",
      "Choose BSB, WEB or KJV. Open Bible to read the passage in your chosen translation. You can also set your light or dark appearance in App preferences."
    ]
  },
  {
    id: "first-study",
    topic: "Getting started", title: "What should I try first?", target: "bible", popular: true, preview: "first",
    keywords: "beginner new first study read home menu",
    steps: [
      "Open Bible and choose Mark 1. Read verses 16–20 and notice whom Jesus calls and how they respond.",
      "Select verse 16, then verse 20 to include the whole passage. Choose Study to work through it one step at a time.",
      "For example, in your observations you might write that Simon and Andrew leave their nets, while James and John leave their father in the boat.",
      "Choose Review study after the final step, then Save study. Look for the finished entry in Journal."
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
      "Choose Help near a task for guidance on that screen. Full help opens this page. In the Study editor, choose Tips for writing shortcuts."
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
    steps: [
      "Choose Old Testament or New Testament, then a book and chapter. For Psalm 23, choose Old Testament, Psalms, then 23.",
      "Use Previous and Next to move between chapters. Choose Mark Chapter Read to record the chapter.",
      "A plan highlight shows that a reading overlaps this chapter. To record a plan day too, use Mark complete on the day in Plans."
    ]
  },
  {
    id: "scripture-search",
    topic: "Bible", title: "How can I find a verse without its reference?", target: "bible", preview: "search",
    keywords: "search scripture word phrase theme question testament",
    steps: [
      "Expand Search Scripture. Try a phrase you remember, such as good shepherd, or enter a theme or question.",
      "Choose Search. To narrow your results, set a book, Testament or match type. On a phone, open Search criteria to see these options.",
      "Choose Read to see the verse in its chapter, or Study to work through the passage."
    ]
  },
  {
    id: "verse-actions",
    topic: "Bible", title: "Should I highlight, bookmark or add a note?", target: "bible", fix: true,
    keywords: "select range save passage verse icon",
    steps: [
      "Select one verse in Bible or Study. To include a range, select the last verse too.",
      "Choose Highlight to mark the words visually, Bookmark to return to the passage, or Note to write about it.",
      "A note icon means a note is attached. If you also want the bookmark icon, choose Bookmark separately."
    ]
  },
  {
    id: "methods",
    topic: "Study", title: "How do I choose a study method?", target: "methods",
    keywords: "SOAP OIA inductive lectio divina READ verse mapping word study",
    steps: [
      "Open Methods to compare the steps. A reading plan tells you what to read each day. A method helps you examine what you read.",
      "Try SOAP for Scripture, Observation, Application and Prayer. Try OIA to focus on Observation, Interpretation and Application.",
      "In Study, choose your passage and method. Read the surrounding verses before deciding what the passage means for you."
    ]
  },
  {
    id: "guided-study",
    topic: "Study", title: "How do I finish and save a guided study?", target: "study", preview: "study",
    keywords: "review steps next questions journal coaching",
    steps: [
      "Choose a passage in Study or select verses in Bible and choose Study. Read the instruction above the answer box.",
      "Answer the current question and choose Next. Use Help at a step if you need another prompt.",
      "After the last step, choose Review study. Check your answers, choose Save study and wait for Saved to Journal before leaving."
    ]
  },
  {
    id: "scripture-style",
    topic: "Editor", title: "How do I change the colour and position of inserted verses?", target: "study", preview: "style",
    keywords: "scripture style formatting bold italic reference front end",
    steps: [
      "Open the gear beside Tips. On a phone, open Editing tools first.",
      "If the controls are greyed out, untick Disable scripture insert popup. Choose bold, italic and a colour for inserted Scripture. Choose At front or At end to place the reference before or after the passage.",
      "Choose Save, then insert a new verse to see the result."
    ]
  },
  {
    id: "formatting",
    topic: "Editor", title: "How do I format text or undo an edit?", target: "study", preview: "format",
    keywords: "highlight underline bold italic list bullets redo",
    steps: [
      "Select your words. On a phone, expand Editing tools. Choose B for bold, I for italics, U for underline or H to highlight.",
      "On desktop, hold H to choose a highlight colour. To make a list, select several lines and choose the bullet list icon.",
      "In the web editor, the curved left arrow undoes an edit. The right arrow restores it."
    ]
  },
  {
    id: "note-starters",
    topic: "Editor", title: "How do I use or customise Note starters?", target: "study", preview: "starters",
    keywords: "customize custom prompts add phrase remove sentence ideas writing",
    steps: [
      "In a Study step, look above the answer box for Note starters. On a phone, expand the heading. Choose a phrase to insert it, then finish the thought in your own words.",
      "To save a reusable phrase, choose Customize on desktop or Edit on a phone. Try “The contrast I notice is…” and choose Add.",
      "Choose Close when finished. Use × beside a custom starter to remove it from the list. Keep private reflections in your answer."
    ]
  },
  {
    id: "highlight",
    topic: "Editor", title: "How do I change the highlighter colour or remove a highlight?", target: "study",
    keywords: "text highlight colour picker background erase clear mobile toolbar",
    steps: [
      "Select words in your Study answer. On a phone, tap the coloured square beside H in the floating toolbar. On desktop, hold H or right-click it.",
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
      "To stop future prompts, open the gear beside Tips. On a phone, expand Editing tools first. Tick Disable scripture insert popup and choose Save.",
      "To bring the prompt back, untick the same box, save and type a new reference. Pause after the last number."
    ]
  },
  {
    id: "writing-area",
    topic: "Editor", title: "How do I make the writing area bigger?", target: "study",
    keywords: "expand editor resize compact size note box space keyboard tips",
    steps: [
      "Above your Study answer, choose Expand writing area for a taller editor. Choose Use compact size to return to the smaller box.",
      "On a phone, collapse Editing tools when you need more room. Tips remains available beside it. If the floating toolbar covers a line, use × on the toolbar to dismiss it."
    ]
  },
  {
    id: "coaching",
    topic: "Study", title: "How do I turn study coaching on or off?", target: "account",
    keywords: "tutor prompts suggestions feedback AI",
    steps: [
      "Sign in and open Account → App preferences → Coaching preference. Select the switch and check whether it says Coaching is on or Coaching is off.",
      "With coaching on, start writing in a Study step to see prompts. These are local suggestions. Check your observations against the passage and its context."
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
    keywords: "review due practise practice meditation hints schedule",
    steps: [
      "Select verses in Bible or Study and choose Memory. For a long passage, use Split into collection when offered.",
      "Open Memory → Verses → All Verses. Open a verse and choose Practice or Review now. Read the verse, choose Ready for Step 2, then supply alternate words and finally all the words.",
      "Use Show hints if you get stuck. Choose Finish verse after the last step and set your next review. Choose Meditate to reflect on the passage separately."
    ]
  },
  {
    id: "collections",
    topic: "Memory", title: "How do I group verses into collections?", target: "memory",
    keywords: "book chapter range bulk review dates",
    steps: [
      "In Memory → Verses, open the three-dot menu and choose New collection. If you have no verses yet, choose Create collection.",
      "For example, keep sections of Psalm 23 together so you can practise a few verses at a time.",
      "Open a collection and use the filter beside search to narrow your verses before changing review dates together."
    ]
  },
  {
    id: "memory-history",
    topic: "Memory", title: "How do I check my memory review history?", target: "memory",
    keywords: "practice progress milestones activity",
    steps: [
      "Open Memory → History to see recent activity. Use the milestones section to choose which goals to track.",
      "For the history of one verse, open Verses, find the verse in All Verses or its collection and choose History.",
      "To practise a verse again, choose Practice or Review now. If it is archived, restore it from Archive first."
    ]
  },
  {
    id: "find-verse",
    topic: "Memory", title: "Why can’t I find a saved verse?", target: "memory", fix: true,
    keywords: "missing lost browse history archived restore",
    steps: [
      "Choose Verses in Memory. Clear your search and filters, then narrow the list by collection, book, chapter or review status.",
      "Check Archive if the verse is missing. Choose Restore to include it in reviews again. History shows previous practice."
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
      "In Account → Privacy & data, check the Journal privacy panel. Encryption covers study answers, drafts, review notes, private encouragements, bookmark notes and memory verse notes.",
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
      "Save unfinished writing. In Account → Privacy & data, choose Lock now to lock this session immediately.",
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
    keywords: "repair passkey failed quick unlock not working broken locked",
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
      "At sign-in, choose Reset password by email if available. Enter the email used to create the account and choose Send reset code.",
      "Enter the emailed code and your new password, then choose Reset password. Username-only accounts cannot receive email resets. Use a saved account recovery code if that option is available to you."
    ]
  },
  {
    id: "browse-locked",
    topic: "Privacy", title: "Which tabs can I browse while locked?", target: "account", preview: "privacy",
    keywords: "browse locked tabs community private writing",
    steps: [
      "Unlock your journal in Account → Privacy & data and find Browse while locked. Select only the tabs you are comfortable leaving visible on this device.",
      "Bible can save reading history, highlights, bookmarks and plan progress. Memory can show verses and collections and save practice progress. Community, where offered, can show friend and circle names.",
      "Private writing still requires an unlock. Choose Sync these choices across devices if offered and you want the same settings elsewhere."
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
    id: "share-insight",
    topic: "Community", title: "How do I share a study insight privately?", target: "accountability", preview: "share",
    keywords: "encouragement post friends invite circle history edit delete",
    steps: [
      "Sign in and add a friend by code or email, or join an invite-only circle. Choose an accepted friend or circle before posting.",
      "On the Study review screen, open the shareable insight, check the text and recipient, then choose Post insight. You can also write an encouragement in Community.",
      "Use Community history to find, copy, edit or remove an encouragement you posted."
    ]
  },
  {
    id: "resources",
    topic: "Resources & printing", title: "Where are the worked examples and blank sheets?", target: "resources", preview: "resources",
    keywords: "printable worksheets PDF church groups free guides",
    steps: [
      "Open Resources and choose Study by Bible book for a worked passage or Study methods to compare approaches.",
      "Choose Printable worksheets for downloadable sheets. For group discussion, try Small groups and churches."
    ]
  },
  {
    id: "worksheet",
    topic: "Resources & printing", title: "How do I print a worksheet for my passage?", target: "bible",
    keywords: "study phone mobile save files",
    steps: [
      "Select verses in Bible and choose Print. In Study, choose Print worksheet for the passage or Print selected worksheet for just the selected verses.",
      "Choose the method and worksheet options. Open the sheet and check the reference before printing.",
      "On a phone, use the browser menu or Share to find Print or Save to Files, depending on your device."
    ]
  },
  {
    id: "memory-cards",
    topic: "Resources & printing", title: "How do I print memory cards?", target: "memory",
    keywords: "Word download collection pocket large",
    steps: [
      "Open Memory and choose the three-dot menu beside Verses, History and Archive. Choose Print cards.",
      "Select the verses or collection, card size and number of copies.",
      "Download the Word document and open it in Word, Pages or Google Docs to adjust and print. On a phone, check the document’s Share menu for printing options."
    ]
  },
  {
    id: "pin-entry",
    topic: "Journal", title: "How do I pin an entry so I can find it again?", target: "journal",
    keywords: "favourite favorite star unpin saved studies",
    steps: [
      "In Journal, find the entry in List and select its outlined star. A filled star marks a pinned entry.",
      "Use Filter to find pinned entries. Select the filled star to unpin an entry without deleting it."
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
      "Choose Read beside a passage to see its context and a question. Choose Add to My collections to save the set or Open saved collection to revisit it.",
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
      "Open Account → App preferences → Seasonal preferences.",
      "Turn off Seasonal themes for the standard Home appearance. Reading suggestions, memory suggestions and Seasonal notifications each have their own switch."
    ]
  },
  {
    id: "focus",
    topic: "Troubleshooting", title: "How do I make more room for reading or writing?", target: "study", preview: "space",
    keywords: "crowded screen focus mode panels hide mobile",
    steps: [
      "In Study, use Focus mode to give your passage and notes more space. Close panels you are not using.",
      "In Bible, collapse the reader controls after choosing a chapter. On a phone, close Search criteria after setting your filters."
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
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

const index = helpGuides.map(guide => ({
  guide,
  title: normalise(guide.title).split(" "),
  keywords: normalise(guide.keywords ?? "").split(" "),
  text: normalise([guide.title, guide.topic, guide.privacy ? "privacy" : "", guide.keywords, ...guide.steps].join(" "))
}));
const fillers = new Set("a an the how do i can my did to in on is for why where what are does me of im it cant wont".split(" "));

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
  return index.filter(item => required.every(word => item.text.includes(word)))
    .map(({ guide, title, keywords }) => ({
      guide,
      // A direct match in the title or search terms beats a passing mention in the steps.
      score: required.reduce((score, word) =>
        score + (title.includes(word) ? 4 : keywords.includes(word) ? 2 : 0), 0)
        + (guide.popular ? 1 : 0)
    }))
    .sort((a, b) => b.score - a.score)
    .map(item => item.guide);
}
