// Keep a short selection together. For a selection taller than the keyboard
// viewport, follow the moving end instead of oscillating between its ends.
export function editorScrollDelta(
  top: number,
  bottom: number,
  head: number,
  start: number,
  end: number,
) {
  if (end <= start) return 0;
  if (bottom - top > end - start)
    return head < start ? head - start : head > end ? head - end : 0;
  if (bottom > end) return bottom - end;
  if (top < start) return top - start;
  return 0;
}

export function numberStudyLines(text: string) {
  let index = 0;
  return text
    ? text
        .split("\n")
        .map((line) =>
          line.trim()
            ? ++index + ". " + line.replace(/^\s*(?:[-•]|\d+\.)\s+/, "")
            : line,
        )
        .join("\n")
    : "1. ";
}
