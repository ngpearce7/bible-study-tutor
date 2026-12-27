import { resourceLinkProps } from "./resourceLink";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "./theme";

const resources = [
  ["Beginner guides", "Start a five-minute study of Mark with guided questions.", "compass-outline", "/bible-study-for-beginners#practice"],
  ["Study by Bible book", "Choose a book and explore a passage with a worked example.", "library-outline", "/study-examples#bible-books"],
  ["Study methods", "Compare SOAP, inductive study and other ways to read a passage.", "layers-outline", "/bible-study-methods/compare"],
  ["Printable worksheets", "Download free fillable PDFs for personal or group study.", "print-outline", "/printable-bible-study-worksheets#printables"],
  ["Scripture memorisation", "Practise missing words, review verses or make memory cards.", "sparkles-outline", "/study-examples#scripture-memory"],
  ["Reading plans", "Try seven days of readings with a question for each day.", "calendar-outline", "/bible-reading-plan-app#practice"],
  ["Seasonal studies", "Explore Advent, Christmas, Holy Week and Easter with readings and memory verses.", "sunny-outline", "/study-examples#seasonal-studies"],
  ["Small groups and churches", "Find discussion questions, youth activities and leader guides.", "people-outline", "/study-examples#small-groups-and-churches"],
  ["Journals and notes", "Explore sample entries and ways to reflect on Scripture.", "journal-outline", "/study-examples#journals-and-notes"]
] as const;

const externalResources = [
  ["Anselm Project interactive atlas", "Find biblical locations, trace journeys and measure distances on a relief map.", "map-outline", "https://www.anselm-project.com/atlas/"],
  ["The Anselm Project", "Explore the Bible, listen to Scripture or look up a word in the lexicon.", "globe-outline", "https://www.anselm-project.com/"],
  ["Bible Hub passage", "Look up a passage and compare translations side by side.", "reader-outline", "https://biblehub.com/"],
  ["Bible Hub commentaries", "Compare how different commentators explain a verse.", "albums-outline", "https://biblehub.com/commentaries/"],
  ["Enduring Word commentary", "Choose a book and chapter for David Guzik’s commentary and practical applications.", "book-outline", "https://enduringword.com/commentary/"],
  ["BibleProject book guides", "Explore the structure, themes and context of a book of the Bible.", "library-outline", "https://bibleproject.com/guides/"],
  ["STEP Bible", "Study Hebrew and Greek words and find where else they appear in Scripture.", "search-outline", "https://www.stepbible.org/"]
] as const;

type Layout = { dark: boolean; phone: boolean };

function ResourceGrid({ items, dark, phone }: Layout & { items: typeof resources | typeof externalResources }) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const tile = dark ? theme.dark.raised : theme.light.soft;
  return (
    <View style={[styles.grid, phone && styles.column]}>
      {items.map(([title, description, icon, path]) => (
        <Pressable
          key={path}
          accessibilityRole="link"
          accessibilityLabel={title}
          accessibilityHint={description}
          {...resourceLinkProps(path)}
          style={({ pressed }) => [
            styles.row, !phone && styles.half,
            { backgroundColor: pressed ? palette.selected : palette.surface, borderColor: palette.line }
          ]}
        >
          <View style={[styles.icon, { backgroundColor: tile }]}>
            <Ionicons name={icon} size={22} color={accent} />
          </View>
          <View style={styles.copy}>
            <Text style={[styles.title, { color: palette.ink }]}>{title}</Text>
            <Text style={[styles.description, { color: palette.muted }]}>{description}</Text>
          </View>
          <Ionicons name="open-outline" size={17} color={accent} />
        </Pressable>
      ))}
    </View>
  );
}

export default function ResourcesTab({ dark, phone }: Layout) {
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const target = Platform.OS === "web" ? "a new tab" : "your browser";

  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={[styles.heading, { color: palette.ink }]}>Resources</Text>
      <Text style={[styles.intro, { color: palette.muted }]}>Free guides and activities open in {target}.</Text>
      <ResourceGrid items={resources} dark={dark} phone={phone} />
      <Pressable accessibilityRole="link" {...resourceLinkProps("/study-examples")} style={styles.all}>
        <Text style={[styles.allText, { color: accent }]}>Browse all study examples</Text>
        <Ionicons name="open-outline" size={16} color={accent} />
      </Pressable>
      <Text accessibilityRole="header" style={[styles.sectionHeading, { color: palette.ink }]}>External resources</Text>
      <Text style={[styles.intro, { color: palette.muted }]}>
        These sites open in {target}. For links to your current passage, open Study helps in the Study tab.
      </Text>
      <ResourceGrid items={externalResources} dark={dark} phone={phone} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: "100%", maxWidth: 1020, alignSelf: "center", gap: 10 },
  heading: { fontSize: 28, fontWeight: "800", letterSpacing: -0.6 },
  sectionHeading: { marginTop: 16, fontSize: 23, fontWeight: "800", letterSpacing: -0.4 },
  intro: { fontSize: 16, lineHeight: 23, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  column: { flexDirection: "column", flexWrap: "nowrap" },
  half: { flexBasis: "47%", flexGrow: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, minWidth: 0 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontSize: 17, fontWeight: "700", lineHeight: 22 },
  description: { fontSize: 14, lineHeight: 20 },
  all: { flexDirection: "row", alignItems: "center", alignSelf: "center", minHeight: 48, gap: 8 },
  allText: { fontSize: 15, fontWeight: "700", textDecorationLine: "underline" }
});
