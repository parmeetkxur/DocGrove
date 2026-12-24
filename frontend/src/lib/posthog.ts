import posthog from "posthog-js";

let isInitialized = false;

export function initPostHog(): boolean {
  if (typeof window === "undefined") return false;
  if (isInitialized) return true;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) return false;

  const host =
    process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";

  try {
    posthog.init(token, {
      api_host: host,
      defaults: "2025-11-30",
      person_profiles: "identified_only",
      persistence: "localStorage+cookie",
      capture_pageview: "history_change",
      capture_pageleave: true,
    });
    isInitialized = true;
    return true;
  } catch {
    return false;
  }
}

export function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined" || !isInitialized) return;
  try {
    posthog.capture(eventName, properties);
  } catch {
    // Analytics must never interrupt user actions
  }
}

export function getPostHogDistinctId(): string | undefined {
  if (typeof window === "undefined" || !isInitialized) return undefined;
  try {
    const id = posthog.get_distinct_id();
    return typeof id === "string" && id.trim() ? id.trim() : undefined;
  } catch {
    return undefined;
  }
}

export { posthog };
