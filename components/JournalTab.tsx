import { CommunityScripture, linkedScripture } from "./CommunityScripture";
import { JournalReferences, ConnectedJournal } from "./JournalReferences";
import type { CommunityReference } from "@/data/communityScripture";
import { PersonalJournalEditor, type PersonalOriginal } from "./PersonalJournalEditor";
import { useEffect, useState } from "react";
import { methods } from "@/data/methods";
import { communityReferences } from "@/data/communityScripture";
import { ContinueStudying, JournalButton, JournalScripture, JournalTitle, journalPalette, j } from "./JournalLayout";
import { EncryptionBadge } from "@/components/EncryptionBadge";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Modal, Platform, Pressable, Text, TextInput, View } from "react-native";

import {
  CustomStudyReviewControl,
  FormattedNoteText,
  HighlightReflectionSummary,
  JournalCalendar,
  JournalMeditationAnswer,
  JournalMeditationScripture,
  JournalScriptureBrowser,
  PassageMarkupSummary
} from "@/components/JournalDisplayHelpers";
import { AppButton, colors } from "@/components/ui";

export function JournalTab(props: any) {
  const {
    styles,
    savePersonal, personalAvailable, writingPromptVisible, highlightsComplete, changeArchive, journalLoading, loadMoreJournal, activePinCount,
    contextHelpControl, pickResumeStepIndex, translation, openBible, journalProfile, scriptureActions,
    journalDarkMode,
    phoneLayout,
    firstName,
    journalSearch,
    setJournalSearch,
    journalView,
    setJournalView,
    journalDateFilterKey,
    setJournalDateFilterKey,
    journalFiltersOpen,
    setJournalFiltersOpen,
    activeJournalFilterLabel,
    journalFilter,
    setJournalFilter,
    journalFilterOptions,
    totalSavedHighlightCount,
    buildJournalGuideText,
    journalCalendarMonth,
    journalCalendarItems,
    setJournalCalendarMonth,
    addMonths,
    journalScriptureBookSections,
    expandedJournalScriptureBook,
    setExpandedJournalScriptureBook,
    selectedJournalScriptureBook,
    selectedJournalScriptureChapter,
    setSelectedJournalScripture,
    formatJournalDateKey,
    selectedJournalDateEntryCount,
    selectedJournalScriptureEntryCount,
    dueStudyReviewCount,
    reflectionStatus,
    journalStatus,
    showDraftsSection,
    visibleDrafts,
    isJournalEntryExpanded,
    toggleJournalEntryExpanded,
    formatJournalCreatedDate,
    ResumeButtonComponent,
    resumeDraft,
    pendingArchiveDraftId,
    deleteDraft,
    setPendingArchiveDraftId,
    showHighlightsSection,
    highlightJournalEntries,
    activeReflectionEntryId,
    setActiveReflectionEntryId,
    reflectionInsight,
    setReflectionInsight,
    reflectionPrayer,
    setReflectionPrayer,
    reflectionNextStep,
    setReflectionNextStep,
    isSavingReflection,
    saveHighlightReflection,
    startHighlightReflection,
    resumeSession,
    journalEntries,
    groupedJournalEntries,
    pinnedEntryIds,
    isMemoryMeditationEntry,
    editingJournalEntryId,
    activeStudyReviewId,
    reviewScheduleStudyId,
    pendingRemoveStudyReviewId,
    isHighlightReflection,
    getJournalEntryIcon,
    togglePinnedJournalEntry,
    editReflectionPassage,
    setEditReflectionPassage,
    editReflectionHighlights,
    setEditReflectionHighlights,
    editReflectionInsight,
    setEditReflectionInsight,
    editReflectionPrayer,
    setEditReflectionPrayer,
    editReflectionNextStep,
    setEditReflectionNextStep,
    editJournalNote,
    setEditJournalNote,
    isStudyReviewDue,
    formatReviewDate,
    studyReviewNote,
    setStudyReviewNote,
    completeStudyReview,
    studyReviewStatus,
    setStudyReviewStatus,
    isSavingJournalEdit,
    saveJournalEntryEdit,
    cancelEditJournalEntry,
    setActiveStudyReviewId,
    setReviewScheduleStudyId,
    setPendingRemoveStudyReviewId,
    startEditJournalEntry,
    pendingDeleteJournalEntryId,
    setPendingDeleteJournalEntryId,
    journalDeleteStatus,
    setJournalDeleteStatus,
    isDeletingJournalEntry,
    deleteJournalEntry,
    STUDY_REVIEW_OPTIONS,
    scheduleStudyReview,
    removeStudyReview,
    customStudyReviewDays,
    setCustomStudyReviewDays,
    showJournalEmptyState,
    journalSearchTerm,
    friendlyName,
    setTab
  } = props;
  const ResumeButton = ResumeButtonComponent;
  const [preview, setPreview] = useState<CommunityReference | null>(null);
  const [related, showRelated] = useState(false);
  const closePreview = () => { setPreview(null); showRelated(false); };
  const [personalEditor, setPersonalEditor] = useState<PersonalOriginal | null>();
  const [savedPersonal, setSavedPersonal] = useState(false);
  useEffect(() => {
    if (!savedPersonal) return;
    const timer = setTimeout(() => setSavedPersonal(false), 8000);
    return () => clearTimeout(timer);
  }, [savedPersonal]);
  const [snapshot, setSnapshot] = useState<PersonalOriginal | null>(null);
  useEffect(() => { if (!pendingDeleteJournalEntryId) setSnapshot(null); }, [pendingDeleteJournalEntryId]);
  const editEntry = (entry: any) => {
    if (entry.itemType === "personal") setPersonalEditor(entry);
    else startEditJournalEntry(entry);
  };
  const deleteRow = journalEntries.find((entry: any) => String(entry._id) === pendingDeleteJournalEntryId);
  const pendingDeleteJournalEntry = deleteRow?.itemType === "personal" ? (snapshot?._id === deleteRow._id ? snapshot : undefined) : deleteRow;
  const pendingDeleteJournalEntryTitle = pendingDeleteJournalEntry?.title || pendingDeleteJournalEntry?.passage
    || (pendingDeleteJournalEntry?.itemType === "personal" && "Personal entry")
    || (pendingDeleteJournalEntry && isHighlightReflection(pendingDeleteJournalEntry) ? "Highlight reflection" : "Encouragement");
  const closeDeleteJournalDialog = () => {
    if (isDeletingJournalEntry) return;
    setPendingDeleteJournalEntryId("");
    setJournalDeleteStatus("");
  };
  const deleteDialogAccessibilityProps = {
    accessibilityLabel: "Delete journal entry confirmation",
    accessibilityViewIsModal: true,
    ...(Platform.OS === "web" ? { "aria-modal": true, role: "dialog", tabIndex: -1 } : {})
  } as any;

  const renderReviewScheduleOptions = (entry: any, rawEntryId: string) => (
    <>
      <Text style={[styles.muted, journalDarkMode && styles.accountDarkMutedText]}>
        {entry.reviewStatus === "scheduled"
          ? `Currently set for ${formatReviewDate(entry.reviewAt)}. Choosing a new period will replace this date.`
          : "Choose when you would like to review this study again."}
      </Text>
      <View style={styles.reviewPresetRow}>
        {STUDY_REVIEW_OPTIONS.map((option: any) => (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityLabel={`Review ${option.label.toLowerCase()}`}
            onPress={() => {
              scheduleStudyReview(entry._id, option.id);
              setReviewScheduleStudyId("");
              setPendingRemoveStudyReviewId("");
            }}
            style={[styles.filterChip, journalDarkMode && styles.printDarkOptionChip]}
          >
            <Text style={[styles.filterText, journalDarkMode && styles.accountDarkMutedText]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
      <CustomStudyReviewControl
        styles={styles}
        value={customStudyReviewDays}
        onChange={setCustomStudyReviewDays}
        onSchedule={() => {
          scheduleStudyReview(entry._id);
          setReviewScheduleStudyId("");
          setPendingRemoveStudyReviewId("");
        }}
      />
      {entry.reviewStatus === "scheduled" && (
        <View>
          <View style={[styles.journalActions, phoneLayout && styles.phoneJournalActions]}>
            <ResumeButton
              label={pendingRemoveStudyReviewId === rawEntryId ? "Confirm remove" : "Remove review"}
              icon="close-circle-outline"
              onPress={() => removeStudyReview(entry)}
              style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]}
              labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]}
              iconColor={journalDarkMode ? "#d4a768" : undefined}
            />
            {pendingRemoveStudyReviewId === rawEntryId && (
              <ResumeButton
                label="Keep review"
                icon="arrow-undo-outline"
                onPress={() => setPendingRemoveStudyReviewId("")}
                style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]}
                labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]}
                iconColor={journalDarkMode ? "#d4a768" : undefined}
              />
            )}
          </View>
          {pendingRemoveStudyReviewId === rawEntryId && (
            <Text style={[styles.muted, journalDarkMode && styles.accountDarkMutedText]}>This removes the reminder only. Your completed study will stay in Journal.</Text>
          )}
        </View>
      )}
    </>
  );

  const c = journalPalette(journalDarkMode);
  const [menu, setMenu] = useState("");
  const archiveOpen = journalFilter === "archive";
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [archiveError, setArchiveError] = useState(false);
  const move = async (row: any) => {
    if (archiveBusy) return;
    setArchiveBusy(true);
    setArchiveError(false);
    try {
      await changeArchive(row._id, !row.journalArchived);
      setMenu("");
    } catch {
      setArchiveError(true);
    } finally {
      setArchiveBusy(false);
    }
  };
  const archiveAction = (row: any, draft = false) => {
    const action = row.journalArchived ? "Restore" : "Archive";
    return <JournalButton label={action + (draft ? " draft" : " entry")} text={archiveBusy ? "Saving…" : action}
      color={c.blue} icon={row.journalArchived ? "arrow-undo-outline" : "archive-outline"} onPress={() => move(row)}/>;
  };
  const toggleMenu = (key: string) => setMenu(current => current === key ? "" : key);
  const choose = (key: string) => {
    setMenu("");
    setJournalFilter(key);
    if (phoneLayout && journalFiltersOpen) setJournalFiltersOpen(false);
  };
  const filtered = !!(journalSearchTerm || journalFilter !== "all" || journalDateFilterKey || selectedJournalScriptureBook);
  const overview = journalView === "list" && !filtered;
  const latest = overview && showDraftsSection && methods.some(m => m.id === visibleDrafts[0]?.methodId) ? visibleDrafts[0] : null;
  const draftsToShow = latest ? visibleDrafts.slice(1) : visibleDrafts;
  // Keep long histories out of the mobile view tree until requested.
  const [draftLimit, setDraftLimit] = useState(12);
  const [resultLimit, setResultLimit] = useState(24);
  useEffect(() => {
    setDraftLimit(12);
    setResultLimit(24);
  }, [journalFilter, journalSearchTerm, journalDateFilterKey, selectedJournalScriptureBook, selectedJournalScriptureChapter]);
  const resultCount = journalFilter === "highlights" ? highlightJournalEntries.length : journalEntries.length;
  const found = resultCount + (showDraftsSection ? visibleDrafts.length : 0);
  let remaining = resultLimit;
  const visibleGroups = groupedJournalEntries.flatMap((group: any) => {
    const entries = group.entries.slice(0, remaining);
    remaining -= entries.length;
    return entries.length ? [{ ...group, entries }] : [];
  });
  const entryStyle = [j.entry, {borderColor:c.line}, phoneLayout && {padding:10,paddingRight:6}];
  const groupTitle = [j.heading, {color:c.ink,fontSize:phoneLayout ? 17 : 19}];
  const shortcut = (key: string, text: string, count: number | string | undefined, icon: keyof typeof Ionicons.glyphMap) =>
    <JournalButton label={count === undefined ? text : text + " (" + count + ")"} text={text} count={count} color={c.blue} icon={icon} onPress={() => choose(key)} />;
  const shortcuts = <>
    {shortcut("pinned","Pinned",activePinCount,"star-outline")}
    {shortcut("reviews","Reviews due",dueStudyReviewCount,"time-outline")}
    {shortcut("highlights","Highlights",archiveOpen || highlightsComplete === false ? undefined : totalSavedHighlightCount,"color-wand-outline")}
  </>;
  return (
    <View style={[j.shell, {backgroundColor:c.surface,borderColor:c.line}, phoneLayout && {padding:12,gap:15}]}>
      <View style={j.row}>
        <Text accessibilityRole="header" style={[j.grow,{fontSize:phoneLayout ? 24 : 27,fontWeight:"800",letterSpacing:-0.8,color:c.ink}]}>Journal</Text>
        {contextHelpControl}
        <JournalButton label="New entry" icon="add-circle-outline" text={phoneLayout ? undefined : "New entry"}
          color={c.gold} expanded={menu === "new"} onPress={() => toggleMenu("new")}
          style={!phoneLayout && {borderRadius:24,borderWidth:1,borderColor:c.line,paddingHorizontal:14,marginHorizontal:8}}/>
        <JournalButton label="Journal actions" icon="ellipsis-horizontal" color={c.blue} expanded={menu === "tools"} onPress={() => toggleMenu("tools")}/>
      </View>
      {preview && journalProfile && (related
        ? <ConnectedJournal profileId={journalProfile} archived={archiveOpen} passage={preview} dark={journalDarkMode}
            back={() => showRelated(false)} close={closePreview}/>
        : <CommunityScripture key={preview.reference + translation} passage={preview} translation={translation}
            dark={journalDarkMode} close={closePreview} openBible={openBible} related={() => showRelated(true)} {...scriptureActions}/>)}
      {personalAvailable && personalEditor !== undefined && <PersonalJournalEditor
        original={personalEditor} dark={journalDarkMode} suspended={!!writingPromptVisible} save={savePersonal}
        close={saved => { setPersonalEditor(undefined); setSavedPersonal(!!saved); }}/>}
      {savedPersonal && <View style={j.row}>
        <Text accessibilityLiveRegion="polite" style={[j.grow,{color:c.muted}]}>Personal entry saved.</Text>
        {filtered && !archiveOpen && <JournalButton label="View personal entries" text="View personal entries" color={c.blue} onPress={() => {
          setJournalSearch(""); choose("personal"); setJournalDateFilterKey(""); setSelectedJournalScripture("",0); setSavedPersonal(false);
        }}/>}
        <JournalButton label="Dismiss saved message" icon="close-outline" color={c.blue} onPress={() => setSavedPersonal(false)}/>
      </View>}
      {menu === "new" && <View style={[j.panel,{backgroundColor:c.soft}]}>
        <Text style={groupTitle}>New entry</Text>
        <Text style={{color:c.muted}}>Write a private entry or start with Study, a highlight or Memory.</Text>
        <View style={j.wrap}>
          {personalAvailable ? <JournalButton label="Personal entry" text="Personal entry" icon="journal-outline" color={c.blue}
            onPress={() => { setMenu(""); setSavedPersonal(false); setPersonalEditor(null); }}/>
            : <Text style={{color:c.muted}}>Connect your profile and unlock Journal to write a personal entry.</Text>}
          <JournalButton label="Open Study" text="Open Study" icon="book-outline" color={c.blue} onPress={() => setTab("study")}/>
          <JournalButton label="Reflect on a highlight" text="Reflect on a highlight" icon="color-wand-outline" color={c.blue} onPress={() => choose("highlights")}/>
          <JournalButton label="Open Memory" text="Open Memory" icon="sparkles-outline" color={c.blue} onPress={() => setTab("memory")}/>
        </View>
      </View>}
      {menu === "tools" && <View style={[j.panel,{backgroundColor:c.soft}]}>
        <View style={j.wrap}>
          {shortcuts}
          {!!loadMoreJournal && <JournalButton label="Browse complete journal history" text="Load complete history" icon="time-outline" color={c.blue}
            onPress={() => { setMenu(""); loadMoreJournal(); }}/> }
          <JournalButton label="Open Journal archive" text="Archive" icon="archive-outline" color={c.blue} onPress={() => choose("archive")}/>
          <JournalButton label="Show drafts" text="Drafts" icon="create-outline" color={c.blue} onPress={() => choose("drafts")}/>
          <EncryptionBadge mode="journal" dark={journalDarkMode}/>
        </View>
        <Text style={{color:c.muted}}>{buildJournalGuideText(journalFilter,totalSavedHighlightCount)}</Text>
      </View>}
      <View style={[j.row,{backgroundColor:c.soft,padding:4,borderRadius:30}]}>
        {([["list","Entries","list-outline"],["calendar","Calendar","calendar-outline"],["scripture","Scripture","book-outline"]] as const).map(([key,label,icon]) => {
          const active = journalView === key;
          return <Pressable key={key} accessibilityRole="button" accessibilityState={{selected:active}}
            style={[j.button,j.grow,{backgroundColor:active ? c.button : undefined,borderRadius:24}]}
            onPress={() => { setMenu(""); setJournalView(key); }}>
            {!phoneLayout && <Ionicons name={icon} size={18} color={active ? c.onButton : c.blue}/>}
            <Text style={[j.buttonText,{fontSize:phoneLayout ? 13 : 14,color:active ? c.onButton : c.blue}]}>{label}</Text>
          </Pressable>;
        })}
      </View>
      <View style={[j.row,{gap:10}]}>
        <View style={[j.row,j.grow,j.outline,{borderColor:c.line,gap:8,paddingRight:4}]}>
          <Ionicons name="search-outline" size={19} color={c.gold}/>
          <TextInput value={journalSearch} onChangeText={setJournalSearch} accessibilityLabel="Search your journal" placeholder="Search your journal"
            placeholderTextColor={c.muted} style={[j.grow,{color:c.ink,fontSize:16,minHeight:44}]} />
          {!!journalSearch && <JournalButton label="Clear search" color={c.blue} icon="close-outline" onPress={() => setJournalSearch("")}/>}
        </View>
        <JournalButton label={journalFiltersOpen ? "Hide journal filters" : "Show journal filters"} icon="options-outline" expanded={journalFiltersOpen}
          style={[j.outline,{borderColor:c.line,backgroundColor:journalFiltersOpen || journalFilter !== "all" ? c.soft : undefined}]}
          color={c.blue} text={phoneLayout ? undefined : "Filters"} onPress={() => { setMenu(""); setJournalFiltersOpen((current: boolean) => !current); }}/>
      </View>
      {journalFiltersOpen && <View style={j.wrap}>
        {journalFilterOptions.map(({key,label,icon}:any) => <JournalButton key={key} label={label} icon={icon} text={label} selected={journalFilter === key}
          style={{paddingHorizontal:12,borderRadius:22,backgroundColor:journalFilter === key ? c.button : c.soft}}
          color={journalFilter === key ? c.onButton : c.blue} onPress={() => choose(key)}/>)}
      </View>}
      {filtered && <View style={[j.wrap,{justifyContent:"space-between"}]}>
        <Text style={{color:c.muted}}>{activeJournalFilterLabel} · {found} found</Text>
        <JournalButton label="Clear all filters and search" text="Clear all" color={c.blue} onPress={() => {
          setJournalSearch(""); choose("all"); setJournalDateFilterKey(""); setSelectedJournalScripture("",0);
        }}/>
      </View>}
      {journalLoading && <Text accessibilityLiveRegion="polite" style={{color:c.muted}}>
        {journalSearchTerm ? "Searching journal history…" : "Loading journal history…"}
      </Text>}
      {journalView === "calendar" && (
        <JournalCalendar
          styles={styles}
          monthStart={journalCalendarMonth}
          onJumpMonth={(month: number) => { setJournalDateFilterKey(""); setJournalCalendarMonth(month); }}
          items={journalCalendarItems}
          selectedDateKey={journalDateFilterKey}
          onSelectDate={setJournalDateFilterKey}
          onPreviousMonth={() => setJournalCalendarMonth(addMonths(journalCalendarMonth, -1))}
          onNextMonth={() => setJournalCalendarMonth(addMonths(journalCalendarMonth, 1))}
          darkMode={journalDarkMode}
        />
      )}
      {journalView === "scripture" && (!journalLoading || journalScriptureBookSections.length > 0) && (
        <JournalScriptureBrowser
          styles={styles}
          sections={journalScriptureBookSections}
          expandedBook={expandedJournalScriptureBook}
          selectedBook={selectedJournalScriptureBook}
          selectedChapter={selectedJournalScriptureChapter}
                onToggleBook={(book: string) => {
                  setExpandedJournalScriptureBook((current: string) => (current === book ? "" : book));
                }}
                onSelectChapter={(book: string, chapter: number) => {
            const selected = selectedJournalScriptureBook === book && selectedJournalScriptureChapter === chapter;
            setSelectedJournalScripture(selected ? "" : book, selected ? 0 : chapter);
          }}
          darkMode={journalDarkMode}
        />
      )}
      {!!journalDateFilterKey && (
        <View style={[styles.dateFilterNotice, journalDarkMode && styles.accountDarkInsetBox]}>
          <Ionicons name="calendar-outline" size={16} color={journalDarkMode ? "#d4a768" : colors.coral} />
          <Text style={[styles.dateFilterText, journalDarkMode && styles.accountDarkText]}>
            {`${formatJournalDateKey(journalDateFilterKey)} · ${selectedJournalDateEntryCount} entr${selectedJournalDateEntryCount === 1 ? "y" : "ies"}`}
          </Text>
          <JournalButton color={c.blue} label="Clear date" text="Clear date" onPress={() => setJournalDateFilterKey("")}/>
        </View>
      )}
      {!!selectedJournalScriptureBook && selectedJournalScriptureChapter > 0 && (
        <View style={[styles.dateFilterNotice, styles.passageFilterNotice, journalDarkMode && styles.accountDarkInsetBox]}>
          <Ionicons name="book-outline" size={16} color={journalDarkMode ? "#d4a768" : colors.coral} />
          <Text numberOfLines={1} style={[styles.dateFilterText, styles.passageFilterText, journalDarkMode && styles.accountDarkText]}>
            {`${selectedJournalScriptureBook} ${selectedJournalScriptureChapter} · ${selectedJournalScriptureEntryCount} entr${selectedJournalScriptureEntryCount === 1 ? "y" : "ies"}`}
          </Text>
          <Pressable
            onPress={() => setSelectedJournalScripture("", 0)}
            style={[styles.clearPassageFilterInlineButton, journalDarkMode && styles.homeDarkResumeButton]}
          >
            <Ionicons name="close-outline" size={14} color={journalDarkMode ? "#d4a768" : colors.coral} />
            <Text style={[styles.clearPassageFilterInlineText, journalDarkMode && styles.homeDarkResumeButtonText]}>Clear</Text>
          </Pressable>
        </View>
      )}
      {archiveOpen && <View style={[j.panel,{backgroundColor:c.soft}]}>
        <Text style={{color:c.ink,fontWeight:"700"}}>Journal archive</Text>
        <Text style={{color:c.muted,lineHeight:21}}>Restore entries to return them to your Journal. Scheduled reviews and shared posts stay active.</Text>
      </View>}
      {archiveError && <Text accessibilityRole="alert" style={{color:c.muted}}>Couldn’t update the archive. Check your connection and try again.</Text>}
      {latest && <ContinueStudying draft={latest} phone={phoneLayout} palette={c}
        index={pickResumeStepIndex(latest.answers, latest.stepIndex, latest.methodId)}
        actionsOpen={menu === "featured"} toggleActions={() => toggleMenu("featured")}
        resume={() => resumeDraft(latest)} showDrafts={() => choose("drafts")}/>}
      {!!reflectionStatus && <Text style={styles.saveStatus}>{reflectionStatus}</Text>}
      {latest && menu === "featured" && <View style={[j.wrap,j.panel,{backgroundColor:c.soft}]}>
        {archiveAction(latest,true)}
        <JournalButton label="View all drafts" text="View all drafts" icon="create-outline" color={c.blue} onPress={() => choose("drafts")}/>
      </View>}
      {overview && !phoneLayout && <View style={[j.shortcuts,{borderColor:c.line}]}>{shortcuts}</View>}
      {!!journalDeleteStatus && !pendingDeleteJournalEntryId && <Text accessibilityRole="alert" style={{color:c.muted}}>{journalDeleteStatus}</Text>}
      {!!journalStatus && <Text style={styles.saveStatus}>{journalStatus}</Text>}
      {showDraftsSection && draftsToShow.length > 0 && (
        <View style={{gap:10}}>
          <Text style={groupTitle}>{archiveOpen ? "Archived drafts" : latest ? "Other drafts" : "In progress"}</Text>
          {draftsToShow.slice(0,draftLimit).map((draft: any) => {
            const draftEntryId = `draft:${draft._id}`;
            const expanded = isJournalEntryExpanded(draftEntryId);
            const step = pickResumeStepIndex(draft.answers, draft.stepIndex, draft.methodId);
            return (
              <View key={draft._id} style={entryStyle}>
                <View style={j.row}>
                  <JournalTitle title={draft.passageReference || draft.passage} description={`Draft · ${methods.find(m => m.id === draft.methodId)?.short || draft.methodName} · Step ${step + 1}`}
                    icon="create-outline" phone={phoneLayout} palette={c} expanded={expanded} toggle={() => toggleJournalEntryExpanded(draftEntryId)}/>
                  {archiveOpen ? archiveAction(draft,true) : <JournalButton label={`Resume ${draft.passage}`} text="Resume" color={c.blue} onPress={() => resumeDraft(draft)}/> }
                </View>
                {expanded && (
                  <>
                    <View style={j.row}>
                      <Text style={[j.grow,{color:c.muted}]}>Created {formatJournalCreatedDate(draft)}</Text>
                      <EncryptionBadge mode="saved" record={draft} dark={journalDarkMode}/>
                    </View>
                    <JournalReferences row={draft} dark={journalDarkMode} open={setPreview}/>
                    {!!draft.passageText && <Text selectable style={[j.verse,{color:c.ink}]} numberOfLines={5}>{draft.passageText}</Text>}
                    {draft.answers
                      .filter((item: any) => item.answer.trim())
                      .slice(0, 2)
                      .map((item: any) => (
                        <View key={item.stepTitle}>
                          <Text style={[styles.body, journalDarkMode && styles.accountDarkText]}>
                            <Text style={styles.bold}>{item.stepTitle}: </Text>
                          </Text>
                          <FormattedNoteText styles={styles} text={item.answer} darkMode={journalDarkMode} />
                        </View>
                      ))}
                    <PassageMarkupSummary styles={styles} markups={draft.passageMarkups || []} darkMode={journalDarkMode} />
                    <View style={[styles.journalActions, phoneLayout && styles.phoneJournalActions]}>
                      {!archiveOpen && pendingArchiveDraftId !== draft._id && archiveAction(draft,true)}
                      {pendingArchiveDraftId === draft._id && <>
                        <Text style={{color:c.muted}}>Delete this draft permanently? This cannot be undone.</Text>
                        <JournalButton label="Keep draft" text="Keep draft" color={c.blue} onPress={() => setPendingArchiveDraftId("")}/>
                      </>}
                      <ResumeButton
                        label={pendingArchiveDraftId === draft._id ? "Confirm delete" : "Delete draft"}
                        icon="trash-outline"
                        onPress={() =>
                          pendingArchiveDraftId === draft._id ? deleteDraft(draft._id) : setPendingArchiveDraftId(draft._id)
                        }
                        style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]}
                        labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]}
                        iconColor={journalDarkMode ? "#d4a768" : undefined}
                      />
                    </View>
                  </>
                )}
              </View>
            );
          })}
          {draftsToShow.length > draftLimit && <JournalButton label="Show more drafts" text="Show more drafts"
            color={c.blue} icon="chevron-down-outline" onPress={() => setDraftLimit(n => n + 12)}/>}
        </View>
      )}
      {showHighlightsSection && (
        <View style={{gap:10}}>
          <Text style={[styles.sectionTitle, journalDarkMode && styles.accountDarkTitle]}>Highlights</Text>
          <Text style={[styles.sectionHelp, journalDarkMode && styles.accountDarkMutedText]}>Use Create reflection to turn marked verses into a key insight, prayer, and next step.</Text>
                {highlightJournalEntries.slice(0,resultLimit).map((item: any) => {
            const expanded = isJournalEntryExpanded(item.id) || activeReflectionEntryId === item.id;
            return (
              <View key={item.id} style={entryStyle}>
                <View style={j.row}>
                  <JournalTitle title={item.passage} description={`${item.source === "draft" ? "Draft · " : ""}${item.markups.length} highlight${item.markups.length === 1 ? "" : "s"}`}
                    icon="color-wand-outline" warm phone={phoneLayout} palette={c} expanded={expanded} toggle={() => toggleJournalEntryExpanded(item.id)}/>
                  <JournalButton label={expanded ? "Close highlights" : "Show highlights"} icon={expanded ? "chevron-up-outline" : "chevron-down-outline"} color={c.blue}
                    expanded={expanded} onPress={() => toggleJournalEntryExpanded(item.id)}/>
                </View>
                {expanded && (
                  <>
                    <View style={j.row}>
                      <Text style={[j.grow,{color:c.muted}]}>{item.methodName} · Created {formatJournalCreatedDate(item)}</Text>
                      <EncryptionBadge mode="saved" record={item.entry} dark={journalDarkMode}/>
                    </View>
                    <JournalReferences row={item.entry} dark={journalDarkMode} open={setPreview}/>
                    <PassageMarkupSummary styles={styles} markups={item.markups} darkMode={journalDarkMode} />
                    {activeReflectionEntryId === item.id && (
                      <View style={[styles.reflectionBox, journalDarkMode && styles.accountDarkInsetBox]}>
                        <Text style={[styles.lastCheckinLabel, journalDarkMode && styles.studyDarkAccentText]}>Create reflection</Text>
                        <TextInput
                          multiline
                          value={reflectionInsight}
                          onChangeText={setReflectionInsight}
                          placeholder="Key insight"
                          placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                          style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                        />
                        <TextInput
                          multiline
                          value={reflectionPrayer}
                          onChangeText={setReflectionPrayer}
                          placeholder="Prayer"
                          placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                          style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                        />
                        <TextInput
                          multiline
                          value={reflectionNextStep}
                          onChangeText={setReflectionNextStep}
                          placeholder="Next step"
                          placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                          style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                        />
                        <View style={[styles.journalActions, phoneLayout && styles.phoneJournalActions]}>
                          <AppButton label={isSavingReflection ? "Saving..." : "Save reflection"} onPress={() => saveHighlightReflection(item)} />
                          <AppButton label="Cancel" variant="secondary" onPress={() => setActiveReflectionEntryId("")} style={journalDarkMode && styles.homeDarkResumeButton} labelStyle={journalDarkMode && styles.homeDarkResumeButtonText} />
                        </View>
                      </View>
                    )}
                    <View style={[styles.journalActions, phoneLayout && styles.phoneJournalActions]}>
                      <ResumeButton label="Create reflection" icon="create-outline" onPress={() => startHighlightReflection(item)} style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]} iconColor={journalDarkMode ? "#d4a768" : undefined} />
                      <ResumeButton
                        label="Revisit passage"
                        onPress={() => (item.source === "draft" ? resumeDraft(item.entry) : resumeSession(item.entry))}
                        style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]}
                        labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]}
                        iconColor={journalDarkMode ? "#d4a768" : undefined}
                      />
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </View>
      )}
      {journalEntries.length > 0 && (
        <View style={{gap:20}}>
          {visibleGroups.map((group: any) => (
            <View key={group.title} style={{gap:10}}>
              <Text accessibilityRole="header" style={groupTitle}>{group.title}</Text>
              {group.entries.map((entry: any) => {
        const rawEntryId = String(entry._id);
        const entryId = `entry:${rawEntryId}`;
        const pinned = pinnedEntryIds.has(rawEntryId);
        const memoryMeditation = isMemoryMeditationEntry(entry);
        const editing = editingJournalEntryId === rawEntryId;
        const expanded = isJournalEntryExpanded(entryId) || editing || activeStudyReviewId === rawEntryId || reviewScheduleStudyId === rawEntryId;
        const personal = entry.itemType === "personal";
        const entryTitle = personal ? entry.title || entry.passage || "Personal entry" : entry.passage || (isHighlightReflection(entry) ? "Highlight reflection" : "Encouragement");
        const entryStatus = personal ? "Personal entry" : entry.answers
          ? memoryMeditation
            ? "Meditation"
            : entry.reviewStatus === "scheduled"
              ? isStudyReviewDue(entry)
                ? "Review due"
                : "Review set"
              : entry.reviewStatus === "reviewed"
                ? "Study review"
                : "Study"
          : isHighlightReflection(entry)
            ? "Reflection"
            : "Encouragement";
        const journalHeaderStatus = entry.answers && !memoryMeditation && entry.reviewStatus === "scheduled" ? "Study" : entryStatus;

        const ref = communityReferences(entry.passage || "").find(match => match.label === entry.passage?.trim())?.passage;
        const due = entry.answers && !memoryMeditation && entry.reviewStatus === "scheduled" && isStudyReviewDue(entry);
        const method = methods.find(m => m.id === entry.methodId);
        const entryType = personal ? (entry.title && entry.passage ? "Personal · " + entry.passage : "Personal") : memoryMeditation ? "Memory meditation" : entry.answers
          ? "Guided study · " + (method?.short || entry.methodName) : journalHeaderStatus;
        const description = ["Today","Yesterday"].includes(group.title) ? entryType : entryType + " · " + formatJournalCreatedDate(entry);
        const openPassage = () => ref && openBible(ref, []);
        const reviewNow = () => {
          setMenu("");
          setActiveStudyReviewId(activeStudyReviewId === rawEntryId ? "" : rawEntryId);
          setStudyReviewNote("");
        };
        return (
          <View key={entry._id} style={entryStyle}>
            <View style={j.row}>
              <JournalTitle title={entryTitle} description={description} icon={personal ? "journal-outline" : method ? "book-outline" : getJournalEntryIcon(journalHeaderStatus)}
                warm={memoryMeditation || !entry.answers} phone={phoneLayout} palette={c} expanded={expanded}
                toggle={() => { setMenu(""); toggleJournalEntryExpanded(entryId); }}/>
              <View style={[styles.journalHeaderIconStack, phoneLayout && styles.phoneJournalHeaderIconStack]}>
                {entry.reviewStatus === "scheduled" && (
                  <View accessible={!due || phoneLayout} accessibilityLabel={isStudyReviewDue(entry) ? "Study review due" : `Review scheduled for ${formatReviewDate(entry.reviewAt)}`}
                    style={due && !phoneLayout ? undefined : [styles.reviewScheduledIndicator,{backgroundColor:c.soft,borderColor:c.line}]}>
                    {due && !phoneLayout
                      ? <JournalButton label={activeStudyReviewId === rawEntryId ? "Hide review" : "Review now"} text={activeStudyReviewId === rawEntryId ? "Hide review" : "Review now"} onPress={reviewNow} color={c.blue}/>
                      : <Ionicons name="refresh-circle-outline" size={17} color={c.gold}/>}
                  </View>
                )}
                <JournalButton label={pinned ? "Unpin journal entry" : "Pin journal entry"} icon={pinned ? "star" : "star-outline"} color={pinned ? c.gold : c.muted} selected={pinned}
                  onPress={() => togglePinnedJournalEntry(rawEntryId)}/>
              </View>
              <JournalButton label={`Actions for ${entryTitle}`} icon="ellipsis-horizontal" color={c.blue} expanded={menu === entryId}
                onPress={() => toggleMenu(entryId)}/>
            </View>
            {menu === entryId && <View style={[j.wrap,j.panel,{backgroundColor:c.soft}]}>
              {!editing && activeStudyReviewId !== rawEntryId && reviewScheduleStudyId !== rawEntryId && archiveAction(entry)}
              {entry.answers ? <JournalButton label={memoryMeditation ? "Meditate again" : "Revisit notes"} text={memoryMeditation ? "Meditate again" : "Revisit notes"} color={c.blue}
                onPress={() => { setMenu(""); resumeSession(entry); }}/>
                : !editing && entry.itemType !== "communityPost" && <JournalButton label="Edit entry" text="Edit entry" color={c.blue} onPress={() => {setMenu("");editEntry(entry);}}/>}
              {due && phoneLayout && <JournalButton label="Review now" text={activeStudyReviewId === rawEntryId ? "Hide review" : "Review now"} color={c.blue} onPress={reviewNow}/>}
              {!!ref && <JournalButton label="Open in Bible" text="Open in Bible" color={c.blue} icon="book-outline" onPress={openPassage}/>}
              {entry.itemType === "communityPost" ? <Text style={{color:c.muted}}>Manage this shared post in Community. Archiving only changes your Journal.</Text> : <JournalButton label="Delete entry" text="Delete entry" icon="trash-outline" color={journalDarkMode ? "#ffb9af" : "#98362c"}
                onPress={() => { setMenu(""); setSnapshot(personal ? entry : null); setPendingDeleteJournalEntryId(rawEntryId); setJournalDeleteStatus(""); }}/> }
            </View>}
            {expanded && (
              <>
                <View style={[j.row,{borderTopWidth:1,borderColor:c.line,paddingTop:10,gap:8}]}>
                  <Text style={[j.grow,{color:c.muted,fontSize:14}]}>{entryStatus} · Created {formatJournalCreatedDate(entry)}</Text>
                  <EncryptionBadge mode="saved" record={entry} dark={journalDarkMode}/>
                </View>
                {!editing && <View style={j.wrap}>
                  <JournalReferences row={entry} dark={journalDarkMode} open={setPreview}/>
                  {ref && !memoryMeditation && <JournalScripture key={ref.reference + translation} reference={ref} translation={translation} palette={c}/>}
                </View>}
                {editing ? (
                  isHighlightReflection(entry) ? (
                    <View style={[styles.reflectionBox, journalDarkMode && styles.accountDarkInsetBox]}>
                      <Text style={[styles.lastCheckinLabel, journalDarkMode && styles.studyDarkAccentText]}>Edit reflection</Text>
                      <TextInput
                        multiline
                        value={editReflectionPassage}
                        onChangeText={setEditReflectionPassage}
                        placeholder="Passage"
                        placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                        style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                      />
                      <TextInput
                        multiline
                        value={editReflectionHighlights}
                        onChangeText={setEditReflectionHighlights}
                        placeholder="Highlights"
                        placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                        style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                      />
                      <TextInput
                        multiline
                        value={editReflectionInsight}
                        onChangeText={setEditReflectionInsight}
                        placeholder="Key insight"
                        placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                        style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                      />
                      <TextInput
                        multiline
                        value={editReflectionPrayer}
                        onChangeText={setEditReflectionPrayer}
                        placeholder="Prayer"
                        placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                        style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                      />
                      <TextInput
                        multiline
                        value={editReflectionNextStep}
                        onChangeText={setEditReflectionNextStep}
                        placeholder="Next step"
                        placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                        style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                      />
                    </View>
                  ) : (
                    <TextInput
                      multiline
                      value={editJournalNote}
                      onChangeText={setEditJournalNote}
                      placeholder="Edit journal note"
                      placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                      style={[styles.input, styles.textarea, journalDarkMode && styles.accountDarkInput]}
                    />
                  )
                ) : entry.answers ? (
                  <>
                    {entry.reviewStatus === "scheduled" && (
                      <View style={[styles.studyReviewBox, journalDarkMode && styles.accountDarkInsetBox, styles.openSection, styles.sectionDivider, journalDarkMode && styles.darkSectionDivider]}>
                        <View style={styles.feedbackHeader}>
                          <Ionicons name="refresh-circle-outline" size={18} color={journalDarkMode ? "#d4a768" : colors.coral} />
                          <Text style={[styles.feedbackTitle, journalDarkMode && styles.accountDarkTitle]}>{isStudyReviewDue(entry) ? "Ready to review" : "Review scheduled"}</Text>
                        </View>
                        <Text style={[styles.body, journalDarkMode && styles.accountDarkText]}>
                          {isStudyReviewDue(entry)
                            ? "Revisit your notes, then add one fresh reflection."
                            : `This study is scheduled for review on ${formatReviewDate(entry.reviewAt)}.`}
                        </Text>
                        <ResumeButton
                          label={reviewScheduleStudyId === rawEntryId ? "Hide review options" : "Change review"}
                          icon={reviewScheduleStudyId === rawEntryId ? "chevron-up-outline" : "calendar-outline"}
                          onPress={() => {
                            setReviewScheduleStudyId(reviewScheduleStudyId === rawEntryId ? "" : rawEntryId);
                            setPendingRemoveStudyReviewId("");
                            setStudyReviewStatus("");
                          }}
                          style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]}
                          labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]}
                          iconColor={journalDarkMode ? "#d4a768" : undefined}
                        />
                        {reviewScheduleStudyId === rawEntryId && (
                          <View style={[styles.reviewScheduleInline, { borderTopColor: journalDarkMode ? "#393027" : colors.line }]}>
                            {renderReviewScheduleOptions(entry, rawEntryId)}
                          </View>
                        )}
                        {activeStudyReviewId === rawEntryId && (
                          <View style={[styles.reflectionBox, journalDarkMode && styles.accountDarkSection]}>
                            <Text style={[styles.lastCheckinLabel, journalDarkMode && styles.studyDarkAccentText]}>What do you notice now?</Text>
                            <EncryptionBadge mode="editor" dark={journalDarkMode} />
                            <TextInput
                              multiline
                              value={studyReviewNote}
                              onChangeText={setStudyReviewNote}
                              placeholder="A fresh insight, next step, or prayer after revisiting this study"
                              placeholderTextColor={journalDarkMode ? "#8f8678" : undefined}
                              style={[styles.input, styles.reflectionInput, journalDarkMode && styles.accountDarkInput]}
                            />
                            <View style={styles.journalActions}>
                              <AppButton label="Save review" onPress={() => completeStudyReview(entry)} />
                              <AppButton label="Cancel" variant="secondary" onPress={() => setActiveStudyReviewId("")} style={journalDarkMode && styles.homeDarkResumeButton} labelStyle={journalDarkMode && styles.homeDarkResumeButtonText} />
                            </View>
                          </View>
                        )}
                        {!!studyReviewStatus && <Text style={styles.saveStatus}>{studyReviewStatus}</Text>}
                      </View>
                    )}
                    {entry.reviewStatus === "reviewed" && entry.reviewNote && (
                      <View style={[styles.studyReviewBox, journalDarkMode && styles.accountDarkInsetBox, styles.openSection, styles.sectionDivider, journalDarkMode && styles.darkSectionDivider]}>
                        <Text style={[styles.lastCheckinLabel, journalDarkMode && styles.studyDarkAccentText]}>Review reflection</Text>
                        <Text style={[styles.body, journalDarkMode && styles.accountDarkText]}>{linkedScripture(entry.reviewNote, c.blue, setPreview)}</Text>
                      </View>
                    )}
                    {entry.shareNote && !memoryMeditation && (
                      <View style={[styles.journalShareBox, journalDarkMode && styles.accountDarkInsetBox]}>
                        <Text style={[styles.lastCheckinLabel, journalDarkMode && styles.studyDarkAccentText]}>Share note</Text>
                        <Text style={[styles.body, journalDarkMode && styles.accountDarkText]}>{linkedScripture(entry.shareNote, c.blue, setPreview)}</Text>
                      </View>
                    )}
                    <PassageMarkupSummary styles={styles} markups={entry.passageMarkups || []} darkMode={journalDarkMode} />
                    {entry.answers
                      .filter((item: any) => item.answer.trim())
                      .map((item: any) => (
                        <View key={item.stepTitle}>
                          {memoryMeditation && item.stepTitle === "Scripture" ? (
                            <JournalMeditationScripture styles={styles} text={item.answer} darkMode={journalDarkMode} />
                          ) : memoryMeditation ? (
                            <JournalMeditationAnswer styles={styles} title={item.stepTitle} text={item.answer} darkMode={journalDarkMode} />
                          ) : (
                            <>
                              <Text style={[styles.body, journalDarkMode && styles.accountDarkText]}>
                                <Text style={styles.bold}>{item.stepTitle}: </Text>
                              </Text>
                              <FormattedNoteText styles={styles} text={item.answer} darkMode={journalDarkMode} />
                            </>
                          )}
                        </View>
                      ))}
                    {(entry.coachingMoments || []).length > 0 && (
                      <View style={[styles.journalShareBox, journalDarkMode && styles.accountDarkInsetBox]}>
                        <Text style={[styles.lastCheckinLabel, journalDarkMode && styles.studyDarkAccentText]}>Accepted coaching</Text>
                        {(entry.coachingMoments || []).map((item: any) => (
                          <Text key={item.stepTitle + item.nextRevision} style={[styles.body, journalDarkMode && styles.accountDarkText]}>
                            <Text style={styles.bold}>{item.stepTitle}: </Text>
                            {item.nextRevision}
                          </Text>
                        ))}
                      </View>
                    )}
                  </>
                ) : isHighlightReflection(entry) ? (
                  <HighlightReflectionSummary styles={styles} note={entry.note || ""} darkMode={journalDarkMode} />
                ) : (
                  <Text style={[styles.body, journalDarkMode && styles.accountDarkText]}>{linkedScripture(entry.note || "No note added.", c.blue, setPreview)}</Text>
                )}
                <View style={[styles.journalActions, phoneLayout && styles.phoneJournalActions]}>
                  {editing ? (
                    <>
                      <ResumeButton label={isSavingJournalEdit ? "Saving..." : "Save changes"} icon="checkmark-circle-outline" onPress={() => saveJournalEntryEdit(entry)} style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]} iconColor={journalDarkMode ? "#d4a768" : undefined} />
                      <ResumeButton label="Cancel" icon="close-outline" onPress={cancelEditJournalEntry} style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]} iconColor={journalDarkMode ? "#d4a768" : undefined} />
                    </>
                  ) : (
                    <>
                      {entry.answers && <ResumeButton label={memoryMeditation ? "Meditate again" : "Revisit notes"} icon={memoryMeditation ? "sparkles-outline" : "book-outline"} onPress={() => resumeSession(entry)} style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]} iconColor={journalDarkMode ? "#d4a768" : undefined} />}
                      {entry.answers && !memoryMeditation && entry.reviewStatus === "scheduled" && isStudyReviewDue(entry) && (
                        <ResumeButton
                          label={activeStudyReviewId === rawEntryId ? "Hide review" : "Review now"}
                          icon="refresh-circle-outline"
                          onPress={() => {
                            setActiveStudyReviewId(activeStudyReviewId === rawEntryId ? "" : rawEntryId);
                            setStudyReviewNote("");
                          }}
                          style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]}
                          labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]}
                          iconColor={journalDarkMode ? "#d4a768" : undefined}
                        />
                      )}
                      {entry.answers && !memoryMeditation && entry.reviewStatus !== "scheduled" && (
                        <ResumeButton
                          label={reviewScheduleStudyId === rawEntryId ? "Hide review options" : entry.reviewStatus === "reviewed" ? "Review again later" : "Review later"}
                          icon="calendar-outline"
                          onPress={() => {
                            setReviewScheduleStudyId(reviewScheduleStudyId === rawEntryId ? "" : rawEntryId);
                            setPendingRemoveStudyReviewId("");
                            setStudyReviewStatus("");
                          }}
                          style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]}
                          labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]}
                          iconColor={journalDarkMode ? "#d4a768" : undefined}
                        />
                      )}
                      {!entry.answers && entry.itemType !== "communityPost" && <ResumeButton label="Edit entry" icon="create-outline" onPress={() => editEntry(entry)} style={[phoneLayout && styles.phoneJournalActionButton, journalDarkMode && styles.homeDarkResumeButton]} labelStyle={[phoneLayout && styles.phoneJournalActionText, journalDarkMode && styles.homeDarkResumeButtonText]} iconColor={journalDarkMode ? "#d4a768" : undefined} />}
                    </>
                  )}
                  {!editing && archiveOpen && activeStudyReviewId !== rawEntryId && reviewScheduleStudyId !== rawEntryId && archiveAction(entry)}
                  {!editing && !!ref && <JournalButton label="Open in Bible" text="Open in Bible" color={c.blue} icon="book-outline"
                    style={[j.outline,{borderColor:c.line}]} onPress={openPassage}/>}
                </View>
                {entry.answers && !memoryMeditation && entry.reviewStatus !== "scheduled" && reviewScheduleStudyId === rawEntryId && (
                  <View style={[styles.reviewScheduleBox, journalDarkMode && styles.accountDarkInsetBox]}>
                    <Text style={[styles.lastCheckinLabel, journalDarkMode && styles.studyDarkAccentText]}>Schedule a review</Text>
                    {renderReviewScheduleOptions(entry, rawEntryId)}
                  </View>
                )}
              </>
            )}
          </View>
        );
              })}
            </View>
          ))}
        </View>
      )}
      {showJournalEmptyState && !journalLoading && (
        <View style={[styles.emptyJournalBox, journalDarkMode && styles.accountDarkSection]}>
          <Ionicons name={journalSearchTerm ? "search-outline" : "reader-outline"} size={24} color={journalDarkMode ? "#d4a768" : colors.coral} />
          <Text style={[styles.emptyJournalTitle, journalDarkMode && styles.accountDarkTitle]}>{archiveOpen && !journalSearchTerm && !journalDateFilterKey && !selectedJournalScriptureBook ? "Nothing archived yet" : filtered ? "No matching entries" : "No journal entries yet"}</Text>
          <Text style={[styles.emptyJournalText, journalDarkMode && styles.accountDarkMutedText]}>
            {journalSearchTerm
              ? "Try a title, Scripture reference or phrase you wrote."
              : journalDateFilterKey || selectedJournalScriptureBook ? "Clear the date or passage to see more entries."
              : archiveOpen ? "Choose Archive from an entry’s three-dot menu or expand a draft to archive it."
              : journalFilter === "personal" ? "Choose New entry (+) → Personal entry to write without starting a study."
              : journalFilter === "pinned" ? "Tap the star beside an entry to pin it here."
              : journalFilter === "reviews" ? "You have no study reviews due."
              : journalFilter === "drafts"
                ? "Drafts appear here once you begin writing a study response."
                : journalFilter === "highlights"
                  ? "Highlighted verses appear here after you mark up a passage and save your study."
                  : journalFilter === "meditations"
                    ? "Memory meditations appear here after you save one from the Memory tab."
                  : journalFilter === "checkins"
                    ? "Encouragements appear here after you save one from Community."
                    : firstName
                      ? `${firstName}, choose New entry (+) to write a personal entry or begin a study.`
                      : "Choose New entry (+) to write a personal entry or begin a study."}
          </Text>
          {!filtered && (
            <AppButton
              label={journalFilter === "meditations" ? "Open Memory" : "Start a study"}
              variant="secondary"
              onPress={() => setTab(journalFilter === "meditations" ? "memory" : "study")}
              style={journalDarkMode && styles.homeDarkResumeButton}
              labelStyle={journalDarkMode && styles.homeDarkResumeButtonText}
            />
          )}
        </View>
      )}
      {resultCount > resultLimit ? <JournalButton label="Show more results" text={`Show more (${resultCount - resultLimit} remaining)`}
          icon="chevron-down-outline" color={c.blue} style={[j.outline,{borderColor:c.line}]} onPress={() => setResultLimit(n => n + 24)}/>
        : !journalLoading && !!loadMoreJournal && <JournalButton label="Load complete history" text="Load complete history" icon="chevron-down-outline" color={c.blue}
          style={[j.outline,{borderColor:c.line}]} onPress={loadMoreJournal}/>}
      <Modal transparent visible={!!pendingDeleteJournalEntry} animationType="fade" onRequestClose={closeDeleteJournalDialog}>
        <View {...deleteDialogAccessibilityProps} style={[styles.printOptionsOverlay, styles.editorDialogOverlay]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel deleting journal entry"
            style={[styles.printOptionsScrim, journalDarkMode && styles.printDarkOptionsScrim]}
            onPress={closeDeleteJournalDialog}
          />
          <View style={[styles.printOptionsCard, styles.journalDeleteDialogCard, phoneLayout && styles.phoneEditorSettingsCard, journalDarkMode && styles.accountDarkMainCard]}>
            <View style={styles.printOptionsHeader}>
              <View style={styles.printOptionsTitleBlock}>
                <Text style={[styles.printOptionsTitle, journalDarkMode && styles.accountDarkTitle]}>Delete journal entry?</Text>
                <Text style={[styles.printOptionsSubtitle, journalDarkMode && styles.accountDarkMutedText]}>
                  {pendingDeleteJournalEntryTitle ? `“${pendingDeleteJournalEntryTitle}” will be permanently removed.` : "This journal entry will be permanently removed."} This cannot be undone.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel deleting journal entry"
                onPress={closeDeleteJournalDialog}
                style={[styles.readerBookmarkIconButton, journalDarkMode && styles.homeDarkIconBubble]}
              >
                <Ionicons name="close-outline" size={18} color={journalDarkMode ? "#bbb8b4" : colors.muted} />
              </Pressable>
            </View>
            {!!journalDeleteStatus && <Text style={styles.saveStatus}>{journalDeleteStatus}</Text>}
            <View style={[styles.printOptionsActions, phoneLayout && styles.phoneRhythmGraceActions]}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={closeDeleteJournalDialog}
                style={journalDarkMode && styles.homeDarkResumeButton}
                labelStyle={journalDarkMode && styles.homeDarkResumeButtonText}
              />
              <AppButton
                label={isDeletingJournalEntry ? "Deleting..." : "Delete entry"}
                onPress={() => pendingDeleteJournalEntry && deleteJournalEntry(pendingDeleteJournalEntry)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>

  );
}
