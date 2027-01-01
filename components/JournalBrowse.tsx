import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  journalMonth,
  localJournalDay,
  findJournalBooks,
  type CalendarItem,
  type BookSection,
} from "@/data/journalBrowse";
import { JournalButton, journalPalette, j } from "./JournalLayout";

const numberOf = (count: number, one: string, many = one + "s") =>
  count + " " + (count === 1 ? one : many);
const entries = (n: number) => numberOf(n, "entry", "entries");
const monthName = (n: number) =>
  new Date(n).toLocaleDateString(undefined, { month: "long", year: "numeric" });
const yearOf = (n: number) => new Date(n).getFullYear();

export function JournalCalendar({
  monthStart,
  items,
  selectedDateKey,
  onSelectDate,
  onJumpMonth,
  darkMode,
}: {
  monthStart: number;
  items: CalendarItem[];
  selectedDateKey: string;
  onSelectDate: (key: string) => void;
  onJumpMonth: (month: number) => void;
  darkMode: boolean;
}) {
  const c = journalPalette(darkMode);
  const [choosing, choose] = useState(false);
  const [year, setYear] = useState(yearOf(monthStart));
  const { weeks, months, total, types } = journalMonth(monthStart, items);
  const years = [...new Set(months.map(yearOf))];
  const byYear = months.length > 12;
  const change = (month: number, key = "") => {
    choose(false);
    onJumpMonth(month);
    onSelectDate(key);
  };
  const step = (n: number) =>
    change(
      +new Date(yearOf(monthStart), new Date(monthStart).getMonth() + n, 1),
    );
  const marker = (kind: string) => {
    const colors: Record<string, string> = {
      Study: c.blue,
      "Community post": darkMode ? "#82d1da" : "#136970",
      Draft: c.gold,
      Personal: darkMode ? "#88dac4" : "#206859",
      Meditation: darkMode ? "#cdb7fa" : "#775195",
      Reflection: darkMode ? "#ffc2ae" : "#a34335",
      Encouragement: darkMode ? "#f3b5e4" : "#953769",
    };
    return (
      <View
        key={kind}
        style={{
          width: 5,
          height: 5,
          borderRadius: 3,
          backgroundColor: colors[kind] || c.gold,
        }}
      />
    );
  };
  return (
    <View
      style={[
        j.panel,
        { borderWidth: 1, borderColor: c.line, padding: 8, gap: 8 },
      ]}
    >
      <View style={j.row}>
        <JournalButton
          label="Previous month"
          icon="chevron-back-outline"
          color={c.blue}
          onPress={() => step(-1)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Choose month, " + monthName(monthStart)}
          accessibilityState={{ expanded: choosing }}
          onPress={() => {
            setYear(yearOf(monthStart));
            choose(!choosing);
          }}
          style={[
            j.grow,
            j.row,
            { gap: 4, minHeight: 44, justifyContent: "center" },
          ]}
        >
          <Text
            style={{
              color: c.ink,
              fontSize: 16,
              fontWeight: "700",
              flexShrink: 1,
              textAlign: "center",
            }}
          >
            {monthName(monthStart)}
          </Text>
          <Ionicons
            name={choosing ? "chevron-up-outline" : "chevron-down-outline"}
            color={c.blue}
            size={16}
          />
        </Pressable>
        <JournalButton
          label="Next month"
          icon="chevron-forward-outline"
          color={c.blue}
          onPress={() => step(1)}
        />
      </View>
      <View
        style={[
          j.row,
          { justifyContent: "space-between", paddingHorizontal: 4 },
        ]}
      >
        <Text style={[j.grow, { color: c.muted, fontSize: 14 }]}>
          {entries(total)} this month
        </Text>
        <JournalButton
          label="Today"
          text="Today"
          color={c.blue}
          icon="today-outline"
          onPress={() => {
            const now = new Date();
            change(
              +new Date(now.getFullYear(), now.getMonth(), 1),
              localJournalDay(+now),
            );
          }}
        />
      </View>
      {choosing ? (
        <View style={{ gap: 8 }}>
          {byYear && (
            <View style={j.wrap}>
              {years.map((y) => (
                <JournalButton
                  key={y}
                  label={String(y)}
                  text={String(y)}
                  selected={year === y}
                  color={year === y ? c.onButton : c.blue}
                  style={{
                    backgroundColor: year === y ? c.button : c.soft,
                    paddingHorizontal: 10,
                  }}
                  onPress={() => setYear(y)}
                />
              ))}
            </View>
          )}
          <View style={j.wrap}>
            {months
              .filter((m) => !byYear || yearOf(m) === year)
              .map((m) => (
                <JournalButton
                  key={m}
                  label={monthName(m)}
                  text={monthName(m)}
                  color={m === monthStart ? c.onButton : c.blue}
                  selected={m === monthStart}
                  style={{
                    backgroundColor: m === monthStart ? c.button : c.soft,
                    paddingHorizontal: 10,
                  }}
                  onPress={() => change(m)}
                />
              ))}
          </View>
        </View>
      ) : (
        <>
          <View style={[j.row, { gap: 3 }]}>
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <Text
                key={i}
                style={[
                  j.grow,
                  {
                    color: c.muted,
                    textAlign: "center",
                    fontWeight: "600",
                    fontSize: 13,
                  },
                ]}
              >
                {d}
              </Text>
            ))}
          </View>
          {weeks.map((week) => (
            <View
              key={week[0].dateKey}
              style={[j.row, { gap: 3, alignItems: "stretch" }]}
            >
              {week.map((cell) => {
                const active = selectedDateKey === cell.dateKey;
                const ink = active
                  ? c.onButton
                  : cell.inMonth
                    ? c.ink
                    : c.muted;
                return (
                  <Pressable
                    key={cell.dateKey}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={[
                      cell.dateKey,
                      entries(cell.count),
                      ...cell.kinds,
                      cell.today ? "Today" : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    onPress={() =>
                      cell.inMonth
                        ? onSelectDate(active ? "" : cell.dateKey)
                        : change(cell.monthStart, cell.dateKey)
                    }
                    style={[
                      j.grow,
                      {
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 9,
                        minHeight: 48,
                        paddingVertical: 4,
                        gap: 2,
                        backgroundColor: active
                          ? c.button
                          : cell.count
                            ? c.soft
                            : c.surface,
                        borderColor: cell.today
                          ? c.gold
                          : active
                            ? c.button
                            : c.line,
                        borderWidth: cell.today ? 2 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: ink,
                        fontWeight: cell.inMonth ? "700" : "400",
                        fontSize: 14,
                      }}
                    >
                      {cell.day}
                    </Text>
                    {!!cell.count && (
                      <>
                        <Text
                          style={{
                            color: active ? ink : c.blue,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {cell.count}
                        </Text>
                        <View
                          style={[
                            j.row,
                            {
                              gap: 2,
                              maxWidth: "100%",
                              flexWrap: "wrap",
                              justifyContent: "center",
                              padding: 2,
                              borderRadius: 6,
                              backgroundColor: active ? c.surface : undefined,
                            },
                          ]}
                        >
                          {cell.kinds.map((k) => marker(k))}
                        </View>
                      </>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
          {!!types.length && (
            <View style={[j.wrap, { padding: 4, gap: 10 }]}>
              {types.map((k) => (
                <View key={k} style={[j.row, { gap: 5 }]}>
                  {marker(k)}
                  <Text style={{ color: c.muted, fontSize: 13 }}>{k}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

export function JournalScriptureBrowser({
  sections,
  expandedBook,
  selectedBook,
  selectedChapter,
  onToggleBook,
  onSelectChapter,
  darkMode,
  preview,
}: {
  sections: BookSection[];
  expandedBook: string;
  selectedBook: string;
  selectedChapter: number;
  onToggleBook: (name: string) => void;
  onSelectChapter: (name: string, n: number) => void;
  darkMode: boolean;
  preview: (book: string, chapter: number) => void;
}) {
  const c = journalPalette(darkMode);
  const [query, search] = useState("");
  const [changing, change] = useState(false);
  const [allChapters, showAll] = useState("");
  const results = findJournalBooks(sections, query);
  const single =
    query.trim() && results.length === 1 && results[0].books.length === 1;
  const picked = !!selectedBook && selectedChapter > 0;
  const passage =
    (selectedBook === "Psalms" ? "Psalm" : selectedBook) +
    " " +
    selectedChapter;
  return (
    <View style={[j.panel, { borderWidth: 1, borderColor: c.line, gap: 12 }]}>
      {picked && (
        <View style={[j.wrap, { justifyContent: "space-between" }]}>
          <JournalButton
            label={"Preview " + passage}
            text={"Read " + passage}
            icon="book-outline"
            color={c.blue}
            onPress={() => preview(selectedBook, selectedChapter)}
          />
          <JournalButton
            label={changing ? "Hide books" : "Change passage"}
            text={changing ? "Hide books" : "Change passage"}
            expanded={changing}
            icon={changing ? "chevron-up-outline" : "chevron-down-outline"}
            color={c.blue}
            onPress={() => change(!changing)}
          />
        </View>
      )}
      {(!picked || changing) &&
        (!sections.length ? (
          <Text style={{ color: c.muted, lineHeight: 21 }}>
            No Scripture references found. Add a passage to an entry or clear
            the current filters.
          </Text>
        ) : (
          <>
            <View style={[j.row, j.outline, { borderColor: c.line, gap: 8 }]}>
              <Ionicons name="book-outline" size={18} color={c.gold} />
              <TextInput
                accessibilityLabel="Find a book or chapter"
                value={query}
                onChangeText={search}
                autoCorrect={false}
                placeholder="Book or chapter"
                placeholderTextColor={c.muted}
                style={[j.grow, { fontSize: 16, color: c.ink, minHeight: 44 }]}
              />
              {!!query && (
                <JournalButton
                  label="Clear book search"
                  color={c.blue}
                  icon="close-outline"
                  onPress={() => search("")}
                />
              )}
            </View>
            {!results.length && (
              <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>
                No matching chapters in these entries. Try a book name or clear
                the search.
              </Text>
            )}
            {results.map((section) => (
              <View key={section.title} style={{ gap: 8 }}>
                <Text
                  accessibilityRole="header"
                  style={[j.heading, { color: c.gold, fontSize: 15 }]}
                >
                  {section.title}
                </Text>
                <View style={j.wrap}>
                  {section.books.map(({ book, chapters }) => {
                    const open = single || book === expandedBook;
                    return (
                      <View
                        key={book}
                        style={{
                          maxWidth: "100%",
                          width: open ? "100%" : undefined,
                          gap: 6,
                        }}
                      >
                        <JournalButton
                          label={
                            book + ", " + numberOf(chapters.length, "chapter")
                          }
                          text={
                            book + " · " + numberOf(chapters.length, "chapter")
                          }
                          expanded={!!open}
                          icon={
                            open ? "chevron-up-outline" : "chevron-down-outline"
                          }
                          color={open ? c.onButton : c.blue}
                          style={{
                            backgroundColor: open ? c.button : c.soft,
                            paddingHorizontal: 10,
                          }}
                          onPress={() => {
                            showAll("");
                            if (single) search("");
                            if (!single || book === expandedBook)
                              onToggleBook(book);
                          }}
                        />
                        {open && (
                          <View style={j.wrap}>
                            {chapters
                              .slice(0, allChapters === book ? undefined : 12)
                              .map(({ chapter, entryCount, verseCount }) => {
                                const active =
                                  selectedBook === book &&
                                  selectedChapter === chapter;
                                const description =
                                  entries(entryCount) +
                                  (verseCount
                                    ? " · " + numberOf(verseCount, "verse")
                                    : "");
                                return (
                                  <Pressable
                                    key={chapter}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: active }}
                                    accessibilityLabel={
                                      book + " " + chapter + ", " + description
                                    }
                                    onPress={() => {
                                      onSelectChapter(book, chapter);
                                      change(false);
                                      search("");
                                    }}
                                    style={{
                                      borderColor: active ? c.blue : c.line,
                                      borderWidth: 1,
                                      borderRadius: 12,
                                      backgroundColor: active
                                        ? c.soft
                                        : c.surface,
                                      padding: 10,
                                      minWidth: 100,
                                      maxWidth: "100%",
                                      flexGrow: 1,
                                      gap: 3,
                                    }}
                                  >
                                    <Text
                                      style={{
                                        fontWeight: "700",
                                        fontSize: 15,
                                        color: c.blue,
                                      }}
                                    >
                                      {book === "Psalms" ? "Psalm" : "Chapter"}{" "}
                                      {chapter}
                                    </Text>
                                    <Text
                                      style={{ color: c.muted, fontSize: 13 }}
                                    >
                                      {description}
                                    </Text>
                                  </Pressable>
                                );
                              })}
                            {chapters.length > 12 && (
                              <JournalButton
                                color={c.blue}
                                label={
                                  allChapters === book
                                    ? "Show fewer chapters"
                                    : "Show all " +
                                      chapters.length +
                                      " chapters"
                                }
                                text={
                                  allChapters === book
                                    ? "Show fewer chapters"
                                    : "Show all " +
                                      chapters.length +
                                      " chapters"
                                }
                                expanded={allChapters === book}
                                onPress={() =>
                                  showAll(allChapters === book ? "" : book)
                                }
                              />
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        ))}
    </View>
  );
}
