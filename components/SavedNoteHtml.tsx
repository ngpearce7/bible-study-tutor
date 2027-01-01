import { sanitizeEditorHtml } from "@/data/noteHtml";
import {
  noteThemeCss,
  quotationCss,
  notebookColourCss,
} from "@/data/noteTheme";
import { colors } from "@/components/ui";

const style = (noteThemeCss + quotationCss).replaceAll(
  ".bst-note-editor",
  ".bst-saved-answer",
);
export function SavedNoteHtml({ html, dark }: { html: string; dark: boolean }) {
  const clean = sanitizeEditorHtml(html);
  return (
    <div className={dark ? "bst-note-theme-dark" : "bst-note-theme-light"}>
      <style>
        {style +
          notebookColourCss(clean, dark).replaceAll(
            ".bst-note-editor",
            ".bst-saved-answer",
          )}
      </style>
      <div
        className="bst-saved-answer"
        style={{
          color: dark ? "#f6f2ed" : colors.ink,
          fontSize: 15,
          lineHeight: "21px",
          marginBottom: 8,
          overflowWrap: "anywhere",
        }}
        dangerouslySetInnerHTML={{ __html: clean }}
      />
    </div>
  );
}
