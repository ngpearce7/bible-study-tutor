import { expect, test, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
test("web drafts survive restart and authenticate their storage key", async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  try {
    const { protect } = await import("./deviceCipher");
    const sealed = await protect("alice", "Personal prayer");
    expect(sealed).not.toContain("Personal prayer");
    vi.resetModules();
    const { reveal } = await import("./deviceCipher");
    expect(await reveal("alice", sealed)).toBe("Personal prayer");
    await expect(reveal("bob", sealed)).rejects.toThrow();
  } finally { vi.unstubAllGlobals(); }
});
