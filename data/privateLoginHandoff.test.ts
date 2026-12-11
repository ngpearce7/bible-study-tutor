import { expect, test, vi } from "vitest";
import { handoff, takePrivateLogin } from "./privateLoginHandoff";

test("only the matching authenticated profile can claim a sign-in, and only once", async () => {
  const key = { profile: "alice", code: "synthetic" };
  let finish!: (value: typeof key) => void;
  const result = new Promise<typeof key>(resolve => { finish = resolve; });
  const read = handoff(key.profile, result);
  const query = vi.fn(async () => ({ envelope: "wrapped", verifier: "check" }));
  expect(takePrivateLogin("bob", query)).toBeUndefined();
  expect(query).not.toHaveBeenCalled();
  const claimed = takePrivateLogin(key.profile, query);
  expect(takePrivateLogin(key.profile, query)).toBeUndefined();
  expect(await read()).toEqual({ envelope: "wrapped", verifier: "check" });
  finish(key);
  expect(await claimed).toEqual(key);
  expect(query).toHaveBeenCalledTimes(1);
});

test("an expired sign-in never reads an envelope", async () => {
  vi.useFakeTimers();
  try {
    const read = handoff("alice", new Promise(() => {}));
    const query = vi.fn();
    vi.advanceTimersByTime(30001);
    expect(takePrivateLogin("alice", query)).toBeUndefined();
    await expect(read()).rejects.toThrow("expired");
    expect(query).not.toHaveBeenCalled();
  } finally { vi.useRealTimers(); }
});
