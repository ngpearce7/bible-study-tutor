import { createContext } from "react";
import type { JournalKey } from "./journalFields";
export const JournalContext = createContext<JournalKey | null>(null);
export const JournalPilotContext = createContext(false);

type PilotServices = {
  writing: ReturnType<typeof import("../components/WritingConsent").useWritingConsent>;
  settings: React.ReactNode;
  browse?: {
    choices?: import("./journalAccess").BrowseChoices;
    render: (tab: import("./journalAccess").BrowseTab, unlock: () => void, reference: string, translation: import("./feedbackPreferences").StoredBibleTranslation) => React.ReactNode;
  };
  unlockScreen?: (cancel: () => void) => React.ReactNode;
  encryptWrite: typeof import("./journalFields").encryptWrite;
  decryptRead: typeof import("./journalFields").decryptRead;
  legal: typeof import("./journalPilotLegal");
};
export const PilotServicesContext = createContext<PilotServices | null>(null);
export class WritingSyncOff extends Error {
  constructor() { super("Writing sync is off. Review writing preferences in Account."); }
}
