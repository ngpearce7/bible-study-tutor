// @vitest-environment node
import { test, expect } from "vitest";
import { ready, server } from "@serenity-kit/opaque";
import { prepareEnrollment, privateLogin, type Enrollment } from "./privateLogin";
import { registrationResponse, startLogin, verifyLogin } from "./privateLoginServer";
import { newKey } from "./journalCrypto";
import { encryptWrite, decryptRead } from "./journalFields";

test("a new browser opens a journal with one password, including after recovery", async () => {
  await ready;
  const setup = server.createSetup(), profile = "private-test";
  const register = (request: string) => registrationResponse(setup, profile, request);
  const password = "a synthetic password";
  const { record, journal } = await prepareEnrollment(profile, password, register);
  const draft = encryptWrite(journal, "study:saveDraft", { profileId: profile, answers: [{ answer: "Synthetic text" }] });
  expect(JSON.stringify({ record, draft })).not.toContain(password);
  expect(JSON.stringify({ record, draft })).not.toContain(journal.code);
  expect(JSON.stringify(draft)).not.toContain("Synthetic text");
  function login(password: string, stored: Enrollment) {
    let state = "";
    return privateLogin(password, {
      async start(request) {
        const result = await startLogin(setup, profile, stored.registrationRecord, request);
        state = result.serverLoginState;
        return { loginResponse: result.loginResponse, profile, challenge: "test" };
      },
      async finish(_, proof) {
        await verifyLogin(profile, state, proof);
        return { envelope: stored.envelope, verifier: stored.verifier };
      }
    });
  }
  expect(await login(password, record)).toEqual(journal);
  await expect(login("wrong password", record)).rejects.toThrow();
  await expect(login(password, { ...record, envelope: record.envelope.slice(0, -6) })).rejects.toThrow();
  await expect(prepareEnrollment(profile, password, register, { verifier: record.verifier, code: newKey() })).rejects.toThrow();
  const replacement = "different password";
  const updated = await prepareEnrollment(profile, replacement, register, { verifier: record.verifier, code: journal.code });
  await expect(login(password, updated.record)).rejects.toThrow();
  const recovered = await login(replacement, updated.record);
  expect(decryptRead(recovered, "study:draftForPassage", { ...draft, privateVersion: 1 }).answers[0].answer).toBe("Synthetic text");
}, 30000);
