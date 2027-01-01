// Each frame illustrates the corresponding written step. Examples never use profile data.
export type WalkthroughFrame = {
  screen: string;
  focus: string;
  choices?: string[];
  sample?: string;
  checked?: string;
  kind?: "menu" | "field" | "toolbar" | "options" | "status";
};

export const walkthroughs = {
  notifications: [
    { screen: "App header", kind: "toolbar", focus: "Notification Centre" },
    { screen: "Notification Centre", kind: "status", focus: "Needs attention" },
    { screen: "Reader changes on this device", focus: "Review changes" },
    { screen: "Reader changes need attention", kind: "status", focus: "Reader changes need attention" },
    { screen: "Notification Centre", kind: "options", focus: "Notification settings" },
    { screen: "Notification settings", focus: "Community preferences" }
  ],
  compareMethods: [
    { screen: "Methods", sample: "Explore methods", focus: "Compare" },
    { screen: "Compare methods", sample: "OIA", focus: "Change" },
    { screen: "Compare methods · SOAP", sample: "10–20 minutes", focus: "Explore method" }
  ],
  methodExample: [
    { screen: "Methods · OIA", focus: "Explore method" },
    { screen: "Worked example", sample: "Focus · Mark 1:35-39", kind: "status", focus: "Mark 1:29-39" },
    { screen: "Sample answers", focus: "Back to Scripture" },
    { screen: "OIA", sample: "Mark 1:29-39", focus: "Try guided example" }
  ],
  insert: [
    { screen: "Study · Answer", kind: "field", focus: "Psalm 1:1" },
    { screen: "Study · Answer", sample: "Add text for Psalm 1:1", choices: ["Insert", "×"], focus: "Insert" },
    { screen: "Editor settings", kind: "options", choices: ["Disable scripture insert popup"], focus: "Save" }
  ],
  journal: [
    { screen: "Journal", sample: "Mark 1", choices: ["Filters"], focus: "Filters" },
    { screen: "Journal", choices: ["Entries", "Calendar", "Scripture"], focus: "Scripture" },
    { screen: "Journal · Entry actions", kind: "menu", choices: ["Revisit notes", "Archive", "Open in Bible"], focus: "Archive" },
    { screen: "Journal · Archive", kind: "menu", choices: ["Restore", "Open in Bible"], focus: "Restore" },
    { screen: "Bible · Mark 1:16", choices: ["Study", "Highlight", "Note", "More"], focus: "Note" }
  ],
  plans: [
    { screen: "Plans", kind: "menu", choices: ["Active plans", "Browse plans"], focus: "Browse plans" },
    { screen: "Browse plans", sample: "7 days", focus: "Follow" },
    { screen: "Active plans · Day 1", choices: ["Open in Bible", "Study", "Mark complete"], focus: "Mark complete" }
  ],
  unlock: [
    { screen: "Account", kind: "menu", choices: ["App preferences", "Privacy & data"], focus: "Privacy & data" },
    { screen: "Unlock your journal", choices: ["Unlock with passkey", "Use password instead"], focus: "Unlock with passkey" },
    { screen: "Journal privacy", kind: "status", sample: "Keep your recovery key private", focus: "Journal encryption enabled" }
  ],
  translations: [
    { screen: "Account", kind: "menu", choices: ["App preferences", "Privacy & data"], focus: "App preferences" },
    { screen: "Bible translations", choices: ["BSB", "WEB", "KJV"], focus: "BSB" }
  ],
  first: [
    { screen: "Bible · Mark", choices: ["1", "2", "3", "4", "5"], focus: "1" },
    { screen: "Mark 1:16–20", choices: ["Study", "Highlight", "Note", "More"], focus: "Study" },
    { screen: "Study · Observe", kind: "field", focus: "Simon and Andrew leave their nets and follow Jesus." },
    { screen: "Review study", focus: "Save study" }
  ],
  bible: [
    { screen: "Bible · Book picker", focus: "Ps 23", kind: "field" },
    { screen: "Psalms · Chapter 23", focus: "Read whole chapter", sample: "Jump to verse", choices: ["Read whole chapter", "1", "2", "3"] },
    { screen: "Bible · Psalm 23", focus: "Mark as read", choices: ["Bookmark", "Mark as read"] },
    { screen: "Plans · Active plans", focus: "Mark complete" }
  ],
  readerStyle: [
    { screen: "Bible · Reader toolbar", focus: "Aa" },
    { screen: "Reading preferences · Line spacing", focus: "Relaxed", choices: ["Compact", "Regular", "Relaxed"] },
    { screen: "Reading preferences", focus: "Section headings", sample: "A Psalm of David." },
    { screen: "Reading preferences", focus: "Done", sample: "Appearance · Warm", choices: ["Reset", "Done"] },
    { screen: "Bible · Focus mode", focus: "Exit focus mode" }
  ],
  search: [
    { screen: "Search Scripture", focus: "good shepherd", kind: "field" },
    { screen: "Search criteria", focus: "Phrase", choices: ["Word", "Phrase", "All words"] },
    { screen: "Search Scripture", focus: "Search", sample: "good shepherd" },
    { screen: "John 10:11", focus: "Read", choices: ["Read", "Study"] }
  ],
  readerIntro: [
    { screen: "Bible · Psalms", focus: "Reader actions" },
    { screen: "Reader actions", focus: "Introduction to Psalms" },
    { screen: "Book introduction", focus: "Hide passage", sample: "Psalm 23:1–6" }
  ],
  readerSelection: [
    { screen: "Bible · Mark 1", focus: "20", choices: ["16", "17", "18", "19", "20"] },
    { screen: "Mark 1:16–20", focus: "Bookmark", sample: "Tap Bookmarked to remove", choices: ["Bookmark", "Note"] },
    { screen: "Verse toolbar", focus: "Highlight", choices: ["Study", "Highlight", "Note", "More"] },
    { screen: "Verse toolbar", focus: "Study", choices: ["Study", "Highlight", "Note", "More"] }
  ],
  readerCompare: [
    { screen: "Bible · Psalm 23:1", focus: "Compare", sample: "Phone · More", choices: ["Context", "Compare"] },
    { screen: "Compare with · BSB open", focus: "Both", choices: ["WEB", "KJV", "Both"] },
    { screen: "Compare translations", focus: "×" }
  ],
  readerContext: [
    { screen: "Bible · Psalm 23:3", focus: "Context", sample: "Phone · More", choices: ["Context", "Compare"] },
    { screen: "Passage context", focus: "Read surrounding verses" },
    { screen: "Cross-references", focus: "John 10:11-15" },
    { screen: "Passage context · John 10", focus: "‹ Psalm 23:3" }
  ],
  readerWords: [
    { screen: "Bible · John 10:11", focus: "Context", sample: "Phone · More", choices: ["Context", "Compare"] },
    { screen: "Passage context", focus: "Original language", sample: "John 10:11 · Greek" },
    { screen: "Original language · Greek", focus: "Interlinear", choices: ["Interlinear", "Lexicon"] },
    { screen: "Original language · Greek", focus: "Lexicon", choices: ["Interlinear", "Lexicon"] }
  ],
  readerActivity: [
    { screen: "Reader actions", focus: "My Bible activity" },
    { screen: "My Bible activity", focus: "Saved", choices: ["Highlights", "Saved", "Recent"] },
    { screen: "My Bible activity", focus: "Recent", choices: ["Highlights", "Saved", "Recent"] }
  ],
  readerHighlights: [
    { screen: "My Bible activity", focus: "Highlights", choices: ["Highlights", "Saved", "Recent"] },
    { screen: "Highlights", focus: "Edit", sample: "Psalm 23:1" },
    { screen: "Edit highlight", focus: "Remove", choices: ["Gold", "Blue", "Green", "Remove"] }
  ],
  readerHistory: [
    { screen: "Reader actions", focus: "Passage history" },
    { screen: "Passage history", focus: "Journal", choices: ["Journal", "Study", "Memory"] },
    { screen: "Passage history", focus: "Study", choices: ["Journal", "Study", "Memory"] },
    { screen: "Passage history", focus: "Memory", choices: ["Journal", "Study", "Memory"] }
  ],
  study: [
    { screen: "Bible · Mark 1:16–20", choices: ["Study", "Highlight", "Note", "More"], focus: "Study" },
    { screen: "OIA · Read Slowly", sample: "Mark 1:16–20", focus: "Continue" },
    { screen: "OIA · Observe · Mark 1:18", choices: ["Pin", "Insert", "Highlight", "More"], focus: "Pin" },
    { screen: "OIA · Observe · Mark 1:18", choices: ["Note", "Memory", "Print"], focus: "Note" },
    { screen: "OIA · Observe · Mark 1:16–20", sample: "Simon and Andrew leave their nets at once and follow Jesus (v. 18).", choices: ["Back", "Continue"], focus: "Continue" },
    { screen: "OIA · Apply", choices: ["Back", "Review study"], focus: "Review study" },
    { screen: "Review study", choices: ["Back to edit", "Save study"], focus: "Save study" }
  ],
  style: [
    { screen: "Editing tools", kind: "toolbar", choices: ["B", "I", "U", "H", "Tips", "Settings"], focus: "Settings" },
    { screen: "Reference position", choices: ["At front", "At end"], focus: "At end" },
    { screen: "Editor settings", choices: ["Cancel", "Save"], focus: "Save" }
  ],
  format: [
    { screen: "Editing tools", kind: "toolbar", choices: ["B", "I", "U", "List", "1.", "•••"], focus: "B" },
    { screen: "Editing tools", kind: "toolbar", choices: ["H", "Colour", "Undo", "Redo"], focus: "H" },
    { screen: "Web editor", kind: "toolbar", choices: ["Undo", "Redo", "B", "I", "U"], focus: "Undo" }
  ],
  starters: [
    { screen: "Notebook · •••", kind: "menu", focus: "Note starters" },
    { screen: "Note starters", sample: "I notice that Jesus…", focus: "Add" },
    { screen: "Note starters", choices: ["I notice that Jesus…", "×"], focus: "×" }
  ],
  memory: [
    { screen: "Bible · John 3:16", sample: "Phone · More", choices: ["Memory", "Print"], focus: "Memory" },
    { screen: "Memory · All Verses", sample: "John 3:16", focus: "Practice" },
    { screen: "Memory · 1 Read", sample: "John 3:16", focus: "Ready for Step 2" },
    { screen: "Memory · 2 Fill", sample: "Every blank correct", choices: ["Repeat", "Continue"], focus: "Continue" },
    { screen: "Memory · 3 Recall", sample: "Verse and reference correct", choices: ["Repeat", "Finish verse"], focus: "Finish verse" }
  ],
  privacy: [
    { screen: "Privacy & data", kind: "menu", focus: "Browse while locked" },
    { screen: "Browse while locked", kind: "options", checked: "Memory", choices: ["Bible", "Memory"], focus: "Memory" },
    { screen: "Browse while locked", focus: "Sync these choices across devices" }
  ],
  share: [
    { screen: "Community", choices: ["Community", "Connections", "History"], focus: "Connections" },
    { screen: "Study · Shareable insight", sample: "I noticed how quickly Simon and Andrew responded to Jesus in Mark 1:18.", focus: "Post insight" },
    { screen: "Community", kind: "menu", focus: "History" }
  ],
  resources: [
    { screen: "Resources", kind: "menu", choices: ["Study by Bible book", "Study methods"], focus: "Study by Bible book" },
    { screen: "Resources", kind: "menu", choices: ["Printable worksheets", "Small groups and churches"], focus: "Printable worksheets" }
  ],
  seasons: [
    { screen: "App preferences", kind: "menu", focus: "Seasonal preferences" },
    { screen: "Seasonal preferences", kind: "options", choices: ["Seasonal themes", "Seasonal notifications"], focus: "Seasonal notifications" }
  ],
  space: [
    { screen: "Study actions", focus: "Turn study focus mode on" },
    { screen: "Bible · Search Scripture", kind: "menu", focus: "Search criteria" }
  ]
} satisfies Record<string, WalkthroughFrame[]>;

export type Walkthrough = keyof typeof walkthroughs;
