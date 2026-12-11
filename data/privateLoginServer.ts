// Server-only protocol operations. Callers must authenticate enrolment and consume each
// login state atomically, with a short expiry, before attempting proof verification.
import { ready, server } from "@serenity-kit/opaque";

export async function registrationResponse(serverSetup: string, profile: string, registrationRequest: string) {
  await ready;
  return server.createRegistrationResponse({ serverSetup, userIdentifier: profile, registrationRequest }).registrationResponse;
}
export async function startLogin(serverSetup: string, profile: string, registrationRecord: string | null, startLoginRequest: string) {
  await ready;
  return server.startLogin({ serverSetup, userIdentifier: profile, registrationRecord, startLoginRequest, identifiers: { client: profile } });
}
export async function verifyLogin(profile: string, serverLoginState: string, finishLoginRequest: string) {
  await ready;
  server.finishLogin({ serverLoginState, finishLoginRequest, identifiers: { client: profile } });
}
