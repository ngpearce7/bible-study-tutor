// @vitest-environment jsdom
import { beforeEach, afterEach, expect, test, vi } from "vitest";
import { forgetDevice, hasDevice, loadDevice, rememberDevice } from "./journalDevice";

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    get length() { return values.size; },
    getItem: (id: string) => values.get(id) ?? null,
    setItem: (id: string, value: string) => values.set(id, value),
    removeItem: (id: string) => values.delete(id),
    key: (index: number) => [...values.keys()][index],
    toJSON: () => Object.fromEntries(values)
  });
});
afterEach(() => vi.unstubAllGlobals());
function authenticator(flags = 5, prf = true) {
  const rawId = new Uint8Array([1, 2, 3]).buffer;
  const authenticatorData = new Uint8Array(37);
  authenticatorData[32] = flags;
  const get = vi.fn(async () => ({ rawId, response: { authenticatorData: authenticatorData.buffer },
    getClientExtensionResults: () => ({ prf: { results: { first: new Uint8Array(32).fill(9).buffer } } }) }));
  const create = vi.fn(async () => ({ rawId, getClientExtensionResults: () => ({ prf: { enabled: prf } }) }));
  vi.stubGlobal("navigator", { credentials: { create, get } });
  return { create, get };
}
const code = "ab".repeat(32);
test("only a wrapped key is stored, scoped to the profile and removable", async () => {
  const { get } = authenticator();
  await rememberDevice("user", code);
  expect(get).toHaveBeenCalledWith(expect.objectContaining({ publicKey: expect.objectContaining({ userVerification: "required" }) }));
  expect(JSON.stringify(localStorage)).not.toContain(code);
  expect(await loadDevice("user")).toBe(code);
  const id = localStorage.key(0)!;
  localStorage.setItem(id.replace("user", "other"), localStorage.getItem(id)!);
  await expect(loadDevice("other")).rejects.toThrow();
  await forgetDevice("user");
  expect(hasDevice("user")).toBe(false);
});
test("failed verification or unavailable PRF never saves a key", async () => {
  authenticator(1);
  await expect(rememberDevice("user", code)).rejects.toThrow();
  authenticator(5, false);
  await expect(rememberDevice("user", code)).rejects.toThrow();
  expect(localStorage.length).toBe(0);
});
