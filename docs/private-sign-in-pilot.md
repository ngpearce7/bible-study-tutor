# Journal encryption and web sign-in

Every signed-in owner can enable encryption under **Account → Privacy & data**. New account profiles, including upgrades from guest profiles, receive a one-time recommendation. Skipping it leaves encryption off. Existing profiles keep their current setting. Guests cannot enrol.

Setup requires saving and confirming a separate recovery key. The web app offers verified email accounts a link to the current password. Linking preserves the standard credential for other clients. A change to the email or password invalidates the link. A password reset alone cannot recover an encrypted journal. Native clients can use recovery keys or supported device unlock.

## Release checks

1. Run `npm run typecheck`, `npm test` and `npm run web:export:pilot`. Confirm the PrivateLogin chunk and matching Wasm are present.
2. Keep the deployment’s existing `OPAQUE_SERVER_SETUP` secret unchanged. For a new isolated deployment only, generate it privately with `node_modules/.bin/opaque create-server-setup` and back it up securely. Never include it in a public build variable or log.
3. Use `PRIVATE_LOGIN_PILOT=enabled` on the backend and `EXPO_PUBLIC_PRIVATE_LOGIN_PILOT=enabled` on the matching web build for password linking. Cloudflare Pages sets the web flag on main. The old admin allowlist applies only to the legacy password replacement endpoints.
4. Release the compatible Convex schema and functions and web client together. Older clients may require a refresh to show the writing sync consent prompt. Signed-in writing uploads require current permission, independently of encryption. Test both skip and setup with disposable accounts before rollout.

## Turning encryption off

Unlock, save open drafts, close other sessions and enable writing sync. Under **Account → Privacy & data**, choose **How to turn off journal encryption**. Confirm the recovery key and, for linked accounts, the current password on the web. The app restores readable writing to the service in one transaction. Large journals can exceed the transaction limit and will remain encrypted. A legacy account that retired its ordinary credential during the preview returns to standard sign-in with its current password.

## Acceptance checks on devices

- On a second browser, open `/?tab=account`, sign in with the existing linked password and open Journal. Read an existing draft and save a new synthetic note. Read it on the first browser. Repeat on the target iPhone and Mac in Safari.
- Reload, lock the journal and let the idle timer expire. Verify that protected pages lock and that private sign-in reopens the writing. Open the ordinary site in a signed-out window and check that its sign-in screen is unchanged.
- Use a disposable test account for password-reset testing. Reset the account password through the normal email flow. Check that the old private sign-in fails, the journal recovery key opens the same draft, and setting up a fresh private sign-in preserves it. Never send passwords, recovery keys or journal text to support.
- On a disposable linked account, try a wrong key and a wrong password separately. Confirm the encrypted draft still opens. Turn encryption off with the correct pair, sign out, and verify that the same current password works in another browser and the restored draft is readable.

## Pausing private sign-in

Disabling the backend private-login flag leaves encrypted data and existing sessions intact. Newly linked accounts retain standard sign-in. Legacy accounts with retired credentials need private sign-in restored with the same server setup or account recovery. Keep recovery keys safe and never decrypt real entries as a rollback without the owner’s decision.
