import { createContext, useContext, type ReactNode } from "react";
import type { Feature } from "./FeatureTips";

// Screens supply only the action, never a passage, editor text or account details.
export const TipContext = createContext<(feature: Feature) => ReactNode>(() => null);

export function ContextTip({ feature }: { feature: Feature }) {
  return useContext(TipContext)(feature);
}
