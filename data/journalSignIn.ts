// Browser-only, one-use handoff from a successful password sign-in to the pilot.
// The password itself is never put in module state or browser storage.
export const signInPrefix = "bst.journal.signin.v1.";
type Attempt = { key: Promise<CryptoKey | null>; expires: number; finish: (ok: boolean) => void };
let pending: Attempt | undefined;

export function passwordMaterial(password: string) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
}
export function beginJournalSignIn(password: string) {
  pending?.finish(false);
  pending = undefined;
  try {
    if (typeof window === "undefined" || !window.isSecureContext || !crypto.subtle ||
        !Object.keys(localStorage).some(id => id.startsWith(signInPrefix))) return;
    const material = passwordMaterial(password).catch(() => null);
    let resolve!: (ok: boolean) => void;
    const success = new Promise<boolean>(done => { resolve = done; });
    const attempt: Attempt = {
      key: success.then(ok => ok ? material : null),
      expires: Date.now() + 30000,
      finish(ok) {
        resolve(ok);
        if (!ok && pending === attempt) pending = undefined;
      }
    };
    pending = attempt;
    setTimeout(() => { if (pending === attempt) pending = undefined; resolve(false); }, 30000);
    return attempt.finish;
  } catch { return; } // Storage restrictions must never interrupt account login.
}
export function takeJournalSignIn() {
  const attempt = pending;
  pending = undefined;
  return attempt?.key.then(key => Date.now() < attempt.expires ? key : null);
}
