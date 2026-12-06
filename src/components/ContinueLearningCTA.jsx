import React from "react";
import useExperiment from "../hooks/useExperiment";
import { trackFunnelEvent } from "../services/posthog";

/**
 * A/B TEST — flag: continue-learning-cta
 * Version A (control): nothing extra — learner uses the normal Up Next list.
 * Version B (test): persistent Continue Learning button WITH XP framing.
 * Primary metric (set in PostHog Experiment): topic_completed within 24h
 * of path_generated.
 */
export default function ContinueLearningCTA({ nextTopic, onContinue }) {
  const variant = useExperiment("continue-learning-cta");
  if (!nextTopic) return null;

  if (variant !== "test") {
    // Version A — control: render nothing, current behaviour unchanged.
    return null;
  }

  // Version B — test
  return (
    <button
      onClick={() => {
        trackFunnelEvent("continue_learning_clicked", {
          topic_id: nextTopic.id,
          xp: nextTopic.xp,
          experiment: "continue-learning-cta",
          variant: "test",
        });
        onContinue && onContinue(nextTopic);
      }}
      style={{ width: "100%", padding: "14px", fontWeight: 700 }}
    >
      Continue Learning — finish “{nextTopic.title}”, +{nextTopic.xp} XP
    </button>
  );
}
