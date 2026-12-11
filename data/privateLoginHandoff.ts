import type { JournalKey } from "./journalFields";

type Envelope = { envelope: string; verifier: string };
type Entry = {
  profile: string; result: Promise<JournalKey | null>;
  accept: (query: () => Promise<Envelope>) => void; expires: number;
};
let pending: Entry | undefined;

// The new authenticated provider performs the owner-only query. A successful
// signIn call can return while the old websocket still has its guest identity.
export function handoff(profile: string, result: Promise<JournalKey>) {
  let accept!: (query: () => Promise<Envelope>) => void;
  let expire!: () => void;
  const ready = new Promise<() => Promise<Envelope>>((resolve, reject) => {
    accept = resolve; expire = () => reject(Error("Sign-in expired"));
  });
  void ready.catch(() => {});
  const current = { profile, result: result.catch(() => null), accept, expires: Date.now() + 30000 };
  pending = current;
  const timeout = setTimeout(() => { if (pending === current) pending = undefined; expire(); }, 30000);
  void current.result.then(() => { clearTimeout(timeout); if (pending === current) pending = undefined; });
  return async () => (await ready)();
}
export function takePrivateLogin(profile: string, query: () => Promise<Envelope>) {
  const entry = pending;
  if (!entry || entry.profile !== profile || entry.expires <= Date.now()) return;
  entry.accept(query);
  pending = undefined;
  return entry.result;
}
