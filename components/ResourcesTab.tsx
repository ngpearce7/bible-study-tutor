import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { categories, findResources, resourceDomain, type Resource, type ResourceCategory } from "@/data/resources";
import { resourceLinkProps } from "./resourceLink";
import { theme } from "./theme";

const labels = {
  "Study guides": ["book-outline", "Study guide"],
  "Printables": ["print-outline", "Printable"],
  "External tools": ["globe-outline", "External tool"]
} as const;
const target = Platform.OS === "web" ? "a new tab" : "your browser";

function ResourcePreview({ item }: { item: Resource }) {
  const [attempt, setAttempt] = useState(0);
  const source = item.image;
  // Expo exports a local URI on web. Paint it directly instead of waiting for
  // React Native Web to preload it and apply a separate background image.
  if (Platform.OS === "web" && typeof source === "object" && "uri" in source && source.uri) {
    if (attempt > 1) {
      return <View style={s.unavailable}>
        <Ionicons name="image-outline" size={24} color={theme.light.muted} />
        <Text style={s.unavailableText}>Preview unavailable</Text>
      </View>;
    }
    return <img alt="" draggable={false} src={attempt ? source.uri + (source.uri.includes("?") ? "&" : "?") + "retry=1" : source.uri}
      onError={() => setAttempt(attempt + 1)}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
  }
  return <Image accessible={false} source={source} resizeMode="cover" style={s.image} />;
}

function FeaturedAtlas({ item, narrow }: { item: Resource; narrow: boolean }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel="Open the atlas — Anselm Project"
      accessibilityHint={`Opens the interactive map in ${target}.`} {...resourceLinkProps(item.path)}
      style={[s.hero, narrow && s.stacked]}>
      <View style={[s.featureCopy, narrow && s.compactCopy]}>
        <View style={s.tag}>
          <Ionicons name="map-outline" size={17} color="#ffdaa2" />
          <Text style={[s.label, s.featureLabel]}>Featured tool · Anselm Project</Text>
        </View>
        <Text style={[s.featureTitle, narrow && s.smallTitle]}>Explore the world of the Bible</Text>
        <Text style={s.featureDescription}>Find biblical places, follow journeys and measure distances on an interactive map.</Text>
        <View style={s.cta}>
          <Text style={s.ctaText}>Open the atlas</Text>
          <Ionicons name="open-outline" size={17} color={theme.brand.navy} />
        </View>
      </View>
      <View style={narrow ? s.phoneMap : s.map}>
        <ResourcePreview item={item} />
      </View>
    </Pressable>
  );
}

function ResourceCard({ item, dark, width }: { item: Resource; dark: boolean; width: number }) {
  const palette = dark ? theme.dark : theme.light;
  const [hovered, setHovered] = useState(false);
  const [icon, label] = labels[item.category];
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const tint = item.category === "External tools" ? (dark ? "#9fc9ed" : "#33668b")
    : dark ? theme.dark.bronze : theme.light.bronzeText;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={item.title}
      accessibilityHint={`${item.description} Opens in ${target}.`} {...resourceLinkProps(item.path)}
      onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [s.card, { width, borderColor: hovered ? accent : palette.line,
        backgroundColor: pressed ? palette.selected : palette.surface }]}>
      <View style={[s.window, { borderColor: palette.line }]}>
        <View style={[s.bar, { backgroundColor: dark ? theme.dark.raised : theme.light.soft }]}>
          <View style={s.dots}><View style={s.dot} /><View style={s.dot} /><View style={s.dot} /></View>
          <Text style={[s.domain, { color: palette.muted }]}>{resourceDomain(item.path)}</Text>
        </View>
        <View style={s.preview}>
          <ResourcePreview item={item} />
        </View>
      </View>
      <View style={s.copy}>
        <View style={s.tag}>
          <Ionicons name={icon} size={15} color={tint} />
          <Text style={[s.label, { color: tint }]}>{label}</Text>
        </View>
        <View style={s.titleRow}>
          <Text style={[s.title, { color: palette.ink }]}>{item.title}</Text>
          <Ionicons name="open-outline" size={17} color={accent} />
        </View>
        <Text style={[s.description, { color: palette.muted }]}>{item.description}</Text>
      </View>
    </Pressable>
  );
}

export default function ResourcesTab({ dark, phone }: { dark: boolean; phone: boolean }) {
  const [width, setWidth] = useState(0);
  const [category, setCategory] = useState<ResourceCategory>("All resources");
  const [query, setQuery] = useState("");
  const palette = dark ? theme.dark : theme.light;
  const accent = dark ? theme.dark.bronze : theme.brand.navy;
  const ink = { color: palette.ink };
  const muted = { color: palette.muted };
  const surface = { backgroundColor: palette.surface, borderColor: palette.line };
  const narrow = width ? width < 600 : phone;
  const columns = narrow ? 1 : width < 880 ? 2 : 3;
  const results = findResources(category, query);
  const browsing = !query.trim() && category === "All resources";
  const featured = browsing ? results.find(item => "featured" in item && item.featured) : undefined;
  const heading = query.trim() ? "Search results" : browsing ? "Browse resources" : category;

  return (
    <View style={s.page} onLayout={event => setWidth(Math.floor(event.nativeEvent.layout.width))}>
      <View style={[s.top, width < 790 && s.vertical]}>
        <View style={s.intro}>
          <Text accessibilityRole="header" style={[s.heading, ink, narrow && s.smallHeading]}>Resources</Text>
          <Text style={[s.subtitle, muted, narrow && s.description]}>Find a study guide, print a worksheet or explore a Bible study tool.</Text>
        </View>
        <View style={[s.search, surface, width >= 790 && s.searchWide]}>
          <Ionicons name="search-outline" size={20} color={palette.muted} />
          <TextInput accessibilityLabel="Search resources" value={query} onChangeText={setQuery} autoCapitalize="none"
            autoCorrect={false} returnKeyType="search" placeholder="Search resources" placeholderTextColor={palette.muted}
            style={[s.input, ink]} />
          {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery("")} style={s.clear}>
            <Ionicons name="close-circle" size={20} color={palette.muted} />
          </Pressable>}
        </View>
      </View>
      <View style={[s.filters, narrow && s.phoneFilters]}>
        {categories.map(name => {
          const active = name === category;
          return <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: active }}
            onPress={() => setCategory(name)} style={[s.chip, surface, narrow && s.phoneChip, active && s.selected]}>
            <Text style={[s.chipText, ink, active && s.white]}>{name}</Text>
          </Pressable>;
        })}
      </View>
      {featured && <FeaturedAtlas item={featured} narrow={narrow} />}
      <View style={[s.line, featured && s.afterHero]}>
        <Text accessibilityRole="header" style={[s.sectionTitle, ink]}>{heading}</Text>
        <Text accessibilityLiveRegion="polite" style={[s.description, muted]}>{results.length} {results.length === 1 ? "resource" : "resources"}</Text>
      </View>
      {!results.length && <Text style={[s.description, muted]}>No matching resources. Try another search or category.</Text>}
      {!!width && <View style={s.grid}>
        {results.filter(item => item !== featured).map(item => (
          <ResourceCard key={item.path} item={item} dark={dark} width={Math.floor((width - 18 * (columns - 1)) / columns)} />
        ))}
      </View>}
      <Pressable accessibilityRole="link" {...resourceLinkProps("/study-examples")} style={s.all}>
        <Text style={[s.allText, { color: accent }]}>Browse all study examples</Text>
        <Ionicons name="open-outline" size={16} color={accent} />
      </Pressable>
      <Text style={[s.description, muted, s.note]}>Links open in {target}. For links to your current passage, open Study helps in the Study tab.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: { width: "100%", maxWidth: 1110, alignSelf: "center" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14 },
  vertical: { flexDirection: "column", alignItems: "stretch" },
  intro: { flexShrink: 1, gap: 5 },
  heading: { fontSize: 34, fontWeight: "800", letterSpacing: -1.2 },
  smallHeading: { fontSize: 28 },
  subtitle: { fontSize: 16, lineHeight: 23 },
  search: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 13, gap: 9, paddingLeft: 14, paddingRight: 5 },
  searchWide: { width: 275 },
  input: { flex: 1, minWidth: 0, minHeight: 46, fontSize: 16 },
  clear: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 22 },
  phoneFilters: { marginVertical: 15 },
  chip: { borderWidth: 1, borderRadius: 24, paddingHorizontal: 17, paddingVertical: 10, minHeight: 44, justifyContent: "center" },
  phoneChip: { flexBasis: "47%", flexGrow: 1, paddingHorizontal: 6 },
  chipText: { fontWeight: "700", fontSize: 14, textAlign: "center" },
  selected: { backgroundColor: theme.brand.navy, borderColor: theme.brand.navy },
  white: { color: "white" },
  hero: { backgroundColor: "#183d60", flexDirection: "row", borderRadius: 20, overflow: "hidden" },
  stacked: { flexDirection: "column-reverse" },
  featureCopy: { width: "46%", padding: 30, gap: 10 },
  compactCopy: { width: "100%", padding: 20 },
  featureLabel: { color: "#ffdaa2" },
  featureTitle: { color: "white", fontSize: 30, fontWeight: "700", letterSpacing: -0.8 },
  smallTitle: { fontSize: 24 },
  featureDescription: { fontSize: 15, lineHeight: 22, color: "#e0eaf4" },
  cta: { alignSelf: "flex-start", paddingHorizontal: 19, minHeight: 44, borderRadius: 26, backgroundColor: "white", flexDirection: "row", alignItems: "center", gap: 9, marginTop: 8 },
  ctaText: { color: theme.brand.navy, fontSize: 14, fontWeight: "700" },
  map: { flex: 1 },
  phoneMap: { height: 155 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16, gap: 8 },
  afterHero: { marginTop: 26 },
  sectionTitle: { fontSize: 21, fontWeight: "700", letterSpacing: -0.6, flexShrink: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 18 },
  card: { borderWidth: 1, borderRadius: 17, padding: 12 },
  window: { borderWidth: 1, borderRadius: 10, overflow: "hidden" },
  bar: { height: 23, justifyContent: "center", alignItems: "center" },
  dots: { position: "absolute", left: 10, flexDirection: "row", gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#aabccc" },
  domain: { fontSize: 10 },
  preview: { width: "100%", aspectRatio: 2.04 },
  unavailable: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.light.soft, justifyContent: "center", alignItems: "center", gap: 6 },
  unavailableText: { color: theme.light.muted, fontSize: 14 },
  image: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  copy: { paddingHorizontal: 6, paddingTop: 17, paddingBottom: 9, gap: 6 },
  tag: { flexDirection: "row", gap: 6, alignItems: "center" },
  label: { flexShrink: 1, fontWeight: "700", fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 5 },
  title: { flex: 1, fontSize: 19, fontWeight: "700", letterSpacing: -0.45 },
  description: { fontSize: 14, lineHeight: 21 },
  all: { flexDirection: "row", alignItems: "center", alignSelf: "center", minHeight: 48, gap: 7, marginTop: 22 },
  allText: { fontSize: 15, fontWeight: "700" },
  note: { textAlign: "center" }
});
