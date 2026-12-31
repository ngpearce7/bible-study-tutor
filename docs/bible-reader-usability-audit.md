# Bible tab usability audit

## Findings and local fixes

| Area | Finding | Change |
| --- | --- | --- |
| Bookmarks | Pressing Bookmarked saved the reference again. Chapter bookmarks behaved the same way. | Press the same control to remove the exact verse, range or chapter. The selection stays open. A bookmark on a larger range still applies to its verses. |
| Phone toolbar | Saving a bookmark required opening More. | Bookmark stays next to the reference. More still contains Context, Compare, Memory and Print. |
| Desktop toolbar | Two text links occupied an extra row above the icon buttons. | Context and Compare use the same icon and label treatment as the other actions. The toolbar wraps on narrower screens. |
| Saved passages | Removing a bookmark required a separate management screen. An × appeared even on entries that only contained a note. | My Bible activity → Saved offers Remove bookmark. Manage reading uses labelled controls and hides removal for note-only entries. |
| Notes and capacity | Removing a bookmark closed its editor. Creating an entry at the 30-entry limit could displace the last saved record. | Keep saved notes and active drafts. Ignore abandoned empty entries. Refuse a new entry at capacity while allowing an existing note to be bookmarked. |
| Manage reading | The route was buried under My Bible activity. Small tap targets and inconsistent headings made the lists hard to scan. | Added a direct Reader actions shortcut, larger controls and consistent headings. Search expands on demand for short lists. The notes filter appears when useful or active. |
| Chapter navigation | At 320 pixels the next arrow wrapped onto its own line. The read button stayed navy in dark mode. | Keep both arrows aligned and stack mobile icons over labels. Use reader appearance colours for the read action. |
| Help | Instructions directed phone users to More for bookmarks. | Updated the selection walkthrough, Help articles and contextual instructions. |

## Further simplifications worth considering

1. **Make saved ranges easier to identify.** A bookmark symbol beside a single verse may belong to a range. Show the range beside the selection and offer a shortcut to select it. Keep removal exact so touching a verse never deletes a wider bookmark accidentally.
2. **Separate browsing from management more clearly.** Saved and Recent overlap with Manage reading. A single saved-passages list with expandable note controls could eventually replace the duplicate lists. Retain the locked state and existing search, progress and plan entry points.
3. **Shorten mobile search.** The introductory text and separate full-width Search and Clear buttons take much of the screen before the criteria and results. Put Clear inside the field, keep the criteria summary visible and move matching guidance behind a help control.
4. **Reduce the translation comparison header.** On small phones, the three translation names consume several lines before the first verse. Offer a collapsible translation key while keeping the short codes on each passage and full names available to screen readers.

## Verification and limits

- Local production build, type checking, 35 Node checks and 489 Vitest tests passed. Automated coverage includes exact reference matching, draft preservation, capacity, locked notes and highlight removal confirmation.
- Chromium and WebKit checks used synthetic passages, blocked external requests and isolated browser storage. Bookmark writes simulated a ready guest locally. Tested saving, removing, reopening an attached note, removing from both lists, and keeping the chapter and verse independent.
- Checked phone, landscape and desktop layouts, paragraph reading, light and dark appearances, keyboard selection, range selection, undo, focus mode, history, book introductions, comparison, context, original-language link targeting, search criteria and Help navigation.
- No production account or live data was used. Cross-device persistence, real sign-in and unlock, third-party search results, physical devices and assistive technology still need real-world verification. No backend or data migration is part of this update.
