import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { newKey, open, seal, verifier } from "./journalCrypto";
import { enablePasswordUnlock, forgetPasswordUnlock, hasPasswordUnlock, unlockPassword } from "./journalPassword";
import { beginJournalSignIn, passwordMaterial, takeJournalSignIn } from "./journalSignIn";

let device = newKey();
vi.mock("./deviceCipher", () => ({
  protect: async (id: string, text: string) => seal(device, id, text),
  reveal: async (id: string, text: string) => open(device, id, text)
}));
const profile = "demo";
const password = "test-only-password";
const journal = { profile, code: newKey() };
const expected = verifier(journal.code, profile);
beforeEach(() => {
  const store: Record<string, string> = {};
  vi.stubGlobal("window", { isSecureContext: true });
  vi.stubGlobal("localStorage", Object.assign(store, {
    getItem: (name: string) => store[name] ?? null,
    setItem: (name: string, value: string) => { store[name] = value; },
    removeItem: (name: string) => { delete store[name]; }
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
test("successful login hands a non-exportable key to the journal once", async () => {
  expect(beginJournalSignIn(password)).toBeUndefined();
  await enablePasswordUnlock(journal, password);
  expect(JSON.stringify(localStorage)).not.toContain(password);
  expect(JSON.stringify(localStorage)).not.toContain(journal.code);
  const finish = beginJournalSignIn(password)!;
  const pending = takeJournalSignIn();
  finish(true);
  const material = (await pending)!;
  expect(material.extractable).toBe(false);
  expect(takeJournalSignIn()).toBeUndefined();
  expect(await unlockPassword(profile, expected, material)).toBe(journal.code);
  await expect(unlockPassword("other", expected, material)).rejects.toThrow();
  await expect(unlockPassword(profile, "different", material)).rejects.toThrow();
  await expect(unlockPassword(profile, expected, await passwordMaterial("wrong"))).rejects.toThrow();
  device = newKey();
  await expect(unlockPassword(profile, expected, material)).rejects.toThrow();
  forgetPasswordUnlock(profile);
  expect(hasPasswordUnlock(profile)).toBe(false);
});
test("failed and expired logins never unlock a journal", async () => {
  await enablePasswordUnlock(journal, password);
  vi.useFakeTimers();
  const finish = beginJournalSignIn(password)!;
  const pending = takeJournalSignIn();
  finish(false);
  expect(await pending).toBeNull();
  beginJournalSignIn(password)!(true);
  vi.advanceTimersByTime(31000);
  expect(takeJournalSignIn()).toBeUndefined();
});
