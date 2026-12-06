import { useEffect, useState } from "react";
import { getExperimentVariant, onExperimentVariantReady } from "../services/posthog";

/**
 * useExperiment('continue-learning-cta')
 * -> 'control' (Version A, current UI) | 'test' (Version B, changed UI)
 * Defaults to 'control' until flags load, so Version A is never broken.
 */
export default function useExperiment(flagKey) {
  const [variant, setVariant] = useState(() => getExperimentVariant(flagKey) || "control");
  useEffect(() => {
    const update = () => setVariant(getExperimentVariant(flagKey) || "control");
    update();
    onExperimentVariantReady(update);
  }, [flagKey]);
  return variant;
}
