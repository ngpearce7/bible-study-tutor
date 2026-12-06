export const randomBytes = (size: number) => globalThis.crypto.getRandomValues(new Uint8Array(size));
