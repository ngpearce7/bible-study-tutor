import type { ImageSourcePropType } from "react-native";

export const cards: Record<string, [ImageSourcePropType, string]> = {
  oia: [
    require("../assets/methods/oia.webp"),
    "Notice what the passage says, consider its meaning in context and choose a response.",
  ],
  soap: [
    require("../assets/methods/soap.webp"),
    "Write down a verse, reflect on it in context and turn your response into prayer.",
  ],
  inductive: [
    require("../assets/methods/inductive.webp"),
    "Trace repeated words, follow the structure and test your conclusions against the passage.",
  ],
  lectio: [
    require("../assets/methods/lectio.webp"),
    "Read slowly, meditate on the passage and respond to God in prayer.",
  ],
  read: [
    require("../assets/methods/read.webp"),
    "Explore a short passage and choose one practical step for today.",
  ],
  hear: [
    require("../assets/methods/hear.webp"),
    "Highlight a phrase, explain it in your own words and decide how to respond.",
  ],
  coma: [
    require("../assets/methods/coma.webp"),
    "Work through the context and meaning of a passage together before discussing application.",
  ],
};
