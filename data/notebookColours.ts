export const notebookInks = [
  ["Navy", "#15263e", "#eef5ff"],
  ["Blue", "#215790", "#90c9ff"],
  ["Green", "#17674c", "#85e2b3"],
  ["Purple", "#763c91", "#d3adff"],
  ["Burgundy", "#962c45", "#ffaabb"],
  ["Bronze", "#945222", "#efbd87"],
  ["Grey", "#536577", "#bdcde0"],
  ["Teal", "#00687a", "#86e2ea"],
  ["Olive", "#45552c", "#d1e69c"],
  ["Indigo", "#4848a1", "#b7bdff"],
  ["Coral", "#a43825", "#ffad92"],
  ["Brown", "#724439", "#edc7ab"],
];
export const notebookMarkers = [
  ["Honey", "#f4dfb6", "#66511d"],
  ["Sky", "#d6e8f7", "#224a72"],
  ["Sage", "#dfe8cf", "#225439"],
  ["Lavender", "#e7ddf4", "#493766"],
  ["Rose", "#f5cfc5", "#683748"],
  ["Peach", "#ffdcba", "#6b442c"],
  ["Grey", "#e3e6eb", "#424d5d"],
  ["Aqua", "#bce9e7", "#1e5056"],
  ["Lime", "#e2ebbc", "#465627"],
  ["Lilac", "#cfd6ff", "#35386c"],
  ["Coral", "#ffd3c5", "#733b32"],
  ["Sand", "#eddbce", "#543f32"],
];

// Keep arbitrary swatches readable without changing the stored colour.
export function contrastInk(hex: string) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return "#241d19";
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((pair) => {
      const n = parseInt(pair, 16) / 255;
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000000" : "#ffffff";
}
