// @vitest-environment jsdom
import { beforeEach, afterEach, expect, test, vi } from "vitest";
import { confirmDevice, forgetDevice, hasDevice, loadDevice, rememberDevice } from "./journalDevice";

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
  const pending = await rememberDevice("user", code);
  expect(get).not.toHaveBeenCalled();
  expect(localStorage.length).toBe(0);
  await confirmDevice("user", code, pending!);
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
  const pending = await rememberDevice("user", code);
  await expect(confirmDevice("user", code, pending!)).rejects.toThrow();
  authenticator(5, false);
  await expect(rememberDevice("user", code)).rejects.toThrow();
  expect(localStorage.length).toBe(0);
});
test("uses a verified creation result without a second passkey request", async () => {
  const { create, get } = authenticator();
  const data = new Uint8Array(37);
  data[32] = 5;
  const response = { getAuthenticatorData: () => data.buffer };
  create.mockResolvedValue({ rawId: new Uint8Array([1,2,3]).buffer, ...{ response },
    getClientExtensionResults: () => ({ prf: { enabled: true, results: { first: new Uint8Array(32).fill(9).buffer } } }) });
  expect(await rememberDevice("user", code)).toBeUndefined();
  expect(get).not.toHaveBeenCalled();
  expect(await loadDevice("user")).toBe(code);
});
