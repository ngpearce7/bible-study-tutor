import Ionicons from "@expo/vector-icons/Ionicons";
import { useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { HelpScreenshot } from "@/components/HelpScreenshot";
import { AppButton, Card, Eyebrow, colors } from "@/components/ui";
import { findHelpGuides, helpTopics, type HelpFilter } from "@/data/helpGuides";

const filters: HelpFilter[] = ["Popular", ...helpTopics, "All"];
const destinations = {
  home: ["Home", "home-outline"], bible: ["Bible", "reader-outline"],
  study: ["Study", "create-outline"], methods: ["Methods", "layers-outline"],
  plans: ["Plans", "calendar-outline"], memory: ["Memory", "sparkles-outline"],
  journal: ["Journal", "journal-outline"], account: ["Account", "person-circle-outline"],
  accountability: ["Community", "people-outline"], resources: ["Resources", "library-outline"]
} as const;
const captions = {
  bible: "Select a verse to see actions for that passage.",
  study: "Write your answer below the prompt for each step.",
  memory: "In the second step, fill in the missing words.",
  journal: "Use the date or passage to find a saved entry."
};

const feedbackCategories = [
  ["bug", "Bug"],
  ["confusing", "Confusing"],
  ["suggestion", "Suggestion"],
  ["encouragement", "Encouragement"],
  ["other", "Other"]
];

export function HelpTab({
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
  appShareQrDarkUri,
  appShareQrUri,
  ResumeButtonComponent,
  expandedHelpGuideTitle,
  setExpandedHelpGuideTitle,
  feedbackCategory,
  setFeedbackCategory,
  feedbackMessage,
  setFeedbackMessage,
  submitUserFeedback,
  feedbackStatus
}: any) {
  const [filter, setFilter] = useState<HelpFilter>("Popular");
  const [query, setQuery] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const guides = useMemo(() => findHelpGuides(filter, query), [filter, query]);
  const searching = !!query.trim();
  const accent = helpDarkMode ? "#d4a768" : colors.coral;
  const ink = helpDarkMode && styles.accountDarkTitle;
  const muted = helpDarkMode && styles.accountDarkMutedText;
  const card = helpDarkMode && styles.accountDarkMainCard;
  const chooseFilter = (next: HelpFilter) => {
    setFilter(next);
    setQuery("");
    setExpandedHelpGuideTitle("");
  };

  return (
    <View style={styles.helpPage}>
      <Card style={[styles.helpHeroCard, card]}>
        <View style={layout.row}>
          <Eyebrow>Help</Eyebrow>
          <Pressable accessibilityRole="button" accessibilityLabel={showFeedback ? "Close feedback" : "Feedback"} aria-expanded={showFeedback} accessibilityState={{ expanded: showFeedback }}
            onPress={() => setShowFeedback(!showFeedback)} style={layout.feedback}>
            <Ionicons name="chatbubble-outline" size={16} color={accent} />
            <Text style={[styles.helpCategoryText, ink]}>{showFeedback ? "Close feedback" : "Feedback"}</Text>
          </Pressable>
        </View>
        <Text accessibilityRole="header" style={[styles.title, ink]}>
          {firstName ? `How can we help, ${firstName}?` : "How can we help?"}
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
            onChangeText={value => { setQuery(value); setExpandedHelpGuideTitle(""); }}
            style={[layout.input, ink]}
          />
          {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Clear help search" hitSlop={8} onPress={() => chooseFilter(filter)}>
            <Ionicons name="close-circle" size={21} color={accent} />
          </Pressable>}
        </View>
        {!searching && <View style={styles.helpCategoryRow}>
          {filters.map(label => {
            const active = filter === label;
            return (
              <Pressable key={label} accessibilityRole="button" accessibilityLabel={`Show ${label} help topics`}
                aria-pressed={active} accessibilityState={{ selected: active }} onPress={() => chooseFilter(label)}
                style={[styles.helpCategoryChip, layout.chip, helpDarkMode && styles.helpDarkCategoryChip, active && styles.activeHelpCategoryChip]}>
                <Text style={[styles.helpCategoryText, ink, active && styles.activeHelpCategoryText]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>}
      </Card>

      {showFeedback && (
        <Card style={[styles.helpSectionCard, helpDarkMode && styles.accountDarkMainCard]}>
          <Text style={[styles.sectionTitle, helpDarkMode && styles.accountDarkTitle]}>Send feedback</Text>
          <Text style={[styles.helpCardText, helpDarkMode && styles.accountDarkMutedText]}>
            Use this for bugs, confusing areas, suggestions, or encouragement. Feedback is saved with basic context so it can be reviewed without needing private study notes.
          </Text>
          <View style={styles.feedbackCategoryRow}>
            {feedbackCategories.map(([key, label]) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`Set feedback category to ${label}`}
                accessibilityState={{ selected: feedbackCategory === key }}
                onPress={() => setFeedbackCategory(key)}
                style={[styles.feedbackCategoryChip, helpDarkMode && styles.helpDarkCategoryChip, feedbackCategory === key && styles.activeFeedbackCategoryChip, helpDarkMode && feedbackCategory === key && styles.accountDarkActiveOptionCard]}
              >
                <Text style={[styles.feedbackCategoryText, helpDarkMode && styles.accountDarkTitle, feedbackCategory === key && styles.activeFeedbackCategoryText]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            accessibilityLabel="Feedback message"
            multiline
            value={feedbackMessage}
            onChangeText={setFeedbackMessage}
            placeholder="What should be improved, fixed, or made clearer?"
            placeholderTextColor={helpDarkMode ? "#9d927f" : undefined}
            style={[styles.input, styles.feedbackInput, helpDarkMode && styles.accountDarkInput]}
          />
          <View style={styles.helpActionRow}>
            <AppButton label="Send feedback" onPress={submitUserFeedback} style={phoneLayout && styles.phoneFullWidthButton} />
          </View>
          {!!feedbackStatus && <Text style={styles.saveStatus}>{feedbackStatus}</Text>}
        </Card>
      )}

      <Card style={[styles.helpSectionCard, card]}>
        <View style={layout.row}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.sectionTitle, layout.heading, ink]}>
            {searching ? `${guides.length} ${guides.length === 1 ? "answer" : "answers"} across all topics`
              : filter === "Popular" ? "Popular questions" : filter === "All" ? "All questions" : filter}
          </Text>
        </View>
        {!guides.length && <>
          <Text style={[styles.helpCardText, muted]}>Try a shorter search like “insert verse” or “writing sync”, or send us your question using Feedback above.</Text>
          <AppButton label="Browse all questions" variant="secondary" onPress={() => chooseFilter("All")} />
        </>}
        {guides.map(guide => {
          const open = expandedHelpGuideTitle === guide.title;
          const [name, icon] = destinations[guide.target];
          return (
            <View key={guide.title} style={[layout.item, helpDarkMode && styles.helpDarkGuideItem]}>
              <Pressable accessibilityRole="button" accessibilityLabel={guide.title} aria-expanded={open} accessibilityState={{ expanded: open }}
                style={layout.question} onPress={() => setExpandedHelpGuideTitle(open ? "" : guide.title)}>
                <Ionicons name={icon} size={19} color={accent} />
                <Text style={[styles.helpGuideTitle, ink]}>{guide.title}</Text>
                <Ionicons name={open ? "chevron-up-outline" : "chevron-down-outline"} size={17} color={helpDarkMode ? "#bbb8b4" : colors.muted} />
              </Pressable>
              {open && <View style={layout.answer}>
                {guide.steps.map((step, index) => (
                  <View key={step} style={styles.helpGuideStep}>
                    <Text style={[styles.helpGuideStepNumber, helpDarkMode && styles.helpDarkGuideStepNumber]}>{index + 1}</Text>
                    <Text style={[styles.helpGuideStepText, layout.step, helpDarkMode && styles.accountDarkText]}>{step}</Text>
                  </View>
                ))}
                {guide.preview && <HelpScreenshot title={name} caption={captions[guide.preview]} variant={guide.preview} darkMode={helpDarkMode} styles={styles} />}
                <ResumeButtonComponent label={`Open ${name}`} icon={icon} onPress={() => setTab(guide.target)}
                  style={[phoneLayout && styles.phoneHelpGuideAction, helpDarkMode && styles.homeDarkResumeButton]}
                  labelStyle={[phoneLayout && styles.phoneHelpGuideActionText, helpDarkMode && styles.homeDarkResumeButtonText]}
                  iconColor={helpDarkMode ? "#d4a768" : undefined} />
              </View>}
            </View>
          );
        })}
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
            source={{ uri: helpDarkMode ? appShareQrDarkUri : appShareQrUri }}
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
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  feedback: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34 },
  search: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, minHeight: 46, color: colors.ink, fontSize: 16 },
  chip: { minHeight: 36, justifyContent: "center" },
  heading: { flex: 1 },
  item: { borderRadius: 12, borderColor: colors.line, borderWidth: 1, backgroundColor: colors.panel },
  question: { flexDirection: "row", alignItems: "center", gap: 10, padding: 13, minHeight: 50 },
  answer: { paddingHorizontal: 12, paddingBottom: 14, gap: 12 },
  step: { fontSize: 14, lineHeight: 21 }
});
