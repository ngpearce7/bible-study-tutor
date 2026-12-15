import * as SecureStore from "expo-secure-store";
const options = { requireAuthentication: true, authenticationPrompt: "Unlock your Bible Study Tutor journal",
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const alias = (profile: string) => "bst.journal." + profile;
export async function deviceAvailable() { return SecureStore.canUseBiometricAuthentication(); }
// Existing native keys predate the saved-key marker. Don't read them until the user taps unlock.
export function hasDevice(profile: string) {
  return SecureStore.getItem(alias(profile) + ".enabled") === "yes";
}
export async function rememberDevice(profile: string, code: string) {
  if (!await deviceAvailable()) throw Error("Biometrics unavailable");
  await SecureStore.setItemAsync(alias(profile), code, options);
  await SecureStore.setItemAsync(alias(profile) + ".enabled", "yes");
}
export async function forgetDevice(profile: string) {
  await SecureStore.deleteItemAsync(alias(profile), options);
  await SecureStore.deleteItemAsync(alias(profile) + ".enabled");
}
export async function loadDevice(profile: string) { return SecureStore.getItemAsync(alias(profile), options); }

// Native SecureStore completes enrolment in one operation.
export async function confirmDevice(): Promise<void> { throw Error("No pending passkey"); }

// Browser passkey repair is not used by native SecureStore.
export async function repairDevice(_profile: string, _code: string) {
  throw Error("Passkey repair is web only");
}
