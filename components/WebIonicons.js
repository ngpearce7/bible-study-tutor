// The exported web page declares both fonts in CSS. Rendering the glyph
// directly avoids Expo loading a second, hashed copy of the full font.
import React from "react";
import { Text } from "react-native";
import glyphs from "@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json";

export default function WebIonicons({ name, size = 12, color, style, ...props }) {
  return (
    <Text selectable={false} {...props}
      style={[{ fontSize: size, color }, style, { fontFamily: "ionicons, ionicons-full", fontWeight: "normal", fontStyle: "normal" }]}>
      {String.fromCodePoint(glyphs[name] ?? 63)}
    </Text>
  );
}
