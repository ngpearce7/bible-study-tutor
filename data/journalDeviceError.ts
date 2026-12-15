// Keep provider details and cryptographic material out of the UI.
export class JournalDeviceError extends Error {
  constructor(public readonly reason: "missing" | "unverified" | "unsupported" | "mismatch" | "storage" | "different") {
    super(reason);
  }
}

export function deviceErrorMessage(error: unknown) {
  if (error instanceof JournalDeviceError) {
    switch (error.reason) {
      case "missing": return "This browser can’t find your saved journal key. Unlock another way, then set up quick unlock again in Privacy & data.";
      case "unverified": return "The device didn’t confirm user verification. Try again or use another unlock method.";
      case "unsupported": return "This passkey provider didn’t return the encryption data needed for your journal. Use another unlock method or try a different passkey provider.";
      case "mismatch": return "The passkey couldn’t open this journal’s saved key. Unlock another way, then select Repair passkey unlock in Privacy & data.";
      case "storage": return "This browser couldn’t save quick unlock. Check browser storage and try again.";
      case "different": return "The selected passkey doesn’t match this browser’s journal passkey. Try another unlock method.";
    }
  }
  if (error instanceof Error && (error.name === "NotAllowedError" || error.name === "AbortError")) {
    return "Passkey verification was cancelled, timed out or was unavailable. Try again or use another method.";
  }
  return "Device unlock didn’t complete. Try again or choose another method.";
}
