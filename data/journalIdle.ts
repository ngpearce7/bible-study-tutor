export const idleLimit = 15 * 60 * 1000;

// A suspended browser may delay timers. Check the old deadline before accepting activity.
export function journalTimer(lock: () => void) {
  let last = Date.now();
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  function check(activity = false) {
    if (stopped) return;
    const now = Date.now();
    const elapsed = now - last;
    if (elapsed < 0 || elapsed >= idleLimit) {
      stop();
      lock();
      return;
    }
    if (activity) last = now;
    clearTimeout(timer);
    timer = setTimeout(check, idleLimit - (now - last));
  }
  function stop() { stopped = true; clearTimeout(timer); }
  check();
  return { activity: () => check(true), resume: () => check(), stop };
}
