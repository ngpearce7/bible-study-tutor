import { createContext } from "react";
import type { JournalKey } from "./journalFields";
export const JournalContext = createContext<JournalKey | null>(null);
export const JournalPilotContext = createContext(false);

type PilotServices = {
  writing: ReturnType<typeof import("../components/WritingConsent").useWritingConsent>;
  settings: React.ReactNode;
  unlockScreen?: (cancel: () => void) => React.ReactNode;
  encryptWrite: typeof import("./journalFields").encryptWrite;
  decryptRead: typeof import("./journalFields").decryptRead;
  legal: typeof import("./journalPilotLegal");
};
export const PilotServicesContext = createContext<PilotServices | null>(null);
export class WritingSyncOff extends Error {
  constructor() { super("Writing sync is off. Review writing preferences in Account."); }
}
