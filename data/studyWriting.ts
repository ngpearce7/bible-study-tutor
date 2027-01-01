export type WritingPrefs = {
  size: number;
  serif: boolean;
  spacing: number;
  count: boolean;
  split: number | null;
  hidden: boolean;
};

export const writingDefaults: WritingPrefs = {
  size: 16,
  serif: false,
  spacing: 1,
  count: true,
  split: null,
  hidden: false,
};
export const writingLeading = [1.4, 1.65, 1.9];

export function readWritingPrefs(raw: string | null): WritingPrefs {
  try {
    const value = JSON.parse(raw || "{}");
    const d = writingDefaults;
    return {
      size:
        Number.isInteger(value.size) && value.size >= 14 && value.size <= 26
          ? value.size
          : d.size,
      serif: value.serif === true,
      spacing:
        Number.isInteger(value.spacing) && writingLeading[value.spacing]
          ? value.spacing
          : d.spacing,
      count: value.count !== false,
      split:
        Number.isInteger(value.split) && value.split >= 35 && value.split <= 65
          ? value.split
          : null,
      hidden: value.hidden === true,
    };
  } catch {
    return writingDefaults;
  }
}

// Enforce usable pane widths without overwriting a wider display's saved split.
export function splitBounds(width: number) {
  const min =
    width > 0 ? Math.min(50, Math.max(35, Math.ceil(33000 / width))) : 35;
  // Reserve 340px of writing space plus pane padding and borders where possible.
  const notebook = width > 0 ? Math.min(50, Math.max(35, Math.ceil(39000 / width))) : 35;
  return { min, max: 100 - notebook };
}
export function fitSplit(percent: number, width: number) {
  const { min, max } = splitBounds(width);
  return Math.min(max, Math.max(min, Math.round(percent)));
}
