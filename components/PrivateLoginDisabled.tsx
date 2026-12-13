// Metro uses this module for builds without the web pilot, keeping its
// cryptography and sign-in form out of the ordinary application bundle.
export default function PrivateLoginDisabled() {
  return null;
}

export function signInWithJournal(): never {
  throw Error("Open the admin preview to use this sign-in method.");
}

export { PrivateLoginDisabled as RecoveryKeyControl };
