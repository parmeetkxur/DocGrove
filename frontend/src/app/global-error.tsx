"use client";

import NextError from "next/error";
import { useEffect } from "react";
import posthog from "posthog-js";

// Render errors are caught by React before PostHog's exception autocapture sees
// them, so this boundary reports them.
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    posthog.captureException(error);
  }, [error]);

  return (
    // global-error replaces the root layout, so it renders its own html and body
    <html lang="en">
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
