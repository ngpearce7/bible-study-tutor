import { afterEach, expect, test, vi } from "vitest";
import { idleLimit, journalTimer } from "./journalIdle";

afterEach(() => vi.useRealTimers());
test("activity extends the session, resume alone does not", () => {
  vi.useFakeTimers();
  const lock = vi.fn();
  const timer = journalTimer(lock);
  vi.advanceTimersByTime(idleLimit - 1);
  timer.activity();
  vi.advanceTimersByTime(idleLimit - 1);
  timer.resume();
  expect(lock).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  timer.activity();
  expect(lock).toHaveBeenCalledTimes(1);
});
test.each(["resume", "activity"] as const)("a suspended session cannot revive on %s", event => {
  vi.useFakeTimers();
  const lock = vi.fn();
  const timer = journalTimer(lock);
  vi.setSystemTime(Date.now() + idleLimit + 1);
  timer[event]();
  expect(lock).toHaveBeenCalledOnce();
});
test("cleanup prevents stale timers locking a later session", () => {
  vi.useFakeTimers();
  const lock = vi.fn();
  journalTimer(lock).stop();
  vi.advanceTimersByTime(idleLimit);
  expect(lock).not.toHaveBeenCalled();
});
