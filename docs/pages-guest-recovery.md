# Pages domain redirect and guest recovery

Deploy the repository through the existing Cloudflare Pages Git build. The function lives in `functions/_middleware.js` outside the static export. Uploading only `dist` omits the redirect. Keep the old hostname available and avoid a second blanket redirect rule that would block guest recovery.

Only `bible-study-tutor.pages.dev` redirects to `https://biblestudytutor.org`. Ordinary page requests receive a permanent 301 with the same path and query. Preview hosts pass through. The recovery page, the separate original guest view and asset paths listed in `public/_routes.json` stay accessible on the original host.

## Recovering a guest

1. Use the device and browser that originally stored the guest. Close other Bible Study Tutor tabs.
2. While signed out on biblestudytutor.org, open Account and choose **Recover guest progress from pages.dev**. The direct link is <https://biblestudytutor.org/guest-recovery>.
3. Choose **Check previous guest** and allow the popup. Confirm the copy only on your own device.
4. Return to the app after confirmation. If the main site already has a different device key, choose **Open the original guest separately** in the popup. Keep the original browser storage intact.

This is a one-time copy. The two origins have separate browser storage. Device-only changes made later on the old origin do not automatically update the main site. The original guest key and data are retained. Account sessions and unrelated profiles are excluded. Cleared browser storage cannot be reconstructed by the redirect.

## Release checks

- Check the old homepage and a deep link with a query. Confirm the 301 destination retains the path and query. Check the main site and an actual branch preview for normal navigation.
- Check both recovery pages for a 200 response and noindex. Use synthetic guest data in isolation to check the copy and conflict flows. Do not log keys or private content.
- Confirm an existing signed-in session on the main site still opens normally. The redirect requires no Convex changes.
