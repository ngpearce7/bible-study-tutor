import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { HelpCategories } from "./HelpCategories";
// Both static codes encode https://biblestudytutor.org/?shared=qr
import shareQr from "../assets/help/share.png";
import shareQrDark from "../assets/help/share-dark.png";
import { HelpArticle } from "./HelpArticle";
import { AppButton, Card, Eyebrow, colors } from "@/components/ui";
import { helpGuides, getHelpGuide, findHelpGuides, type HelpFilter } from "@/data/helpGuides";

export { default as InlineArticle } from "./HelpArticle";

const destinations = {
  home: ["Home", "home-outline"], bible: ["Bible", "reader-outline"],
  study: ["Study", "create-outline"], methods: ["Methods", "layers-outline"],
  plans: ["Plans", "calendar-outline"], memory: ["Memory", "sparkles-outline"],
  journal: ["Journal", "journal-outline"], account: ["Account", "person-circle-outline"],
  accountability: ["Community", "people-outline"], resources: ["Resources", "library-outline"]
} as const;
const feedbackCategories = [
  ["bug", "Bug"],
  ["confusing", "Confusing"],
  ["suggestion", "Suggestion"],
  ["encouragement", "Encouragement"],
  ["other", "Other"]
];

export function HelpTab({
  openCommunityGuide,
  styles,
  helpDarkMode,
  phoneLayout,
  firstName,
  setTab,
  openBibleFromPublicSource,
  openStudyFromPublicSource,
  shareAppLink,
  copyAppLink,
  appShareStatus,
  ResumeButtonComponent,
  linkedHelpId,
  clearLinkedHelp,
  expandedHelpGuideTitle,
  setExpandedHelpGuideTitle,
  feedbackCategory,
  setFeedbackCategory,
  feedbackMessage,
  setFeedbackMessage,
  submitUserFeedback,
  feedbackStatus,
  setFeedbackStatus,
  sendingFeedback
}: any) {
  const linked = getHelpGuide(linkedHelpId);
  const articleButton = useRef<View>(null);
  useEffect(() => {
    if (linkedHelpId !== "notification-centre") return;
    const frame = requestAnimationFrame(() => articleButton.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [linkedHelpId]);
  const [filter, setFilter] = useState<HelpFilter>(linked?.topic ?? "Popular");
  const [query, setQuery] = useState("");
  const [feedbackAt, setFeedbackAt] = useState<string | null>(null);
  const [includeTitle, setIncludeTitle] = useState(false);
  const article = helpGuides.find(guide => guide.id === feedbackAt);
  const context = article && includeTitle ? "\n\nHelp article — " + article.title : "";
  const messageLength = feedbackMessage.trim().length;
  const feedbackLength = messageLength + context.length;
  const validLength = messageLength >= 8 && feedbackLength <= 2000;
  const showFeedback = feedbackAt === "header";
  function toggleFeedback(place: string) {
    setIncludeTitle(false);
    if (!sendingFeedback) {
      setFeedbackStatus("");
      const guide = helpGuides.find(item => item.id === place);
      if (feedbackAt !== place && !feedbackMessage.trim()) {
        setFeedbackCategory(guide?.fix || guide?.topic === "Troubleshooting" ? "bug" : "suggestion");
      }
    }
    setFeedbackAt(feedbackAt === place ? null : place);
  }
  const guides = useMemo(() => linked ? [linked] : findHelpGuides(filter, query), [linked, filter, query]);
  const searching = !!query.trim();
  const accent = helpDarkMode ? "#d4a768" : colors.coral;
  const ink = helpDarkMode && styles.accountDarkTitle;
  const muted = helpDarkMode && styles.accountDarkMutedText;
  const card = helpDarkMode && styles.accountDarkMainCard;
  const chooseFilter = (next: HelpFilter) => {
    setFeedbackAt(null);
    clearLinkedHelp();
    setFilter(next);
    setQuery("");
    setExpandedHelpGuideTitle("");
  };

  const feedbackForm = feedbackAt && (
    <View style={layout.form}>
      <Text style={[styles.sectionTitle, helpDarkMode && styles.accountDarkTitle]}>Send feedback</Text>
      <Text style={[styles.helpCardText, helpDarkMode && styles.accountDarkMutedText]}>
        Tell us which screen you were on, what you tried and what happened. The app team receives your message linked to your profile, tab and device type. Leave out private notes, passwords and recovery keys.
      </Text>
      <View style={styles.feedbackCategoryRow}>
        {feedbackCategories.map(([key, label]) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`Set feedback category to ${label}`}
            accessibilityState={{ selected: feedbackCategory === key }}
            disabled={sendingFeedback}
            onPress={() => { setFeedbackStatus(""); setFeedbackCategory(key); }}
            style={[styles.feedbackCategoryChip, helpDarkMode && styles.helpDarkCategoryChip, feedbackCategory === key && styles.activeFeedbackCategoryChip, helpDarkMode && feedbackCategory === key && styles.accountDarkActiveOptionCard]}
          >
            <Text style={[styles.feedbackCategoryText, helpDarkMode && styles.accountDarkTitle, feedbackCategory === key && styles.activeFeedbackCategoryText]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {article && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: includeTitle }}
        aria-checked={includeTitle} disabled={sendingFeedback} onPress={() => setIncludeTitle(value => !value)}
        style={layout.feedback}>
        <Ionicons name={includeTitle ? "checkbox" : "square-outline"} size={22} color={accent} />
        <Text style={[styles.helpCardText, ink, { flex: 1 }]}>Include article title “{article.title}”</Text>
      </Pressable>}
      <TextInput
        accessibilityLabel="Feedback message"
        multiline
        value={feedbackMessage}
        editable={!sendingFeedback}
        onChangeText={text => { setFeedbackStatus(""); setFeedbackMessage(text); }}
        placeholder="For example, Study went blank after I unlocked my journal."
        placeholderTextColor={helpDarkMode ? "#9d927f" : undefined}
        style={[styles.input, styles.feedbackInput, helpDarkMode && styles.accountDarkInput]}
      />
      <Text style={[styles.helpCardText, muted]}>
        {feedbackLength > 2000 ? `Remove ${feedbackLength - 2000} more ${feedbackLength === 2001 ? "character" : "characters"} to send.` :
          messageLength < 8 ? "Write 8–2,000 characters, excluding spaces at the ends." : `${feedbackLength} / 2,000 characters`}
      </Text>
      <View style={styles.helpActionRow}>
        <AppButton label={sendingFeedback ? "Sending…" : "Send feedback"} disabled={!validLength || sendingFeedback} onPress={() => submitUserFeedback(feedbackMessage, feedbackCategory, context)} style={phoneLayout && styles.phoneFullWidthButton} />
      </View>
      {!!feedbackStatus && <Text accessibilityLiveRegion="polite" style={[styles.saveStatus, muted]}>
        {feedbackStatus === "sent" ? "Thank you. Your feedback has been sent. You can close this form." :
          feedbackStatus === "unavailable" ? "Your profile is still connecting. Your message is here. Try again in a moment." :
          feedbackStatus === "failed" ? "Feedback wasn’t sent. Your message is still here. Check your connection and wait at least 15 seconds before trying again. You can send up to 20 messages in 24 hours." :
          feedbackStatus}
      </Text>}
    </View>
  );

  function feedbackLink(place: string, label: string) {
    const open = feedbackAt === place;
    return <>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open}
        onPress={() => toggleFeedback(place)} style={layout.feedback}>
        <Ionicons name="chatbubble-outline" size={16} color={accent} />
        <Text style={[styles.helpCategoryText, layout.heading, ink]}>{open ? "Close feedback" : label}</Text>
      </Pressable>
      {open && feedbackForm}
    </>;
  }

  return (
    <View style={styles.helpPage}>
      <Card style={[styles.helpHeroCard, card]}>
        <View style={layout.row}>
          {linked ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Browse all help" style={layout.feedback} onPress={() => chooseFilter("Popular")}>
              <Ionicons name="chevron-back-outline" size={16} color={accent} />
              <Text style={[styles.helpCategoryText, ink]}>Browse all help</Text>
            </Pressable>
          ) : <Eyebrow>Help</Eyebrow>}
          <Pressable accessibilityRole="button" accessibilityLabel={showFeedback ? "Close feedback" : "Feedback"} aria-expanded={showFeedback} accessibilityState={{ expanded: showFeedback }}
            onPress={() => toggleFeedback("header")} style={layout.feedback}>
            <Ionicons name="chatbubble-outline" size={16} color={accent} />
            <Text style={[styles.helpCategoryText, ink]}>{showFeedback ? "Close feedback" : "Feedback"}</Text>
          </Pressable>
        </View>
        {showFeedback && feedbackForm}
        <Text accessibilityRole="header" style={[styles.title, ink]}>
          {linked ? `${linked.topic} help` : firstName ? `How can we help, ${firstName}?` : "How can we help?"}
        </Text>
        <View style={[layout.search, helpDarkMode && styles.accountDarkInput]}>
          <Ionicons name="search-outline" size={20} color={accent} />
          <TextInput
            accessibilityLabel="Search all help topics"
            placeholder="Search all help topics"
            placeholderTextColor={helpDarkMode ? "#bbb8b4" : colors.muted}
            value={query}
            autoCapitalize="none"
            returnKeyType="search"
            onChangeText={value => { setFeedbackAt(null); clearLinkedHelp(); setQuery(value); setExpandedHelpGuideTitle(""); }}
            style={[layout.input, ink]}
          />
          {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Clear help search" hitSlop={8} onPress={() => chooseFilter(filter)}>
            <Ionicons name="close-circle" size={21} color={accent} />
          </Pressable>}
        </View>
        {!linked && !searching && <HelpCategories filter={filter} choose={chooseFilter} dark={helpDarkMode} phone={phoneLayout} />}
      </Card>

      <Card style={[styles.helpSectionCard, card]}>
        {!linked && <View style={layout.row}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.sectionTitle, layout.heading, ink]}>
            {searching ? `${guides.length} ${guides.length === 1 ? "answer" : "answers"} across all topics`
              : filter === "Popular" ? "Popular questions" : filter === "All" ? "All questions" : filter}
          </Text>
        </View>}
        {!guides.length && <>
          <Text style={[styles.helpCardText, muted]}>Try fewer words, such as “insert verse” or “writing sync”.</Text>
          {feedbackLink("empty", "Can’t find an answer? Send feedback")}
          <AppButton label="Troubleshooting" variant="secondary" onPress={() => chooseFilter("Troubleshooting")} />
          <AppButton label="Browse all questions" variant="secondary" onPress={() => chooseFilter("All")} />
        </>}
        {guides.map(guide => {
          const open = !!linked || expandedHelpGuideTitle === guide.title;
          const [name, icon] = destinations[guide.target];
          const section = !openCommunityGuide ? undefined : guide.id === "community-prayers" ? "prayers"
            : ["community-friends", "community-invites", "community-circles"].includes(guide.id) ? "connections" : undefined;
          return (
            <View key={guide.id} style={[layout.item, helpDarkMode && styles.helpDarkGuideItem]}>
              <Pressable ref={linked ? articleButton : undefined} accessibilityRole="button" accessibilityLabel={guide.title} aria-expanded={open} accessibilityState={{ expanded: open }}
                style={layout.question} onPress={() => { setFeedbackAt(null); linked ? chooseFilter(linked.topic) : setExpandedHelpGuideTitle(open ? "" : guide.title); }}>
                <Ionicons name={icon} size={19} color={accent} />
                <Text style={[styles.helpGuideTitle, ink]}>{guide.title}</Text>
                <Ionicons name={open ? "chevron-up-outline" : "chevron-down-outline"} size={17} color={helpDarkMode ? "#bbb8b4" : colors.muted} />
              </Pressable>
              {open && <View style={layout.answer}>
                <HelpArticle guide={guide} dark={helpDarkMode} />
                {guide.id !== "feedback-trouble" && <ResumeButtonComponent label={section === "prayers" ? "Open prayer requests" : section === "connections" ? "Open Connections" : `Open ${name}`} icon={icon}
                  onPress={() => section ? openCommunityGuide(section) : setTab(guide.target)}
                  style={[phoneLayout && styles.phoneHelpGuideAction, helpDarkMode && styles.homeDarkResumeButton]}
                  labelStyle={[phoneLayout && styles.phoneHelpGuideActionText, helpDarkMode && styles.homeDarkResumeButtonText]}
                  iconColor={helpDarkMode ? "#d4a768" : undefined} />}
                {feedbackLink(guide.id, "Still stuck? Send feedback")}
              </View>}
            </View>
          );
        })}
        {linked && <AppButton label={`More ${linked.topic} guides`} variant="secondary"
          onPress={() => chooseFilter(linked.topic)} style={helpDarkMode && styles.homeDarkResumeButton}
          labelStyle={helpDarkMode && styles.homeDarkResumeButtonText} />}
      </Card>

      <Card style={[styles.helpHeroCard, card]}>
        <Text style={[styles.sectionTitle, ink]}>Quick links</Text>
        <View style={styles.helpActionRow}>
          <AppButton label="Open the Bible reader" onPress={() => openBibleFromPublicSource("help_hero")} style={phoneLayout && styles.phoneFullWidthButton} />
          <AppButton
            label="Start a guided study"
            variant="secondary"
            onPress={() => openStudyFromPublicSource("help_hero")}
            style={[phoneLayout && styles.phoneFullWidthButton, helpDarkMode && styles.homeDarkResumeButton]}
            labelStyle={helpDarkMode && styles.homeDarkResumeButtonText}
          />
          <AppButton
            label="Open journal"
            variant="secondary"
            onPress={() => setTab("journal")}
            style={[phoneLayout && styles.phoneFullWidthButton, helpDarkMode && styles.homeDarkResumeButton]}
            labelStyle={helpDarkMode && styles.homeDarkResumeButtonText}
          />
        </View>
      </Card>

      <Card style={[styles.helpShareCard, phoneLayout && styles.phoneHelpShareCard, helpDarkMode && styles.accountDarkMainCard]}>
        <View style={styles.helpShareCopy}>
          <View style={styles.feedbackHeader}>
            <Ionicons name="qr-code-outline" size={19} color={helpDarkMode ? "#d4a768" : colors.coral} />
            <Text style={[styles.helpCardTitle, helpDarkMode && styles.accountDarkTitle]}>Share Bible Study Tutor</Text>
          </View>
          <Text style={[styles.helpShareTitle, helpDarkMode && styles.accountDarkTitle]}>Invite someone to study Scripture with you.</Text>
          <Text style={[styles.helpCardText, helpDarkMode && styles.accountDarkMutedText]}>
            Bible Study Tutor is free and works on desktop and mobile. Scan the QR code, copy the link, or send it straight to a friend, church group, or Bible study partner.
          </Text>
          <Text selectable style={[styles.helpShareUrl, helpDarkMode && styles.helpDarkShareUrl]}>biblestudytutor.org</Text>
          <View style={styles.helpShareActions}>
            <ResumeButtonComponent label="Share app" icon="share-outline" onPress={shareAppLink} style={[phoneLayout && styles.phoneHelpShareButton, helpDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneHelpShareButtonText, helpDarkMode && styles.homeDarkResumeButtonText]} iconColor={helpDarkMode ? "#d4a768" : undefined} />
            <ResumeButtonComponent label="Copy link" icon="copy-outline" onPress={copyAppLink} style={[phoneLayout && styles.phoneHelpShareButton, helpDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneHelpShareButtonText, helpDarkMode && styles.homeDarkResumeButtonText]} iconColor={helpDarkMode ? "#d4a768" : undefined} />
          </View>
          {!!appShareStatus && <Text style={styles.saveStatus}>{appShareStatus}</Text>}
        </View>
        <View style={[styles.helpQrFrame, helpDarkMode && styles.helpDarkQrFrame]}>
          <Image
            source={helpDarkMode ? shareQrDark : shareQr}
            style={styles.helpQrImage}
            accessibilityLabel="QR code that opens Bible Study Tutor"
          />
          <Text style={[styles.helpQrCaption, helpDarkMode && styles.accountDarkMutedText]}>Scan to open</Text>
        </View>
      </Card>
    </View>
  );
}

const layout = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  form: { gap: 10, paddingVertical: 8 },
  feedback: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  search: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, minHeight: 46, color: colors.ink, fontSize: 16 },
  heading: { flex: 1 },
  item: { borderRadius: 12, borderColor: colors.line, borderWidth: 1, backgroundColor: colors.panel },
  question: { flexDirection: "row", alignItems: "center", gap: 10, padding: 13, minHeight: 50 },
  answer: { paddingHorizontal: 12, paddingBottom: 14, gap: 12 }
});
