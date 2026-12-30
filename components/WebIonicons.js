// The exported web page declares both fonts in CSS. Rendering the glyph
// directly avoids Expo loading a second, hashed copy of the full font.
import React from "react";
import { Text } from "react-native";
import glyphs, { fallback } from "../web-export-assets/glyphs.js";

let pending;
function DynamicGlyph({ name }) {
  const [map, setMap] = React.useState(null);
  React.useEffect(() => {
    pending ??= fetch(fallback).then(response => response.json()).catch(() => {
      pending = undefined;
      return {};
    });
    pending.then(setMap);
  }, []);
  return String.fromCodePoint(map?.[name] ?? 63);
}

export default function WebIonicons({ name, size = 12, color, style, ...props }) {
  return (
    <Text selectable={false} {...props}
      style={[{ fontSize: size, color }, style, { fontFamily: "ionicons, ionicons-full", fontWeight: "normal", fontStyle: "normal" }]}>
      {glyphs[name] ? String.fromCodePoint(glyphs[name]) : <DynamicGlyph name={name} />}
    </Text>
  );
}
