export type LegalSectionContent = {
  title: string;
  body: string;
};

export const LEGAL_LAST_UPDATED = "December 6, 2026";

export const PRIVACY_POLICY_SECTIONS: LegalSectionContent[] = [
  {
    title: "Who we are",
    body: "Bible Study Tutor is a free Bible reading and study app available at biblestudytutor.org. For privacy questions, data requests, account deletion, or concerns, contact support@biblestudytutor.org."
  },
  {
    title: "Guest and account access",
    body: "We operate from Australia. You can use the app without giving us your name or email. A guest profile still uses a device identifier and can store work on our servers. Creating an account enables cross-device access and optional journal encryption."
  },
  {
    title: "Information you provide",
    body: "The app may store your name, email address if you create an account, unique username if you have an existing username-only account, password-protected account details, study notes, journal entries, saved highlights, bookmarks, memory verses, review dates, encouragements, feedback messages, app preferences, friend connections, friend codes, private circle memberships, invite codes, shared friend or circle posts, and reactions."
  },
  {
    title: "Faith and personal reflections",
    body: "Your notes, journal entries, encouragements, shared friend or circle posts, and feedback may include religious beliefs, prayer needs, personal struggles, or other sensitive reflections. This information can be highly personal. You can read without enabling writing sync. Local draft recovery can save as you type. Keep other people’s personal details out of your writing unless you have permission."
  },
  {
    title: "Your writing sync choice",
    body: "Writing sync is separate from account registration. The app asks permission to store and sync study writing, automatic drafts, reviews, encouragements, personal notes and reflections on US servers. This trial is limited to the selected administrator. We record the latest choice, notice version and date for your profile. You can change your choice in Account → Writing sync. Turning it off stops new writing sync requests from this app. Earlier uploads, local recovery copies and shared posts may remain. You can delete individual items or contact support about removal. Reading activity, account settings and feedback use separate features. Sharing requires a separate action."
  },
  {
    title: "Optional journal encryption",
    body: "Encryption is off by default. The selected administrator can turn it on under Account → Privacy & data. Turning encryption off during the admin preview sends the restored writing back to the service in readable form. Backups may retain readable copies even if encryption is enabled again. Your device generates a separate journal recovery key and encrypts study answers, draft writing, study markups, private insights, review notes, private encouragements, highlight reflections, bookmark notes and memory verse notes before sending new content to our servers. The app sends an account-specific verification value to the server and uses your journal key on your device. Encryption reduces the risk of exposure if stored records are accessed. It does not prevent every form of unauthorised access."
  },
  {
    title: "What remains readable",
    body: "Until setup finishes, some existing records may still be readable by the service. Unlock to resume interrupted conversion. Historical backups and copies made before conversion may retain readable content. Account and activity data, passage references, methods, dates, verse text saved in Memory, collection names, reading plans, feedback, shared posts and other recipients’ copies are outside this protection. Sharing creates a readable copy. With encryption on, editing your private original does not update a shared copy. Review shared posts separately. Guest and other unencrypted writing can be read by systems and people with appropriate database access."
  },
  {
    title: "Keys, devices and local copies",
    body: "Keep a separate copy of your journal key in a safe place. Password resets and account recovery codes cannot restore it. If you enable Unlock with sign-in, this browser protects a local journal key copy using your password and a browser key. Someone with both your password and access to the browser may read your writing. Clearing browser storage or changing your password can require another unlock method. If you choose Remember this device, supported browsers can store a journal key encrypted using a passkey. Your passkey provider may sync that passkey. Forget this device removes the local key copy, and the passkey may remain in your password manager. Supported mobile apps can save a key protected by device biometrics. Biometric checks use your device’s authentication system. Changing biometric settings, losing the device or reinstalling may remove that access. This version encrypts local recovery drafts and bookmark caches using a device or browser key. Old copies on other devices may remain. Device encryption cannot protect an unlocked session, compromised software, screenshots, exported text or the clipboard. Lock the app or sign out on shared devices."
  },
  {
    title: "How we use information",
    body: "We use your information to create and secure your account, save and sync your studies, personalize encouragement by name, restore your work across devices, provide Bible reading, journaling, memory, encouragement, friend, and private circle tools, respond to feedback, improve the app, and protect the service from misuse."
  },
  {
    title: "Information we do not intentionally collect",
    body: "Bible Study Tutor does not intentionally collect payment card details, precise location, government identity numbers, or contact lists. The app does not sell personal study data."
  },
  {
    title: "Local and cloud storage",
    body: "If you use the app without signing in, some preferences and local work may be connected to your device. If you create an account, account-linked data is stored through Convex so it can sync between devices. The live Convex deployment currently runs in the United States."
  },
  {
    title: "Hosting and service providers",
    body: "The website is hosted with Cloudflare Pages and the app backend is provided by Convex. We use Resend to deliver account verification and password recovery emails to addresses you provide. These providers process data needed to deliver, secure, store, and operate the app. Depending on how those services route traffic and store data, information may be processed outside Australia."
  },
  {
    title: "Email verification",
    body: "New email and password accounts receive a one-time code before the first sign-in. Existing email accounts can confirm their address during a 90-day period beginning with their first signed-in visit after this change. We store whether an address has been confirmed, the start of that period, limited reminder state, and short-lived verification code data. We do not send routine verification reminder emails. Existing username-only accounts are not asked to verify an email address."
  },
  {
    title: "Local storage and device information",
    body: "The app may use local storage on your device to remember settings such as Bible translation, reading position, focus mode, device profile, and sign-in state. Hosting and backend providers may also process normal technical information such as browser type, request details, and security logs."
  },
  {
    title: "Admin insights and feedback",
    body: "Administrators may view feedback you submit and limited app insights such as account/profile counts, recent activity types, broad Bible-book and feature usage, app share counts, public-page actions, provider reliability, blocked security events, account suspension status, and admin review notes. Analytics do not intentionally record Scripture search text, exact passage references, study answers, journal text, notes, prayers, names, email addresses, stack traces, or full request URLs. Anonymous, session-only identifiers may be used to understand movement between public pages and broad actions."
  },
  {
    title: "Study coaching",
    body: "Study coaching is generated locally in the app using built-in prompts. It does not send notes to an AI provider, use paid AI credits, or require an AI account."
  },
  {
    title: "Sharing from the app",
    body: "The app can help you copy or share study insights, encouragement messages, and the Bible Study Tutor link. It can also let you share insights and encouragements with accepted friends or invite-only private circles, where the selected recipients can view and react to shared posts. We may count that a share, copy-link, QR-code arrival, post, or reaction happened. Once you share content outside the app, that outside service or recipient controls what happens to it."
  },
  {
    title: "Data retention and deletion",
    body: "We keep account and study data while your account is active or while it is needed to operate the app. An unsigned local profile with no saved work may be automatically deleted in full after 60 days without a recorded online visit. We measure inactivity from the last recorded use; existing local profiles receive at least 60 days from when this cleanup process first checks them. Local profiles with saved work and signed-in accounts are excluded from this automatic cleanup. If an empty local profile is removed, returning on that device creates a new one. We do not currently delete signed-in accounts solely for inactivity. If this is introduced, an account will not be eligible until at least three years after its last successful sign-in, with additional time for accounts created before this policy. We will provide an opportunity to export saved work and advance notices in the app; accounts with a verified contact email may also receive email reminders. Existing username-only accounts without a verified contact email cannot receive email reminders. Raw signed-in usage events are scheduled for deletion after 30 days, and raw public analytics and reliability events after 14 days. Aggregated daily totals may be retained for up to 400 days. You can delete many items inside the app, including journal entries, memory verses, bookmarks, notes, drafts, encouragements, and shared friend or circle posts. Editing or deleting a shared post updates or removes it inside the app, but it cannot control content already copied, screenshotted, remembered, or shared outside the app. To request account deletion or broader data removal, contact support@biblestudytutor.org."
  },
  {
    title: "Access, correction, deletion, and complaints",
    body: "You can update your name and account details in the Account tab. To ask for access to your data, correction of data, deletion, or to raise a privacy concern, contact support@biblestudytutor.org. Please identify the account and describe your request without including passwords, keys or private writing. We may need to verify your identity. Support reviews the issue and may ask for more information before responding with the outcome and any available next steps. Support has no journal key recovery feature. If a concern remains unresolved, you can contact the Office of the Australian Information Commissioner at oaic.gov.au about your complaint."
  },
  {
    title: "Security",
    body: "The app uses account access controls, server-side permission checks and rate limits on selected actions. No online service can be guaranteed completely secure, so use a strong password and sign out on shared devices."
  },
  {
    title: "Privacy incidents",
    body: "Report suspected unauthorised access to support@biblestudytutor.org. Include what happened and when, but leave out passwords, recovery keys and journal text. The response depends on the circumstances and any applicable notification requirements."
  },
  {
    title: "Children and shared devices",
    body: "Bible Study Tutor is intended for general church and personal study use. If a child uses the app, a parent or guardian should supervise their account and what they write. On shared devices, sign out when finished."
  },
  {
    title: "Changes to this policy",
    body: "We may update this policy as the app changes. The latest version will be shown in the Account tab and will include the date it was last updated."
  }
];

export const TERMS_OF_SERVICE_SECTIONS: LegalSectionContent[] = [
  {
    title: "Acceptance of these terms",
    body: "The normal signup terms remain in effect during this trial. Permission to sync personal writing is a separate choice."
  },
  {
    title: "Purpose of the app",
    body: "Bible Study Tutor is a free study tool designed to support Bible reading, guided study methods, journaling, memorization, bookmarks, highlights, printable worksheets, feedback, private friends, invite-only circles, and simple community encouragements."
  },
  {
    title: "Not professional advice",
    body: "The app is not a substitute for pastoral care, counselling, medical, legal, financial, emergency, or crisis support. If you need urgent help, contact appropriate local services, church leaders, or qualified professionals."
  },
  {
    title: "Your account",
    body: "Creating an account is free and requires an email address that you confirm with a code before signing in. Existing username-only accounts can still sign in. You are responsible for keeping your sign-in details secure and for activity on your account. Use accurate account information, sign out on shared devices, and tell us if you believe your account has been misused."
  },
  {
    title: "Confirming an email address",
    body: "If you create an account, you need to enter a one-time code sent to your email address before signing in. Existing email account holders have 90 days from their first signed-in visit after the change to confirm their address. During and after that period, saved Bible reading, studies, plans, and Memory remain available. After the period, email-based friend invitations require a confirmed address. Existing username-only accounts are unaffected."
  },
  {
    title: "Inactive accounts",
    body: "We do not currently remove signed-in accounts just because they are inactive. If we introduce inactive-account cleanup, your account and account-linked saved work may be permanently deleted only after at least three years without a successful sign-in. Signing in resets the inactivity period. Existing accounts will receive additional notice and time before any such rule starts. We will make it possible to export saved work and provide advance notice in the app; we may also send reminders to verified contact email addresses. If you have an existing username-only account without a verified contact email, we cannot send you email reminders, so please keep a recovery code and check the app occasionally."
  },
  {
    title: "Your content",
    body: "You keep ownership of the notes, reflections, encouragements, shared friend or circle posts, reactions, and feedback you create. You give Bible Study Tutor permission to store and process that content so the app can provide its features, sync your account, improve the service, and respond to feedback."
  },
  {
    title: "Private community use",
    body: "Community features are intentionally limited to accepted friends and invite-only private circles. There is no public feed. If you post to a circle, other members of that circle can see the post and may respond with simple reactions. Only share content you are comfortable sharing with that group."
  },
  {
    title: "Write and share wisely",
    body: "You are responsible for what you write, save, copy, post, react to, or share from the app. Do not use the app to harass, threaten, exploit, mislead, or harm others, and do not add another person's private information without permission."
  },
  {
    title: "Bible translations and third-party content",
    body: "The app currently uses free public-domain or permission-friendly Bible text options such as BSB, WEB, and KJV so the core study, memory, journal, and worksheet features can remain free and accessible. Cross-reference data is adapted from CrossReferences.org Bible cross-reference data, licensed under CC BY 4.0 and derived from the Treasury of Scripture Knowledge tradition."
  },
  {
    title: "Free access and future changes",
    body: "The intention is to keep the core app free and accessible to the church. Features, hosting, and Bible translation availability may change over time, especially while the app is still growing."
  },
  {
    title: "Fair use and security",
    body: "Do not scrape, spam, overload, reverse engineer, bypass security, attempt to access another user's data, interfere with the service, or use automated/bot activity in a way that harms the app or other users."
  },
  {
    title: "Respectful use",
    body: "Do not use the app to store or share unlawful, abusive, exploitative, hateful, threatening, or deliberately misleading content. Do not impersonate another person or use the app to harm churches, groups, or individuals."
  },
  {
    title: "Feedback",
    body: "If you send feedback, you allow us to review it, store it, classify it, act on it, and use it to improve the app. Please do not include private information in feedback unless it is necessary."
  },
  {
    title: "Availability",
    body: "The app is provided as-is. We aim to keep it reliable, but we cannot promise uninterrupted access, permanent data availability, or that every feature will always work on every device or browser."
  },
  {
    title: "Account limits or removal",
    body: "We may limit, suspend, review, or remove access if an account appears to be used for abuse, security attacks, unlawful activity, automated misuse, or conduct that harms the app or other users."
  },
  {
    title: "Liability",
    body: "To the extent permitted by law, Bible Study Tutor is not liable for indirect loss, lost data, missed spiritual or practical outcomes, or decisions you make based on app content. Use Scripture, wisdom, community, and qualified help together."
  },
  {
    title: "Keeping copies of your work",
    body: "Access to saved writing can be interrupted by device loss, lost keys or service problems. Keep separate copies of important work in a safe place. The app is a study aid. Seek qualified advice for decisions that need professional guidance."
  },
  {
    title: "Journal encryption and recovery",
    body: "If you enable journal encryption, you are responsible for keeping your journal recovery key safe. Setup encrypts existing eligible records. Turning off encryption restores readable writing to the service. If your account password unlocks your journal through private sign-in, the service verifies that password and saves a hash for standard sign-in. Losing all copies of your key and device unlock access may permanently prevent access to your signed-in workspace. Support cannot recover the key or restore protected text. Keep a separate secure copy before enabling encryption. Shared content and metadata have the limits described in the Privacy Policy."
  },
  {
    title: "Australian operation",
    body: "Bible Study Tutor is operated from Australia. Nothing in these terms excludes, restricts or modifies rights or remedies that cannot be excluded under the Australian Consumer Law or other applicable law."
  },
  {
    title: "Changes to these terms",
    body: "These terms may change as the app changes. Check the version and date in Account when reviewing an update."
  }
];
