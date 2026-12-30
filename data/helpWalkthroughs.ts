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
    { screen: "Journal", sample: "Mark 1", choices: ["Filter"], focus: "Filter" },
    { screen: "Journal", choices: ["List", "Calendar", "Scripture"], focus: "Scripture" },
    { screen: "Bible · Mark 1:16", choices: ["Study", "Note", "Memory"], focus: "Note" }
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
    { screen: "Mark 1:16–20", choices: ["Study", "Note", "Memory"], focus: "Study" },
    { screen: "Study · Observe", kind: "field", focus: "Simon and Andrew leave their nets and follow Jesus." },
    { screen: "Review study", focus: "Save study" }
  ],
  bible: [
    { screen: "Old Testament · Psalms", choices: ["21", "22", "23", "24"], focus: "23" },
    { screen: "Bible · Psalm 23", choices: ["Previous", "Mark Chapter Read", "Next"], focus: "Mark Chapter Read" },
    { screen: "Plans · Active plans", choices: ["Open in Bible", "Study", "Mark complete"], focus: "Mark complete" }
  ],
  search: [
    { screen: "Search Scripture", kind: "field", focus: "good shepherd" },
    { screen: "Search Scripture", sample: "good shepherd", choices: ["Search criteria", "Search"], focus: "Search" },
    { screen: "John 10:11", choices: ["Read", "Study"], focus: "Read" }
  ],
  study: [
    { screen: "Bible · Mark 1:16–20", choices: ["Study selected", "Note", "Print"], focus: "Study selected" },
    { screen: "OIA · Read Slowly", sample: "Mark 1:16–20", focus: "Next: Observe" },
    { screen: "OIA · Observe · Mark 1:16–20", sample: "Simon and Andrew leave their nets at once and follow Jesus (v. 18).", choices: ["Back", "Next: Interpret"], focus: "Next: Interpret" },
    { screen: "OIA · Apply", choices: ["Back", "Review study"], focus: "Review study" },
    { screen: "Review study", choices: ["Back to edit", "Save study"], focus: "Save study" }
  ],
  style: [
    { screen: "Editing tools", kind: "toolbar", choices: ["B", "I", "U", "H", "Tips", "Settings"], focus: "Settings" },
    { screen: "Reference position", choices: ["At front", "At end"], focus: "At end" },
    { screen: "Editor settings", choices: ["Cancel", "Save"], focus: "Save" }
  ],
  format: [
    { screen: "Editing tools", kind: "toolbar", choices: ["B", "I", "U", "H"], focus: "B" },
    { screen: "Editing tools", kind: "toolbar", choices: ["B", "I", "U", "H", "List"], focus: "H" },
    { screen: "Web editor", kind: "toolbar", choices: ["Undo", "Redo", "B", "I", "U"], focus: "Undo" }
  ],
  starters: [
    { screen: "Study", kind: "menu", focus: "Note starters" },
    { screen: "Note starters", sample: "I notice that Jesus…", focus: "Add" },
    { screen: "Note starters", choices: ["I notice that Jesus…", "×"], focus: "×" }
  ],
  memory: [
    { screen: "Bible · John 3:16", choices: ["Study", "Note", "Memory"], focus: "Memory" },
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
    { screen: "Study", focus: "Focus on" },
    { screen: "Bible · Search Scripture", kind: "menu", focus: "Search criteria" }
  ]
} satisfies Record<string, WalkthroughFrame[]>;

export type Walkthrough = keyof typeof walkthroughs;
