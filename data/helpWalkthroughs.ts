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
  insert: [
    { screen: "Study · Answer", kind: "field", focus: "Psalm 1:1" },
    { screen: "Study · Answer", sample: "Add text for Psalm 1:1", choices: ["Insert", "×"], focus: "Insert" },
    { screen: "Editor settings", kind: "options", choices: ["Disable scripture insert popup"], focus: "Save" }
  ],
  journal: [
    { screen: "Journal", sample: "Mark 1", choices: ["Filter", "List", "Calendar"], focus: "Filter" },
    { screen: "Journal", choices: ["List", "Calendar", "Scripture"], focus: "Scripture" },
    { screen: "Bible · Mark 1:16", choices: ["Study", "Note", "Bookmark"], focus: "Note" }
  ],
  plans: [
    { screen: "Plans", kind: "menu", choices: ["Active plans", "Browse plans"], focus: "Browse plans" },
    { screen: "Browse plans", sample: "7 days", focus: "Follow" },
    { screen: "Active plans · Day 1", choices: ["Open in Bible", "Study", "Mark complete"], focus: "Mark complete" }
  ],
  unlock: [
    { screen: "Account", kind: "menu", choices: ["App preferences", "Privacy & data"], focus: "Privacy & data" },
    { screen: "Unlock your journal", sample: "••••••••", focus: "Unlock journal" },
    { screen: "Journal privacy", kind: "status", sample: "Keep your recovery key private", focus: "Journal encryption enabled" }
  ],
  translations: [
    { screen: "Account", kind: "menu", choices: ["App preferences", "Privacy & data"], focus: "App preferences" },
    { screen: "Bible translations", choices: ["BSB", "WEB", "KJV"], focus: "BSB" }
  ],
  first: [
    { screen: "Bible · Mark", choices: ["1", "2", "3", "4", "5"], focus: "1" },
    { screen: "Mark 1:16–20", choices: ["Study", "Note", "Memory"], focus: "Study" },
    { screen: "Study · Observe", kind: "field", focus: "Simon and Andrew leave their nets." },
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
    { screen: "Bible · Mark 1:16–20", choices: ["Study", "Note", "Print"], focus: "Study" },
    { screen: "Study", sample: "Mark 1:16–20", choices: ["Help", "Next: Observe"], focus: "Next: Observe" },
    { screen: "Review study", focus: "Save study" }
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
    { screen: "Note starters", sample: "The contrast I notice is…", focus: "Add" },
    { screen: "Note starters", choices: ["The contrast I notice is…", "×"], focus: "×" }
  ],
  memory: [
    { screen: "Bible · John 3:16", choices: ["Note", "Print", "Memory"], focus: "Memory" },
    { screen: "Memory · Step 2", sample: "For  ____  so  ____  the  ____", focus: "Continue" },
    { screen: "Memory · Step 3", choices: ["Show hints", "Finish verse"], focus: "Finish verse" }
  ],
  privacy: [
    { screen: "Privacy & data", kind: "menu", focus: "Browse while locked" },
    { screen: "Browse while locked", kind: "options", checked: "Memory", choices: ["Bible", "Memory"], focus: "Memory" },
    { screen: "Browse while locked", focus: "Sync these choices across devices" }
  ],
  share: [
    { screen: "Community", sample: "Choose a recipient", choices: ["Friend", "Circle"], focus: "Friend" },
    { screen: "Study · Shareable insight", sample: "Check your text and recipient", focus: "Post insight" },
    { screen: "Community", kind: "menu", focus: "History" }
  ],
  resources: [
    { screen: "Resources", kind: "menu", choices: ["Study by Bible book", "Study methods"], focus: "Study by Bible book" },
    { screen: "Resources", kind: "menu", choices: ["Printable worksheets", "Small groups and churches"], focus: "Printable worksheets" }
  ],
  seasons: [
    { screen: "App preferences", kind: "menu", focus: "Seasonal preferences" },
    { screen: "Seasonal preferences", kind: "options", choices: ["Seasonal themes", "Seasonal notifications"], focus: "Seasonal themes" }
  ],
  space: [
    { screen: "Study", focus: "Focus mode" },
    { screen: "Bible · Search Scripture", kind: "menu", focus: "Search criteria" }
  ]
} satisfies Record<string, WalkthroughFrame[]>;

export type Walkthrough = keyof typeof walkthroughs;
