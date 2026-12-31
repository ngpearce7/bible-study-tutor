# New Testament introductions · Phase 18E

**Editorial pass, 1 January 2027** · Codex. All 27 introductions have original prose and editorial outlines. A separate theological and copy review is pending. This record documents decisions and checks, without publication sign-off.

## Evidence

The [reader data](../public/bible-introductions.json) links primary passages beside claims. Each guide includes source notes for the relevant USCCB and ESV Global Study Bible material. These modern sources were consulted for comparison. Their commentary is not reproduced. The ESV introduction to 1–3 John covers all three letters. The USCCB reference for 2 Thessalonians points to chapter 2 and its interpretive notes.

Numbering follows the [Berean Standard Bible](https://berean.bible/licensing.htm) in the [HelloAO edition](https://bible.helloao.org/api/BSB/complete.json), the public-domain text used for the Psalms and Old Testament checks. The local file’s SHA-256 digest was `8041f048ad1c0079b19e2096f232e4cdfa8fe80e9a2d302772a8e274a976e460`. Readers retain their selected translation. Outline ranges describe entire divisions. The Read buttons open their first chapter or an excerpt within it.

## Decisions for independent review

The final section of each guide distinguishes quotation, narrative reuse, shared imagery and thematic comparison. The following passages identify the main decisions to revisit alongside the linked sources.

| Book | Evidence and editorial decision |
| --- | --- |
| Matthew | 9:9 and 10:3 identify the disciple. Treat authorship as tradition. Read Hosea 11:1 in its exodus context before Matthew 2:15. |
| Mark | Distinguish the ending at 16:8 in important early witnesses from 16:9–20 as printed in the BSB. Retain access to both. |
| Luke | 1:1–4 and Acts 1:1–3 connect the volumes. Distinguish the prologue’s use of testimony from the traditional identification of Luke. |
| John | 21:20–25 connects the book to the beloved disciple while leaving him unnamed. Set disputes within the Jewish world of Jesus. |
| Acts | 10:44–48 and 15:1–21 give the context for Gentile inclusion. The first-person travel passages do not settle the sources of Acts. |
| Romans | 4:9–17 uses the sequence in Genesis 15 and 17. Read the appeal to Gentiles in light of 11:17–24 and 15:22–29. |
| 1 Corinthians | 5:9 refers to earlier correspondence. Keep the account of love in its setting between chapters 12 and 14. |
| 2 Corinthians | 2:12–13 and 7:5–16 frame the account of ministry. Outline the received text without deciding whether it combines multiple letters. |
| Galatians | 2:11–21 anchors the discussion of justification in the dispute over eating together. Leave the geographical extent of Galatia open. |
| Ephesians | The address varies across early witnesses. Distinguish the named sender from discussion of composition and circulation. |
| Philippians | 4:10–20 concerns hunger, plenty and practical help. Avoid assigning an undisputed place of imprisonment. |
| Colossians | 2:16–23 describes specific pressures. Avoid naming a fully reconstructed rival system. |
| 1 Thessalonians | 4:13–18 gives comfort to mourners. Compare the imagery with Exodus 19 without constructing a timetable. |
| 2 Thessalonians | 2:5–8 presupposes prior oral instruction. Leave the restrainer unidentified and avoid inferring why some would not work in 3:6–15. |
| 1 Timothy | 1:3 and 3:14–16 locate Timothy’s task. Identify disagreement over authorship and the scope of 2:11–15. |
| 2 Timothy | 4:6–21 supports the farewell setting. The writer’s situation in the narrative and proposals for composition are distinct. |
| Titus | 1:10–16 is a polemic about teaching. Avoid treating a hostile saying as an assessment of an entire people. |
| Philemon | Verses 15–21 leave the debt conditional and the legal outcome unknown. Deuteronomy 15 is a comparison. |
| Hebrews | 2:3 and 13:22–25 offer clues without naming the writer. Read the priestly argument through Genesis 14 and Psalm 110. |
| James | 1:1 leaves the identification of James open. Read the claim about works in 2:14–26 alongside the examples of need, Abraham and Rahab. |
| 1 Peter | 1:1 and 5:12–14 identify the provinces and greetings. Avoid assuming a specific empire-wide decree or excusing abuse. |
| 2 Peter | 1:16–18 and 3:15–16 are relevant to authorship discussions. The imagery of time in Psalm 90 is not a calendar. |
| 1 John | 1:8–2:2 and 3:4–10 must be heard together. Avoid a complete reconstruction of the departing group. |
| 2 John | Verses 1 and 13 allow household and congregational readings. Verses 7–11 concern participation in teaching. |
| 3 John | The BSB includes the greetings in verse 14 where some editions have 15. Keep the elder’s account distinct from the unresolved outcome. |
| Jude | Verses 14–15 draw on the tradition preserved in 1 Enoch 1:9. Genesis 5:21–24 does not contain that prophecy. |
| Revelation | 1:3–11 situates the visions among seven churches. The divisions follow reporting order and leave disputed sequences and dates open. |

## Checks

The BSB check expanded each printed range into chapter and verse positions and compared it with the next range. Across 126 outline entries every book ran from its opening to its closing verse without omissions or overlaps. The first position of each preview matched its division. All 432 reference occurrences, including the 27 featured readings and 126 outline buttons, resolved in the check copy. The 39 Old Testament entries and all 66 featured references matched the preceding revision.

The [reader tests](../data/bookIntroductions.test.ts) check all 66 guide structures, the navigation parser and native data. The Ephesians test opens a KJV preview from another book, checks that the expanded outline survives the preview, and returns without changing the active passage or recorded progress. Reference and interface checks cannot determine whether an interpretation is sound.

The local web export was tested with outside connections blocked and BSB chapter requests served from the check copy. The 27 books were split between Chromium and WebKit, rotating widths of 1380, 390 and 320 pixels. Each guide was expanded, checked for horizontal overflow, used to preview one linked passage, collapsed and closed. No live account was used. Independent review should record reviewer, date, corrections and approval separately.
