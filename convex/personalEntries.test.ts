/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import schema from "./schema";
import { WRITING_CONSENT_VERSION } from "../data/accountTerms";
import { api } from "./_generated/api";
import { newKey, verifier } from "../data/journalCrypto";
import {
  decryptRead,
  encryptWrite,
  migrationWrite,
  restoreWriting,
} from "../data/journalFields";
afterEach(() => vi.unstubAllEnvs());
const modules = import.meta.glob("./**/*.ts");

const note = JSON.stringify({
  title: "Quiet time",
  reference: "John 15:5",
  body: "A personal reflection",
});
const page = {
  source: "personalEntries" as const,
  archived: false,
  paginationOpts: { numItems: 12, cursor: null },
};

test("personal writing is independent, scoped to the owner and protected against stale changes", async () => {
  const t = convexTest(schema, modules);
  const clientKey = "personal-owner-credential";
  const profileId = await t.mutation(api.study.ensureProfile, { clientKey });
  const auth = { clientKey, profileId };
  const otherKey = "personal-other-credential";
  const other = {
    clientKey: otherKey,
    profileId: await t.mutation(api.study.ensureProfile, {
      clientKey: otherKey,
    }),
  };
  await expect(
    t.mutation(api.journal.savePersonalEntry, { ...auth, note: "{}" }),
  ).rejects.toThrow();
  const entryId = (await t.mutation(api.journal.savePersonalEntry, {
    ...auth,
    note,
  }))!;
  const target = { entryId, revision: 1 };
  expect(
    (await t.query(api.study.journalPage, { ...auth, ...page })).page[0],
  ).toMatchObject({ note, revision: 1 });
  await expect(
    t.query(api.study.journalPage, { ...auth, ...page, clientKey: otherKey }),
  ).rejects.toThrow();
  expect(
    await t.mutation(api.journal.savePersonalEntry, { ...other, note, target }),
  ).toBeNull();
  expect(
    await t.mutation(api.journal.deletePersonalEntry, { ...other, target }),
  ).toBe(false);
  await expect(
    t.mutation(api.study.setJournalArchived, {
      ...other,
      entryId,
      archived: true,
    }),
  ).rejects.toThrow();
  for (const archived of [true, false]) {
    await t.mutation(api.study.setJournalArchived, {
      ...auth,
      entryId,
      archived,
    });
    expect(
      (await t.query(api.study.journalPage, { ...auth, ...page, archived }))
        .page[0],
    ).toMatchObject({ _id: entryId, note });
    expect(
      (
        await t.query(api.study.journalPage, {
          ...auth,
          ...page,
          archived: !archived,
        })
      ).page,
    ).toHaveLength(0);
  }
  expect(
    await t.mutation(api.journal.savePersonalEntry, {
      ...auth,
      note: note.replace("Quiet", "Morning"),
      target,
    }),
  ).toBe(entryId);
  expect(
    await t.mutation(api.journal.savePersonalEntry, { ...auth, note, target }),
  ).toBeNull();
  expect(
    await t.mutation(api.journal.deletePersonalEntry, { ...auth, target }),
  ).toBe(false);
  for (const source of [
    "sessions",
    "drafts",
    "checkins",
    "communityPosts",
  ] as const)
    expect(
      (await t.query(api.study.journalPage, { ...auth, ...page, source })).page,
    ).toHaveLength(0);
  expect(
    await t.mutation(api.journal.deletePersonalEntry, {
      ...auth,
      target: { entryId, revision: 2 },
    }),
  ).toBe(true);
  expect(
    (await t.query(api.study.journalPage, { ...auth, ...page })).page,
  ).toHaveLength(0);
});

test("consent and encryption include the personal title, passage and body", async () => {
  const t = convexTest(schema, modules);
  const user = await t.run((ctx) => ctx.db.insert("users", {}));
  const owner = t.withIdentity({ subject: user + "|session" });
  const profileId = await owner.mutation(api.study.ensureProfile, {
    clientKey: "personal-account-owner",
  });
  await expect(
    owner.mutation(api.journal.savePersonalEntry, { profileId, note }),
  ).rejects.toThrow();
  await owner.mutation(api.journal.setWritingConsent, {
    profileId,
    allowed: true,
    version: WRITING_CONSENT_VERSION,
  });
  const entryId = (await owner.mutation(api.journal.savePersonalEntry, {
    profileId,
    note,
  }))!;
  const key = { code: newKey(), profile: profileId };
  const hash = verifier(key.code, profileId);
  const proof = { verifier: hash };
  for (let i = 0; i < 4; i++)
    if (
      (await owner.mutation(api.journal.checkStudies, {
        profile: profileId,
      })) === "ready"
    )
      break;
  await owner.mutation(api.journal.enable, { profile: profileId, ...proof });
  for (let i = 0; i < 5; i++) {
    const item = await owner.query(api.journal.next, proof);
    if (
      await owner.mutation(api.journal.replace, {
        ...proof,
        ...migrationWrite(key, item, hash),
      })
    )
      break;
  }
  expect((await owner.query(api.journal.status))?.ready).toBe(true);
  const read = async () => {
    const rows = (
      await owner.query(api.study.journalPage, { profileId, ...page })
    ).page;
    for (const field of Object.values(JSON.parse(note)))
      expect(JSON.stringify(rows)).not.toContain(field);
    return decryptRead(key, "journal:personalEntries", rows)[0].note;
  };
  expect(await read()).toBe(note);
  await expect(
    owner.mutation(api.journal.savePersonalEntry, { profileId, note }),
  ).rejects.toThrow();
  const updated = note.replace("Quiet", "Evening");
  const args = encryptWrite(key, "journal:savePersonalEntry", {
    profileId,
    note: updated,
    target: { entryId, revision: 1 },
  });
  expect(await owner.mutation(api.journal.savePersonalEntry, args as any)).toBe(
    entryId,
  );
  expect(await read()).toBe(updated);
  const snapshot = await owner.query(api.journal.previewDisable, proof);
  await owner.mutation(
    api.journal.disable,
    restoreWriting(key, hash, snapshot),
  );
  expect(
    (await owner.query(api.study.journalPage, { profileId, ...page })).page[0],
  ).toMatchObject({ note: updated, revision: 2 });
});
