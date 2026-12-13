# Private journal sign-in pilot

This web pilot lets one verified email/password admin sign in and open an encrypted journal with their replacement account password on the normal Sign in screen. New accounts, native apps and Apple sign-in are outside this pilot. Shared writing and unencrypted fields are outside its protection.

## Configure a test deployment

1. Install the locked dependencies with `npm ci`. Run `npm run typecheck` and `npm test`.
2. On the intended test backend, configure a stable `OPAQUE_SERVER_SETUP`. Generate it privately with the installed `node_modules/.bin/opaque create-server-setup`. Back it up in a secret manager before enrolling. Never put this value in a public build variable, a repository, a screenshot or a log. Replacing it invalidates existing private sign-ins.
3. Use the test account’s Convex **user ID** in `JOURNAL_PILOT_USER_ID`. It must also appear in `ADMIN_USER_IDS`. Set `PRIVATE_LOGIN_PILOT=enabled` on that backend. Build the web client for the same deployment with `EXPO_PUBLIC_PRIVATE_LOGIN_PILOT=enabled`. Deploy the compatible backend before serving the preview client.
4. Use the original account login. In Account, enable writing sync, save the emergency journal recovery key privately, and complete the existing encryption migration. Check that an existing draft opens. In the unlocked journal settings, choose **Replace my account password**. Confirm the original and choose a fresh password. The browser must reopen the existing journal key and the backend must verify the new sign-in proof before the original credential is retired. Use the replacement password only on updated web builds during the pilot. Older clients still use the original sign-in protocol.

Cloudflare Pages includes the private sign-in client on `main` and `codex/private-login-device-test`. Both use the same production account when configured for the same backend. Check the deployed build contains the PrivateLogin chunk and corresponding opaque Wasm before testing. Keep the same pilot ID and server setup. Existing enrolled admins sign in normally without repeating migration.

## Open the preview on a Mac and iPhone

In GitHub Desktop, select `codex/private-login-device-test` and choose **Publish branch**. For the Cloudflare Pages preview, set `EXPO_PUBLIC_CONVEX_URL` and `EXPO_PUBLIC_CONVEX_SITE_URL` to the configured test deployment’s URLs, and `EXPO_PUBLIC_PRIVATE_LOGIN_PILOT=enabled`. If you set those variables after the preview was built, rebuild it. Copy the HTTPS URL for that branch deployment. After enrolling the test admin, open that URL with `/?tab=account` in Safari on each device.

For a local export using the configured test backend, run `npm run web:export:pilot`. It writes the preview to `dist` and checks the size limits.

## Acceptance checks on devices

- On a second browser, open `/?tab=account`, sign in with the fresh password and open Journal. Read an existing draft and save a new synthetic note. Read it on the first browser. Repeat on the target iPhone and Mac in Safari.
- Reload, lock the journal and let the idle timer expire. Verify that protected pages lock and that private sign-in reopens the writing. Open the ordinary site in a signed-out window and check that its sign-in screen is unchanged.
- Use a disposable test account for password-reset testing. Reset the account password through the normal email flow. Check that the old private sign-in fails, the journal recovery key opens the same draft, and setting up a fresh private sign-in preserves it. Never send passwords, recovery keys or journal text to support.
- Keep the pilot restricted until these checks pass. A wider rollout also needs enrolment and recovery flows for ordinary accounts and a decision on native and Apple sign-in.

## Pause or recover

Disable the backend private-login flag to stop new private sign-ins and enrolments. This does not decrypt entries or revoke already issued sessions. For a converted account, pausing the pilot stops password sign-in until it is resumed or the owner completes account recovery. Re-enabling the flag with the same server setup restores the pilot sign-in. The retired password stays retired. An account password reset alone cannot recover the journal. Keep the recovery key until every device can read the writing. Do not disable journal encryption or migrate real entries as a rollback without the owner’s decision.
