import React from "react";
import { Play, Zap } from "lucide-react";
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

  // Version B — test: boxed CTA in the app's existing violet template style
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
      className="group flex w-full items-center gap-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-4 text-left shadow-md transition-all hover:from-violet-700 hover:to-indigo-700 hover:shadow-lg active:scale-[0.99]"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
        <Play className="h-5 w-5 text-white" fill="currentColor" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-violet-200">
          Continue Learning
        </span>
        <span className="block truncate text-sm font-bold text-white">
          Finish “{nextTopic.title}”
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold text-white">
        <Zap className="h-3.5 w-3.5" fill="currentColor" />+{nextTopic.xp} XP
      </span>
    </button>
  );
}
