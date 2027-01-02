import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), "utf8");
const app = read("app/index.tsx") + "\n" + read("components/appStyles.ts");
const methods = read("data/methods.ts");
const schema = read("convex/schema.ts");
const study = read("convex/study.ts");
const memoryBlank = read("components/MemoryBlank.tsx");

for (const field of ["focusText", "focusVerseKeys", "evidenceVerseKeys", "reviewReadActionTomorrow"]) {
  assert(schema.includes(`${field}: v.optional(`), `${field} must remain optional for existing study documents.`);
  assert(study.includes(field), `${field} must be accepted and cleaned by study mutations.`);
}
assert(read("data/studyRecovery.ts").includes("normalizeStudyMethodState(parsed?.methodState)"), "Older local drafts need a safe method-state fallback.");
assert(app.includes("methodState: hasStudyMethodState ? studyMethodState : undefined"), "Method-specific state must be persisted only when used.");
assert(app.includes("Your Scripture focus") && app.includes("useSelectedVersesAsFocus"), "SOAP, Lectio, and HEAR need a persistent Scripture focus.");
assert(app.includes("Verses supporting your interpretation") && app.includes("useSelectedVersesAsEvidence"), "OIA needs clearly explained passage evidence.");
assert(app.includes("...current.evidenceVerseKeys") && app.includes("Add selected as evidence"), "OIA evidence references must accumulate instead of replacing earlier verses.");
assert(app.includes("save their references beside your interpretation in Review.") && app.includes("This keeps your answer unchanged and private."), "OIA evidence must explain reference-only saving and privacy.");
assert(app.includes('studyCompact && studying && !studyBook') && app.includes('studyCompact && studyBook') && app.includes('studyInstructionPanel}'), "The compact layout must keep Scripture and the guided notebook available in separate panes.");
assert(app.includes('studying && !studyCompact ? {flexDirection:"row"') && app.includes('borderLeftWidth:1,borderColor:studyColors.line'), "Desktop Study needs side-by-side Scripture and notebook panes with a divider.");
assert(app.includes("Read the nearby context") && app.includes("studyContextPassage?.verses?.map"), "COMA needs nearby context in the active step.");
assert(methods.includes('title: "Respond"') && methods.includes("Keep the passage’s original meaning distinct from your present response."), "Inductive needs a text-grounded response step.");
assert(app.includes("Review this action tomorrow") && app.includes('preset: "tomorrow"'), "READ needs an explicit next-day action follow-up.");
assert(app.includes('accessibilityRole="checkbox"') && app.includes("reviewReadActionTomorrow"), "The READ follow-up control must expose checkbox semantics.");
const toolbar = read("components/NotebookToolbar.tsx");
assert(toolbar.includes("Show editing tools") && toolbar.includes("aria-expanded=") && toolbar.includes("Close editing tools") && toolbar.includes("Escape"), "Web editing tools must expose their state and support closing by button or keyboard.");
assert(app.includes('accessibilityLabel="Show editing tools"') && app.includes("NativeNotebookToolbar") && app.includes("onRequestClose={close}"), "Native editing tools need an accessible trigger and dismissible sheet.");
assert(app.includes('accessibilityLabel="Hide Scripture"') && app.includes('accessibilityLabel="Show Scripture"') && app.includes('notebookOnly || (studyCompact'), "Desktop Scripture must collapse without unmounting the editor.");
assert(app.includes('<Modal transparent visible animationType="fade" onRequestClose={onClose}>'), "Editor dialogs must render through a viewport-level modal.");
assert(app.includes("phoneEditorSettingsCard") && app.includes("editorDialogOverlay"), "Editor settings must stay bounded at desktop and phone sizes.");
assert(memoryBlank.includes("compact && styles.compactHintText") && memoryBlank.includes("darkMode && styles.darkHintText"), "Memory hints need larger mobile text and a dedicated dark-mode colour.");
assert(memoryBlank.includes('color: "#ee9b87"') && memoryBlank.includes("fontSize: 12"), "Dark mobile memory hints must retain readable contrast and size.");

console.log("Validated Phase B study flows, compact mobile editing tools, and viewport-safe editor dialogs.");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
