import { editorScrollDelta } from "@/data/studyEditorLayout";
import { ContextTip } from "./ContextTip";
import { Node as TiptapNode, Mark, mergeAttributes, Highlight, EditorContent, useEditor, type Editor, studyNoteExtensions } from "@/data/studyEditor";
import type { StudyInsert } from "@/data/studyVerseActions";
import { WritingContext } from "./StudyWriting";
import { writingLeading } from "@/data/studyWriting";
import { useContext, useImperativeHandle, createElement, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { View } from "react-native";

import { colors } from "@/components/ui";
import { theme } from "@/components/theme";
import { NotebookCitation } from "./NotebookCitation";
import { NotebookToolbar } from "./NotebookToolbar";
import EditorTipsDialog from "./EditorTipsDialog";
import { noteThemeCss, quotationCss, notebookColourCss } from "@/data/noteTheme";

type NoteFormatKind = "undo" | "redo" | "bold" | "italic" | "underline" | "highlight" | "bullet" | "number" | "clear";

type ScriptureInsertSettings = {
  disabled: boolean;
  bold: boolean;
  italic: boolean;
  color: string;
  highlightColor: string;
  referencePosition: "front" | "end";
};

type ScriptureInsertRequest = {
  reference?: string;
  typedReference?: string;
};

type ScriptureInsertResult = {
  reference: string;
  text: string;
  typedReference?: string;
};

type ScriptureMatch = {
  reference: string;
  typed: string;
  start: number;
  end: number;
};

type ScriptureEditorMatch = ScriptureMatch & {
  from: number;
  to: number;
};

const Quotation = TiptapNode.create({
  name:"blockquote", group:"block", content:"paragraph+", defining:true,
  parseHTML:()=>[{tag:"blockquote"}],
  renderHTML:()=>["blockquote",0]
});
const Citation = Mark.create({
  name:"citation", inclusive:false,
  parseHTML:()=>[{tag:"cite"}],
  renderHTML:()=>["cite",{role:"button",tabindex:"0"},0]
});

const ScriptureTextColor = Mark.create({
  name: "scriptureTextColor",
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-scripture-color") || element.style.color || null,
        renderHTML: (attributes) =>
          attributes.color ? { "data-scripture-color": attributes.color, style: `color: ${attributes.color}` } : {}
      }
    };
  },
  parseHTML() {
    return [
      { tag: "span[data-scripture-color]" },
      {
        tag: "span",
        getAttrs: (element) => {
          const color = (element as HTMLElement).style.color;
          return color ? { color } : false;
        }
      }
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  }
});

export function StudyNoteTiptapEditor({
  starterRef, translation, verseInsertRef,
  value,
  onChange,
  scriptureButton,
  placeholder,
  studyFocusMode,
  writingPrompts = [],
  customWritingPrompts = [],
  writingPromptStatus,
  onAddCustomWritingPrompt,
  onRemoveCustomWritingPrompt,
  scriptureInsertStatus,
  onInsertScripture,
  scriptureInsertSettings,
  onSaveScriptureInsertSettings,
  highlightPickerOpen,
  onOpenHighlightPicker,
  onCloseHighlightPicker,
  onSaveHighlightColor,
  scriptureSettingsOpen,
  onOpenScriptureSettings,
  onCloseScriptureSettings,
  phoneLayout = false,
  darkMode = false,
  appStyles,
  components,
  helpers
}: {
  starterRef: React.RefObject<((text:string)=>void) | null>;
  translation:string;
  verseInsertRef: React.RefObject<StudyInsert | null>;
  value: string;
  onChange: (value: string, plainText?: string) => void;
  scriptureButton: React.ReactNode;
  placeholder: string;
  studyFocusMode: boolean;
  writingPrompts?: string[];
  customWritingPrompts?: string[];
  writingPromptStatus?: string;
  onAddCustomWritingPrompt?: (prompt: string) => boolean;
  onRemoveCustomWritingPrompt?: (prompt: string) => void;
  scriptureInsertStatus?: string;
  onInsertScripture?: (request?: ScriptureInsertRequest) => Promise<ScriptureInsertResult | null | undefined>;
  scriptureInsertSettings: ScriptureInsertSettings;
  onSaveScriptureInsertSettings: (settings: ScriptureInsertSettings) => Promise<void>;
  highlightPickerOpen: boolean;
  onOpenHighlightPicker: () => void;
  onCloseHighlightPicker: () => void;
  onSaveHighlightColor: (color: string) => Promise<void>;
  scriptureSettingsOpen: boolean;
  onOpenScriptureSettings: (event?: any) => void;
  onCloseScriptureSettings: () => void;
  phoneLayout?: boolean;
  darkMode?: boolean;
  appStyles: any;
  components: {
    WritingPromptChips: any;
    MobileNoteFormatBar: any;
    ScriptureInsertPrompt: any;
    NoteHighlightColorPicker: any;
    ScriptureInsertSettingsDialog: any;
  };
  helpers: {
    findTypedScriptureReferenceMatches: (text: string) => ScriptureMatch[];
    getScriptureMatchKey: (match: { reference: string; from: number; to: number }) => string;
    richScriptureExpansion: (reference: string, verseText: string, settings: ScriptureInsertSettings) => string;
    sanitizeEditorHtml: (html: string) => string;
  };
}) {
  const {
    WritingPromptChips,
    MobileNoteFormatBar,
    ScriptureInsertPrompt,
    NoteHighlightColorPicker,
    ScriptureInsertSettingsDialog
  } = components;
  const wrapRef = useRef<any>(null);
  const lastHtmlRef = useRef(value || "");
  const [scripturePopoverPosition, setScripturePopoverPosition] = useState({ left: 14, top: 70 });
  const [editorTip, setEditorTip] = useState<"insert" | "highlight">();
  const [activeNoteFormats, setActiveNoteFormats] = useState<NoteFormatKind[]>([]);
  const [localScriptureMatch, setLocalScriptureMatch] = useState<ScriptureEditorMatch | null>(null);
  const [toolbarVisible,setToolbarVisible] = useState(true);
  const [selectedTextActive, setSelectedTextActive] = useState(false);
  const [selectedTextRangeKey, setSelectedTextRangeKey] = useState("");
  const [mobileMiniBarPosition, setMobileMiniBarPosition] = useState({ left: 8, top: 0 });
  const [dismissedMobileMiniBarKey, setDismissedMobileMiniBarKey] = useState("");
  const [dismissedScriptureKey, setDismissedScriptureKey] = useState("");
  const [citation,setCitation]=useState("");
  const [wordCount,setWordCount]=useState(0);
  const [tips,setTips] = useState(false);
  const [ink,setInk] = useState<string>();
  const [marker,setMarker] = useState<string>();
  const [noteAreaExpanded, setNoteAreaExpanded] = useState(false);
  const scriptureInsertSettingsRef = useRef(scriptureInsertSettings);
  const dismissedScriptureKeyRef = useRef(dismissedScriptureKey);
  const savedEditorHighlightSelectionRef = useRef<{ from: number; to: number } | null>(null);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    scriptureInsertSettingsRef.current = scriptureInsertSettings;
  }, [scriptureInsertSettings]);

  useEffect(() => {
    dismissedScriptureKeyRef.current = dismissedScriptureKey;
  }, [dismissedScriptureKey]);

  const syncTiptapState = (editor: Editor) => {
    const cursorMatch = findTiptapScriptureReferenceBeforeCursor(editor, helpers.findTypedScriptureReferenceMatches);
    const textBeforeCursor = cursorMatch.textBeforeCursor;
    const matchKey = cursorMatch.match ? helpers.getScriptureMatchKey(cursorMatch.match) : "";
    const nextMatch = !scriptureInsertSettingsRef.current.disabled && matchKey !== dismissedScriptureKeyRef.current ? cursorMatch.match : null;
    setInk(editor.getAttributes("scriptureTextColor").color);
    setMarker(editor.getAttributes("highlight").color);
    const nextFormats = getTiptapActiveFormats(editor);
    const nextSelectedTextActive = !editor.state.selection.empty;
    const nextSelectedTextRangeKey = nextSelectedTextActive ? `${editor.state.selection.from}:${editor.state.selection.to}` : "";

    setLocalScriptureMatch((current) => scriptureEditorMatchesEqual(current, nextMatch) ? current : nextMatch);
    setActiveNoteFormats((current) => noteFormatArraysEqual(current, nextFormats) ? current : nextFormats);
    setSelectedTextRangeKey((current) => {
      if (current !== nextSelectedTextRangeKey) setDismissedMobileMiniBarKey("");
      return current === nextSelectedTextRangeKey ? current : nextSelectedTextRangeKey;
    });
    setSelectedTextActive((current) => current === nextSelectedTextActive ? current : nextSelectedTextActive);
    if (nextSelectedTextActive) updateTiptapMobileMiniBarPosition(editor, wrapRef.current, setMobileMiniBarPosition);
    updateTiptapScripturePopoverPosition(editor, wrapRef.current, setScripturePopoverPosition, phoneLayout);
    return textBeforeCursor;
  };

  const syncTiptapStateSoon = (editor: Editor) => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      syncTimeoutRef.current = null;
      if (!editor.isDestroyed) syncTiptapState(editor);
    }, 16);
  };

  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, []);

  const editor = useEditor({
    extensions: [
      ...studyNoteExtensions(), Quotation, Citation,
      Highlight.configure({ multicolor: true }),
      ScriptureTextColor
    ],
    content: value || "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": placeholder,
        "data-placeholder": placeholder,
        class: "bst-note-editor"
      },
      handleDOMEvents: {
        keydown: (_,event) => {
          if ((event.key==="Enter"||event.key===" ") && event.target instanceof HTMLElement && event.target.matches("cite")) {
            event.preventDefault();
            setCitation(event.target.innerText);return true;
          }
          return false;
        },
        keyup: () => {
          if (editor) syncTiptapStateSoon(editor);
          return false;
        },
        input: () => {
          if (editor) syncTiptapStateSoon(editor);
          return false;
        },
        paste: () => {
          if (editor) syncTiptapStateSoon(editor);
          return false;
        },
        click: (_,event) => {
          const ref=event.target instanceof HTMLElement && event.target.closest("cite");
          if(ref && window.getSelection()?.isCollapsed){setCitation(ref.innerText);return true}
          if (editor) syncTiptapStateSoon(editor);
          return false;
        },
        focus: () => {
          if (editor) syncTiptapStateSoon(editor);
          return false;
        },
        touchend: () => {
          if (editor) syncTiptapStateSoon(editor);
          return false;
        }
      }
    },
    onCreate: ({ editor }) => {
      setWordCount(editor.getText().match(/\S+/g)?.length || 0);
      syncTiptapStateSoon(editor);
    },
    onFocus: ({ editor }) => {
      if (editor.isEmpty && !scriptureInsertSettingsRef.current.disabled) setEditorTip("insert");
    },
    onUpdate: ({ editor }) => {
      setWordCount(editor.getText().match(/\S+/g)?.length || 0);
      const nextHtml = helpers.sanitizeEditorHtml(editor.getHTML());
      lastHtmlRef.current = nextHtml;
      onChange(nextHtml, syncTiptapState(editor));
    },
    onSelectionUpdate: ({ editor }) => {
      syncTiptapState(editor);
    }
  });

  // Insert after a selection so a highlighted answer is never replaced. Keep one undo transaction.
  useImperativeHandle(verseInsertRef, (): StudyInsert => excerpts => {
    if (!editor || editor.isDestroyed || !editor.isEditable) return false;
    const quote = excerpts.map(e => helpers.richScriptureExpansion(e.reference+" · "+translation, e.text, scriptureInsertSettings)).join("");
    return !!quote && editor.chain().insertContentAt(editor.state.selection.to,quote+"<p></p>").unsetAllMarks().run();
  }, [editor, helpers, scriptureInsertSettings, translation]);

  useEffect(() => {
    if (!editor || lastHtmlRef.current === value) return;
    const currentHtml = helpers.sanitizeEditorHtml(editor.getHTML());
    if (currentHtml === value) return;
    editor.commands.setContent(value || "", { emitUpdate: false });
    setWordCount(editor.getText().match(/\S+/g)?.length || 0);
    lastHtmlRef.current = value || "";
    syncTiptapStateSoon(editor);
  }, [editor, value]);

  // Keep selection shortcuts as a fallback when the sticky toolbar is clipped.
  useEffect(() => {
    const toolbar = wrapRef.current?.querySelector(".bst-tools");
    if (!phoneLayout || !toolbar || typeof IntersectionObserver === "undefined") return;
    const visibility = new IntersectionObserver(([entry]) => {
      setToolbarVisible(entry.intersectionRatio >= 0.9);
    }, {threshold: [0, 0.9]});
    visibility.observe(toolbar);
    return () => visibility.disconnect();
  }, [phoneLayout]);

  // The app scrolls inside its own ScrollView. The keyboard can resize only
  // the visual viewport, leaving the layout viewport and that ScrollView intact.
  useEffect(() => {
    if (!editor || !phoneLayout) return;
    const root = document.getElementById("study-scroll");
    const wrapper = wrapRef.current as HTMLElement | null;
    if (!root || !wrapper) return;
    const content = root.firstElementChild as HTMLElement;
    const viewport = window.visualViewport;
    let settle: ReturnType<typeof setTimeout>;
    let frame = 0;
    function measure() {
      if (!editor || editor.isDestroyed || !root || !wrapper) return;
      const bounds = root.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const covered = Math.max(0, bounds.bottom - bottom);
      wrapper.style.setProperty("--editor-top", Math.max(0, top - bounds.top) + "px");
      content.style.marginBottom = editor.isFocused && covered > 80 ? covered + "px" : "";
      if (!editor.isFocused || editor.view.composing || !editor.view.dom.getClientRects().length) return;
      const {from, to, head} = editor.state.selection;
      const selection = window.getSelection();
      const caret = from === to && selection?.isCollapsed && selection.rangeCount &&
        editor.view.dom.contains(selection.anchorNode) ? selection.getRangeAt(0).getBoundingClientRect() : null;
      const first = caret?.height ? caret : editor.view.coordsAtPos(from);
      const last = from === to ? first : editor.view.coordsAtPos(to);
      const visibleTop = Math.max(top, bounds.top) + 76;
      const visibleBottom = Math.min(bottom, bounds.bottom) - (covered > 80 ? 18 : 78);
      const extra = !toolbarVisible && to !== from ? 66 : localScriptureMatch ? 76 : 0;
      const delta = editorScrollDelta(first.top, last.bottom, head === from ? first.top : last.bottom,
        visibleTop, visibleBottom - (visibleBottom - visibleTop > extra + 48 ? extra : 0));
      if (Math.abs(delta) > 1) root.scrollTop += delta;
      if (from !== to) updateTiptapMobileMiniBarPosition(editor, wrapper, setMobileMiniBarPosition);
      if (localScriptureMatch) updateTiptapScripturePopoverPosition(editor,wrapper,setScripturePopoverPosition,true);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
      // WebKit can pan the page again after the initial keyboard resize.
      clearTimeout(settle);
      settle = setTimeout(measure, 120);
    }
    const events = ["focus", "blur", "selectionUpdate", "update"] as const;
    for (const name of events) editor.on(name, schedule);
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      for (const name of events) editor.off(name, schedule);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      clearTimeout(settle);
      content.style.marginBottom = "";
      wrapper.style.removeProperty("--editor-top");
    };
  }, [editor, phoneLayout, localScriptureMatch, toolbarVisible]);

  useEffect(() => {
    if (scriptureInsertSettings.disabled) setLocalScriptureMatch(null);
  }, [scriptureInsertSettings.disabled]);

  const insertWritingPromptWeb = (prompt: string) => {
    if (!editor) return;
    const {to, $to} = editor.state.selection;
    const chain = editor.chain().focus().setTextSelection(to);
    if ($to.parentOffset) chain.setHardBreak();
    chain.insertContent({type: "text", text: prompt + " "}).run();
  };

  useImperativeHandle(starterRef,()=>insertWritingPromptWeb);

  const insertScriptureWeb = async (chosenMatch?: ScriptureEditorMatch) => {
    if (!editor) return;
    const liveMatch =
      chosenMatch ||
      findTiptapScriptureReferenceBeforeCursor(editor, helpers.findTypedScriptureReferenceMatches).match ||
      localScriptureMatch;
    const reference = liveMatch?.reference || "";
    const typedReference = liveMatch?.typed || "";
    const before = editor.state.doc;
    const result = await onInsertScripture?.({ reference, typedReference });
    if (!result || editor.isDestroyed || editor.state.doc !== before) return;

    const { from } = editor.state.selection;
    const deleteFrom = liveMatch?.from || from;
    const deleteTo = liveMatch?.to || from;
    const html = helpers.richScriptureExpansion(result.reference+" · "+translation, result.text, scriptureInsertSettingsRef.current);

    editor
      .chain()
      .focus()
      .deleteRange({ from: deleteFrom, to: deleteTo })
      .insertContent(html+"<p></p>")
      .unsetAllMarks()
      .run();

    setLocalScriptureMatch(null);
  };

  const restoreEditorSelectionAfterDialog = () => {
    if (!editor) return;
    const savedSelection = savedEditorHighlightSelectionRef.current;
    if (!savedSelection) return;
    const windowRef = (globalThis as any).window;
    const scrollX = windowRef?.scrollX || 0;
    const scrollY = windowRef?.scrollY || 0;
    const restoreScroll = () => windowRef?.scrollTo?.(scrollX, scrollY);
    requestAnimationFrame(() => {
      if (editor.isDestroyed) return;
      editor.view.dom.focus?.({ preventScroll: true });
      editor.commands.setTextSelection(savedSelection);
      syncTiptapState(editor);
      updateTiptapMobileMiniBarPosition(editor, wrapRef.current, setMobileMiniBarPosition);
      restoreScroll();
      requestAnimationFrame(() => {
        if (editor.isDestroyed) return;
        editor.commands.setTextSelection(savedSelection);
        syncTiptapState(editor);
        updateTiptapMobileMiniBarPosition(editor, wrapRef.current, setMobileMiniBarPosition);
        restoreScroll();
      });
    });
  };

  const openEditorHighlightPicker = () => {
    savedEditorHighlightSelectionRef.current = null;
    if (editor && !editor.state.selection.empty) {
      const { from, to } = editor.state.selection;
      savedEditorHighlightSelectionRef.current = { from, to };
    }
    onOpenHighlightPicker();
  };

  const saveEditorHighlightColor = async (color: string) => {
    await onSaveHighlightColor(color);
    restoreEditorSelectionAfterDialog();
  };

  const applyTiptapFormat = (kind: NoteFormatKind) => {
    if (!editor) return;
    const selectedRange = !editor.state.selection.empty;
    const chain = editor.chain().focus(undefined,{scrollIntoView:false});
    if (kind === "undo") chain.undo().run();
    if (kind === "redo") chain.redo().run();
    if (kind === "bold") chain.toggleBold().run();
    if (kind === "italic") chain.toggleItalic().run();
    if (kind === "underline") chain.toggleUnderline().run();
    if (kind === "highlight") {
      chain.toggleHighlight({ color: scriptureInsertSettingsRef.current.highlightColor }).run();
      if (selectedRange && editor.isActive("highlight")) setEditorTip("highlight");
    }
    if (kind === "bullet") chain.toggleBulletList().run();
    if (kind === "number") chain.toggleOrderedList().run();
    if (kind === "clear") chain.unsetAllMarks().run();
    setActiveNoteFormats(getTiptapActiveFormats(editor));
    syncTiptapState(editor);
  };

  const writing = useContext(WritingContext);
  const editorStyle = {
    fontSize: writing.size,
    fontFamily: writing.serif ? "Georgia,serif" : "-apple-system,BlinkMacSystemFont,sans-serif",
    lineHeight: writingLeading[writing.spacing],
    backgroundColor: darkMode ? theme.dark.surface : theme.light.surface,
    border: `1px solid ${darkMode ? theme.dark.line : theme.light.line}`,
    borderRadius: "0 0 12px 12px",
    borderTop: "none",
    color: darkMode ? "#f6f2ed" : colors.ink,
    marginBottom: 4,
    minHeight: noteAreaExpanded ? (phoneLayout ? 360 : 520) : studyFocusMode ? (phoneLayout ? 220 : 260) : phoneLayout ? 190 : 260,
    outline: "none",
    overflow: "hidden"
  };
  const visibleScriptureReference = localScriptureMatch?.reference || "";
  const dismissScripturePrompt = () => {
    if (localScriptureMatch) {
      const nextKey = helpers.getScriptureMatchKey(localScriptureMatch);
      dismissedScriptureKeyRef.current = nextKey;
      setDismissedScriptureKey(nextKey);
    }
    setLocalScriptureMatch(null);
  };

  return (
    <View ref={wrapRef} style={appStyles.studyNoteEditorWrap}>
      {createElement("style", {
        children: `${noteThemeCss}${quotationCss}${notebookColourCss(value,darkMode)}.bst-note-editor cite{box-sizing:border-box;max-width:100%;min-height:32px;padding:6px 0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}.bst-note-editor{box-sizing:border-box;min-height:${editorStyle.minHeight}px;padding:${phoneLayout ? "15px" : "14px"};outline:none;font:inherit;overflow-wrap:anywhere;white-space:pre-wrap;color:inherit}.bst-note-editor p{margin:0 0 10px}.bst-note-editor p:last-child{margin-bottom:0}.bst-note-editor ul,.bst-note-editor ol{margin:0 0 10px 26px;padding:0}.bst-note-editor mark{border-radius:4px;padding:0 2px}.bst-note-editor:empty:before{content:attr(data-placeholder);color:${darkMode ? "#8f8678" : "#7c7162"};pointer-events:none}`
      })}
      <NotebookToolbar scripture={scriptureButton} active={activeNoteFormats} dark={darkMode}
        expanded={noteAreaExpanded} expand={()=>setNoteAreaExpanded(v=>!v)}
        ink={ink} marker={marker || scriptureInsertSettings.highlightColor}
        format={applyTiptapFormat} settings={onOpenScriptureSettings}
        tips={()=>setTips(true)} defaultMarker={openEditorHighlightPicker}
        colour={(highlight,value)=>{
          if(!editor)return;
          const chain=editor.chain().focus(undefined,{scrollIntoView:false});
          const mark=highlight?"highlight":"scriptureTextColor";
          if(value)chain.setMark(mark,{color:value}).run();
          else chain.unsetMark(mark).run();
          syncTiptapState(editor);
        }}
        starters={close=>
          <WritingPromptChips
            prompts={writingPrompts}
            customPrompts={customWritingPrompts}
            status={writingPromptStatus}
            onInsert={(text:string)=>{close();insertWritingPromptWeb(text)}}
            onAddCustomPrompt={onAddCustomWritingPrompt}
            onRemoveCustomPrompt={onRemoveCustomWritingPrompt}
            compact={false}
            darkMode={darkMode}
          />
        }
      />
      {citation && <NotebookCitation label={citation} dark={darkMode} close={()=>setCitation("")}/>}
      {tips && <EditorTipsDialog compact={phoneLayout} dark={darkMode} onClose={()=>setTips(false)}/>}
      {createElement("div", { className: darkMode ? "bst-note-theme-dark" : "bst-note-theme-light", style: editorStyle, children: createElement(EditorContent, { editor }) })}
      {writing.count && <div style={{fontFamily:"-apple-system,BlinkMacSystemFont,sans-serif",color:darkMode ? theme.dark.muted : theme.light.muted,fontSize:13,textAlign:"right",marginBottom:6}}>
        {wordCount} {wordCount===1?"word":"words"}
      </div>}
      {phoneLayout && !toolbarVisible && selectedTextActive && dismissedMobileMiniBarKey !== selectedTextRangeKey && (
        <MobileNoteFormatBar
          onFormat={applyTiptapFormat}
          highlightColor={scriptureInsertSettings.highlightColor}
          onOpenHighlightPicker={openEditorHighlightPicker}
          onDismiss={() => setDismissedMobileMiniBarKey(selectedTextRangeKey)}
          floating
          style={{
            width: "100%", gap: 1,
            left: mobileMiniBarPosition.left,
            top: mobileMiniBarPosition.top
          }}
          darkMode={darkMode}
        />
      )}
      {!!visibleScriptureReference &&
        createElement("div", {
          style: {
            position: "absolute",
            maxWidth: "100%",
            left: scripturePopoverPosition.left,
            top: scripturePopoverPosition.top,
            zIndex: 20
          },
          children: createElement(ScriptureInsertPrompt, {
            reference: visibleScriptureReference,
            status: scriptureInsertStatus,
            onInsert: insertScriptureWeb,
            onDismiss: dismissScripturePrompt,
            compact: true,
            darkMode
          })
        })}

      {!studyFocusMode && editorTip && (editorTip !== "insert" || !scriptureInsertSettings.disabled) && <ContextTip feature={editorTip} />}
      {highlightPickerOpen && (
        <NoteHighlightColorPicker
          color={scriptureInsertSettings.highlightColor}
          onSelect={saveEditorHighlightColor}
          onClose={onCloseHighlightPicker}
          darkMode={darkMode}
        />
      )}
      {scriptureSettingsOpen && (
        <ScriptureInsertSettingsDialog
          settings={scriptureInsertSettings}
          onSave={onSaveScriptureInsertSettings}
          onClose={onCloseScriptureSettings}
          darkMode={darkMode}
          phoneLayout={phoneLayout}
        />
      )}
    </View>
  );
}

function findTiptapScriptureReferenceBeforeCursor(
  editor: Editor,
  findTypedScriptureReferenceMatches: (text: string) => ScriptureMatch[]
) {
  const { from } = editor.state.selection;
  if (editor.isActive("citation") || !editor.state.selection.empty) return { textBeforeCursor: "", match: null };

  const textMap = getTiptapTextMapBeforeCursor(editor, from);
  const scanStart = Math.max(0, textMap.text.length - 700);
  const textBeforeCursor = textMap.text.slice(scanStart);
  const match = findTypedScriptureReferenceMatches(textBeforeCursor).at(-1);
  if (!match) return { textBeforeCursor, match: null };

  const textAfterMatch = textBeforeCursor.slice(match.end);
  if (textAfterMatch.length > 0) {
    return { textBeforeCursor, match: null };
  }

  const mappedStart = textMap.positions[scanStart + match.start];
  const mappedEnd = textMap.positions[scanStart + match.end - 1];
  if (!Number.isFinite(mappedStart) || !Number.isFinite(mappedEnd)) return { textBeforeCursor, match: null };

  return {
    textBeforeCursor,
    match: {
      ...match,
      from: mappedStart,
      to: Math.min(from, mappedEnd + 1)
    }
  };
}

function getTiptapTextMapBeforeCursor(editor: Editor, cursorPosition: number) {
  let text = "";
  const positions: number[] = [];

  editor.state.doc.descendants((node, pos) => {
    if (pos >= cursorPosition) return false;

    if (node.isText) {
      const nodeText = node.text || "";
      const end = Math.min(nodeText.length, Math.max(0, cursorPosition - pos));
      for (let index = 0; index < end; index += 1) {
        text += nodeText[index];
        positions.push(pos + index);
      }
      return false;
    }

    if (node.isBlock && text && !text.endsWith("\n")) {
      text += "\n";
      positions.push(Math.max(1, pos));
    }

    return true;
  });

  return { text, positions };
}

function getTiptapActiveFormats(editor: Editor): NoteFormatKind[] {
  const formats: NoteFormatKind[] = [];
  if (editor.isActive("bold")) formats.push("bold");
  if (editor.isActive("italic")) formats.push("italic");
  if (editor.isActive("underline")) formats.push("underline");
  if (editor.isActive("highlight")) formats.push("highlight");
  if (editor.isActive("bulletList")) formats.push("bullet");
  if (editor.isActive("orderedList")) formats.push("number");
  return formats;
}

function scriptureEditorMatchesEqual(left: ScriptureEditorMatch | null, right: ScriptureEditorMatch | null) {
  if (left === right) return true;
  if (!left || !right) return false;
  return left.reference === right.reference && left.typed === right.typed && left.from === right.from && left.to === right.to;
}

function noteFormatArraysEqual(left: NoteFormatKind[], right: NoteFormatKind[]) {
  if (left.length !== right.length) return false;
  return left.every((format, index) => format === right[index]);
}

function updateTiptapScripturePopoverPosition(
  editor: Editor,
  wrapper: any,
  setPosition: Dispatch<SetStateAction<{ left: number; top: number }>>,
  phone = false
) {
  if (!wrapper) return;
  const view = editor.view;
  let coords;
  try {
    coords = view.coordsAtPos(editor.state.selection.from);
  } catch {
    return;
  }
  const wrapperRect = wrapper.getBoundingClientRect?.();
  const editorRect = view.dom.getBoundingClientRect?.();
  if (!coords || !wrapperRect || !editorRect) return;

  const left = Math.max(0, Math.min(coords.left - wrapperRect.left + 24, wrapperRect.width - 270));
  const top = phone || coords.top - editorRect.top < 72 ? coords.bottom - wrapperRect.top + 6 : coords.top - wrapperRect.top - 68;
  setPosition((current) => Math.abs(current.left - left) < 1 && Math.abs(current.top - top) < 1 ? current : { left, top });
}

function updateTiptapMobileMiniBarPosition(
  editor: Editor,
  wrapper: any,
  setPosition: Dispatch<SetStateAction<{ left: number; top: number }>>
) {
  if (!wrapper || editor.state.selection.empty) return;

  const view = editor.view;
  let coords;
  try {
    coords = view.coordsAtPos(editor.state.selection.to);
  } catch {
    return;
  }

  const wrapperRect = wrapper.getBoundingClientRect?.();
  const editorRect = view.dom.getBoundingClientRect?.();
  if (!coords || !wrapperRect || !editorRect) return;

  const estimatedWidth = Math.min(292, wrapperRect.width);
  const left = Math.max(0, Math.min(coords.left - wrapperRect.left - estimatedWidth / 2, wrapperRect.width - estimatedWidth));
  const top = Math.max(editorRect.top - wrapperRect.top + 8, coords.bottom - wrapperRect.top + 10);
  setPosition((current) => Math.abs(current.left - left) < 1 && Math.abs(current.top - top) < 1 ? current : { left, top });
}
