import { useEffect, useRef, useState } from "react";
import {
  fetchBsbPassage,
  fetchBibleApiPassage,
  type BibleVerse,
} from "@/data/biblePassage";
import {
  communityReferences,
  selectCommunityVerses,
} from "@/data/communityScripture";
import { studyPalette } from "./StudyWorkspace";

export function NotebookCitation({
  label,
  dark,
  close,
}: {
  label: string;
  dark: boolean;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const c = studyPalette(dark);
  const [verses, setVerses] = useState<BibleVerse[]>();
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const controller = new AbortController();
    async function read() {
      // Resolve only the canonical passage. Never use editor text as a provider query.
      const ref = communityReferences(label)[0]?.passage;
      const version = label.split(" · ").at(-1)?.toLowerCase();
      if (
        !ref ||
        !(version === "web" || version === "bsb" || version === "kjv")
      )
        return [];
      const chapter = ref.book + " " + ref.chapter;
      const result =
        version === "bsb"
          ? await fetchBsbPassage(chapter, controller.signal)
          : await fetchBibleApiPassage(chapter, version, controller.signal);
      return selectCommunityVerses(ref, result.verses || []);
    }
    read()
      .catch(() => [])
      .then((rows) => {
        if (!controller.signal.aborted) setVerses(rows);
      });
    return () => {
      controller.abort();
      element.close();
    };
  }, [label]);
  return (
    <dialog
      ref={dialog}
      aria-label="Quoted Scripture"
      onCancel={close}
      style={{
        maxWidth: "min(90vw,580px)",
        boxSizing: "border-box",
        maxHeight: "80dvh",
        background: c.surface,
        color: c.ink,
        border: "1px solid " + c.line,
        borderRadius: 16,
        padding: 22,
        fontFamily: "-apple-system,sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <strong>{label}</strong>
        <button
          type="button"
          onClick={close}
          style={{
            color: c.blue,
            background: c.soft,
            minHeight: 44,
            borderRadius: 10,
            padding: "0 14px",
            border: 0,
            cursor: "pointer",
          }}
        >
          Close
        </button>
      </div>
      {!verses?.length ? (
        <p role="status">
          {verses ? "This passage is unavailable." : "Loading Scripture…"}
        </p>
      ) : (
        verses.map((v) => (
          <p key={v.verse} style={{ font: "18px/1.6 Georgia,serif" }}>
            <sup style={{ color: c.gold }}>{v.verse}</sup> {v.text}
          </p>
        ))
      )}
    </dialog>
  );
}
