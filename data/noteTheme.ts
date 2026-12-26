// Scripture colours are stored as hex values. Keep this palette independent
// of app theme tokens, which can share the same value.
export const scripturePalette = [
  { label: "Ink", value: "#10233b", dark: "#d2e6ff", legacy: ["#241d19"] },
  { label: "Warm", value: "#b23443", dark: "#ff9892", legacy: ["#855120", "#a04734"] },
  { label: "Olive", value: "#527021", dark: "#b4dc82", legacy: ["#39452e"] },
  { label: "Gold", value: "#946700", dark: "#ffd365", legacy: ["#9a6a1f"] }
];

export function normalizeScriptureColor(value?: string) {
  const key = typeof value === "string" ? value.toLowerCase() : "";
  return (scripturePalette.find(item => item.value === key || item.legacy.includes(key)) ?? scripturePalette[0]).value;
}

// Display-only counterparts: stored note colours stay unchanged across themes.
const scriptureColors = [
  ...scripturePalette.map(({ value: light, dark }) => {
    const rgb = light.slice(1).match(/../g)!.map(pair => parseInt(pair, 16)).join(", ");
    return { light, dark, rgb: `rgb(${rgb})` };
  }),
  { light: "#855120", rgb: "rgb(133, 81, 32)", dark: "#efb385" },
  { light: "#241d19", rgb: "rgb(36, 29, 25)", dark: "#f7eddc" },
  { light: "#a04734", rgb: "rgb(160, 71, 52)", dark: "#e9a18c" },
  { light: "#39452e", rgb: "rgb(57, 69, 46)", dark: "#b9c9a2" },
  { light: "#9a6a1f", rgb: "rgb(154, 106, 31)", dark: "#e9b76a" }
];

export function scriptureDisplayColor(color: string, darkMode: boolean) {
  if (!darkMode) return color;
  const key = color.toLowerCase().replace(/\s/g, "");
  return scriptureColors.find(item => [item.light, item.rgb.replace(/\s/g, "")].includes(key))?.dark || color;
}

export const noteThemeCss = scriptureColors.map(({ light, rgb, dark }) => {
  const values = [light, rgb, rgb.replace(/\s/g, "")];
  const selectors = values.map(value => `.bst-note-theme-dark .bst-note-editor [data-scripture-color="${value}" i]`);
  return `${selectors.join(",")} {color:${dark}!important}`;
}).join("\n") + `
.bst-note-editor mark,.bst-note-theme-dark .bst-note-editor mark [data-scripture-color],.bst-note-theme-light .bst-note-editor mark [data-scripture-color] {color:#241d19!important}
`;
