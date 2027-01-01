// One entry point keeps the web editor and its extensions on the same Tiptap instance.
export { Mark, Node, mergeAttributes } from "@tiptap/core";
export { default as Highlight } from "@tiptap/extension-highlight";
export { EditorContent, useEditor, type Editor } from "@tiptap/react";
export { studyNoteExtensions } from "./studyNoteExtensions";
