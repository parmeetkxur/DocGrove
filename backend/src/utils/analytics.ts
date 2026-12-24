import crypto from 'node:crypto';
import type { Request } from 'express';
import { PostHog } from 'posthog-node';
import { env } from '../config/env';

let client: PostHog | null = null;

function getAnalyticsClient(): PostHog | null {
  if (!env.posthogApiKey) return null;
  if (!client) {
    client = new PostHog(env.posthogApiKey, {
      host: env.posthogHost || 'https://us.i.posthog.com',
      flushAt: 10,
      flushInterval: 5000,
    });
  }
  return client;
}

export function getDistinctIdFromRequest(req: Request): string {
  const raw = req.header('x-posthog-distinct-id')?.trim();
  if (raw && raw.length <= 128 && /^[a-zA-Z0-9._:-]+$/.test(raw)) {
    return raw;
  }
  return `anon-${crypto.randomUUID()}`;
}

export function captureBackendEvent(
  distinctId: string,
  event: string,
  properties: Record<string, string | number | boolean>
): void {
  try {
    const ph = getAnalyticsClient();
    if (!ph) return;
    ph.capture({
      distinctId,
      event,
      properties,
    });
  } catch {
    // Analytics must never interfere with PDF processing
  }
}

export async function shutdownAnalytics(): Promise<void> {
  if (!client) return;
  const active = client;
  client = null;
  try {
    await active.shutdown();
  } catch {
    // Ignore shutdown errors
  }
}
