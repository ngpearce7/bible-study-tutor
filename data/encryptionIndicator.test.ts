import { expect, test } from "vitest";
import { isEncryptedWriting } from "./encryptionIndicator";

const row = { profileId: "owner", privateVersion: 1, note: "Decoded note" };
test("marks only encrypted writing from the unlocked profile", () => {
  expect(isEncryptedWriting("owner", row)).toBe(true);
  expect(isEncryptedWriting("owner", { ...row, note: undefined, sealedStudy: "bst1.example" })).toBe(true);
  expect(isEncryptedWriting("another", row)).toBe(false);
  expect(isEncryptedWriting("owner", { ...row, privateVersion: undefined })).toBe(false);
  expect(isEncryptedWriting("owner", { ...row, note: "" })).toBe(false);
  expect(isEncryptedWriting("owner", undefined)).toBe(false);
});

test("a shared post never inherits the lock from private writing", () => {
  expect(isEncryptedWriting("owner", { ...row, itemType: "communityPost" })).toBe(false);
});
