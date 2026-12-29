import { createContext, useContext, type ReactNode } from "react";
import type { Feature } from "./FeatureTips";

// Only the feature key is stored. Optional controls stay in the current screen.
export const TipContext = createContext<(feature: Feature, children?: ReactNode) => ReactNode>(() => null);

export function ContextTip({ feature, children }: { feature: Feature; children?: ReactNode }) {
  return useContext(TipContext)(feature, children);
}
