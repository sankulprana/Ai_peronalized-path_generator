/**
 * PostHog Integration Service — PathAI
 * Mirrors the existing GA4 service in src/services/analytics.js.
 * GA4 stays for acquisition. PostHog is for behaviour funnels,
 * session replay and A/B experiments (feature flags).
 */
import posthog from "posthog-js";

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY || "";
const POSTHOG_HOST = import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com";

let isInitialized = false;

export const initPostHog = () => {
  if (typeof window === "undefined" || !POSTHOG_KEY || isInitialized) return;
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    capture_pageview: false, // page views sent manually on route change (SPA)
    capture_pageleave: true,
    disable_session_recording: false, // session replay ON — used for UX friction checks
  });
  isInitialized = true;
};

export const trackPostHogPageView = (path) => {
  if (!isInitialized) return;
  posthog.capture("$pageview", { $current_url: window.location.origin + path });
};

/** Funnel events — same names as the PA report, do not rename */
export const trackFunnelEvent = (event, properties = {}) => {
  if (!isInitialized) return;
  posthog.capture(event, properties);
};
// Events to call:
//  goal_selected        { role, experience_level }
//  path_generated        { role, timeframe_weeks, phases: 4 }
//  topic_completed      { topic_id, phase, xp, is_first_topic }
//  study_session_completed { planned_minutes, actual_minutes }
//  phase_completed      { phase }

export const identifyPostHogUser = (userId, properties = {}) => {
  if (!isInitialized || !userId) return;
  posthog.identify(String(userId), properties);
};

export const resetPostHogUser = () => {
  if (!isInitialized) return;
  posthog.reset();
};

/** Returns 'control' | 'test' | undefined (flags not loaded yet) */
export const getExperimentVariant = (flagKey) => {
  if (!isInitialized) return undefined;
  try {
    return posthog.getFeatureFlag(flagKey);
  } catch (e) {
    console.warn("PostHog getFeatureFlag failed:", e);
    return undefined;
  }
};

export const onExperimentVariantReady = (callback) => {
  if (!isInitialized) return;
  try {
    // posthog-js >= 1.4xx: onFeatureFlagsLoaded was removed; use onFeatureFlags.
    if (typeof posthog.onFeatureFlags === "function") {
      posthog.onFeatureFlags(callback);
    } else if (typeof posthog.onFeatureFlagsLoaded === "function") {
      posthog.onFeatureFlagsLoaded(callback);
    }
  } catch (e) {
    console.warn("PostHog flag listener failed:", e);
  }
};

export { posthog };
