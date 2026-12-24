"use client";

import React, { useState } from "react";
import posthog from "posthog-js";
import { MessageSquare, Send, X, Check } from "lucide-react";
import { DocGroveLogo, PixelWaterStrip } from "@/components/pixel-art";

function TinySprout() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect x="1" y="2" width="2" height="2" fill="#5F8F76" />
      <rect x="5" y="1" width="2" height="2" fill="#5F8F76" />
      <rect x="3" y="3" width="2" height="5" fill="#12302B" />
    </svg>
  );
}

function TinyLeafTuft() {
  return (
    <svg
      width="14"
      height="12"
      viewBox="0 0 7 6"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect x="1" y="2" width="1" height="4" fill="#4F7B64" />
      <rect x="3" y="1" width="1" height="5" fill="#5F8F76" />
      <rect x="5" y="2" width="1" height="4" fill="#4F7B64" />
    </svg>
  );
}

function TinyAmberSprout() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect x="3" y="1" width="2" height="2" fill="#E9A83B" />
      <rect x="1" y="3" width="2" height="2" fill="#5F8F76" />
      <rect x="5" y="3" width="2" height="2" fill="#5F8F76" />
      <rect x="3" y="3" width="2" height="5" fill="#12302B" />
    </svg>
  );
}

export function Footer() {
  const [isOpen, setIsOpen] = useState(false);
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const feedbackEndpoint = process.env.NEXT_PUBLIC_FEEDBACK_ENDPOINT?.trim();
  const feedbackEmail = process.env.NEXT_PUBLIC_FEEDBACK_EMAIL?.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = senderEmail.trim();
    const trimmed = message.trim();
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (!trimmed) {
      setError("Please enter a short message.");
      return;
    }
    setError(null);

    if (feedbackEndpoint) {
      setSending(true);
      let responseStatus: number | undefined;
      try {
        const res = await fetch(feedbackEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            _subject: "DocGrove Feedback",
            _gotcha: "",
            email: trimmedEmail,
            message: trimmed,
            submittedAt: `${new Date().toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
              dateStyle: "medium",
              timeStyle: "short",
            })} IST`,
            source: "DocGrove Footer",
          }),
        });
        responseStatus = res.status;
        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as {
            error?: string;
            errors?: Array<{ message?: string }>;
          } | null;
          const detail =
            errBody?.errors?.[0]?.message ||
            errBody?.error ||
            "Could not send feedback right now.";
          throw new Error(detail);
        }
        posthog.capture("feedback_submitted", { method: "endpoint" });
        setSent(true);
        setMessage("");
        setSenderEmail("");
      } catch (err) {
        posthog.capture("feedback_submission_failed", {
          http_status: responseStatus,
        });
        setError(
          err instanceof Error ? err.message : "Failed to send feedback."
        );
      } finally {
        setSending(false);
      }
      return;
    }

    if (feedbackEmail) {
      const subject = encodeURIComponent("DocGrove Feedback");
      const body = encodeURIComponent(
        senderEmail.trim()
          ? `From: ${senderEmail.trim()}\n\n${trimmed}`
          : trimmed
      );
      posthog.capture("feedback_submitted", { method: "mailto" });
      window.location.href = `mailto:${feedbackEmail}?subject=${subject}&body=${body}`;
      setSent(true);
      setMessage("");
      setSenderEmail("");
      return;
    }

    setError(
      "Feedback email is not configured yet (set NEXT_PUBLIC_FEEDBACK_ENDPOINT or NEXT_PUBLIC_FEEDBACK_EMAIL)."
    );
  };

  const closeModal = () => {
    setIsOpen(false);
    setSent(false);
    setError(null);
  };

  return (
    <footer className="relative w-full">
      {/* Grounded pixel sprout seam spread across the full width */}
      <div
        aria-hidden="true"
        className="relative z-10 -mb-[3px] flex h-4 w-full items-end justify-between overflow-hidden px-4 sm:px-8"
      >
        <TinySprout />
        <TinyLeafTuft />
        <TinyAmberSprout />
        <TinySprout />
        <TinyLeafTuft />
        <TinyAmberSprout />
        <span className="hidden sm:inline-flex items-end gap-10">
          <TinySprout />
          <TinyLeafTuft />
          <TinyAmberSprout />
        </span>
        <span className="hidden md:inline-flex items-end gap-10">
          <TinySprout />
          <TinyLeafTuft />
          <TinyAmberSprout />
        </span>
        <span className="hidden lg:inline-flex items-end gap-10">
          <TinySprout />
          <TinyLeafTuft />
          <TinyAmberSprout />
          <TinySprout />
        </span>
      </div>

      <PixelWaterStrip />
      <div className="bg-[#12302B] text-[#F6F3E7]">
        <div className="grid w-full grid-cols-2 items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-3 sm:gap-3 sm:px-8 sm:py-3.5">
          {/* Left: Logo badge aligned with header left logo */}
          <div className="justify-self-start sm:order-1">
            <div className="inline-flex origin-left scale-90 items-center bg-cream px-2.5 py-1 pixel-box sm:scale-100">
              <DocGroveLogo />
            </div>
          </div>

          {/* Right: Feedback trigger (row 1 right on mobile, col 3 on desktop) */}
          <div className="justify-self-end sm:order-3">
            <button
              type="button"
              onClick={() => {
                posthog.capture("feedback_form_opened");
                setSent(false);
                setError(null);
                setIsOpen(true);
              }}
              className="pixel-btn inline-flex cursor-pointer items-center gap-1.5 bg-cream px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-amber-soft sm:px-3 sm:text-xs"
            >
              <MessageSquare className="h-3.5 w-3.5 text-pine" aria-hidden="true" />
              Feedback
            </button>
          </div>

          {/* Center / Bottom Row: Copyright & creator credit */}
          <div className="col-span-2 text-center sm:order-2 sm:col-span-1 sm:justify-self-center">
            <p className="text-[11px] leading-tight text-[#CDE0D8] sm:text-xs sm:leading-snug">
              <span className="inline-block align-middle font-sans text-[12px] leading-none sm:text-[13px]">
                &copy;
              </span>{" "}
              2026 DocGrove. All rights reserved.
            </p>
            <p className="mt-0.5 text-[10px] leading-tight text-[#B8CCC4] sm:text-[11px] sm:leading-snug">
              Planted &amp; tended by Parmeet Kaur
            </p>
          </div>
        </div>
      </div>

      {/* Compact Feedback Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          onClick={closeModal}
        >
          <div
            className="pixel-box-lg paper-grain w-full max-w-md p-5 text-ink"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-ink/20 pb-3">
              <h3
                id="feedback-modal-title"
                className="font-pixel text-2xl font-bold text-ink"
              >
                Send Feedback
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close feedback dialog"
                className="pixel-btn cursor-pointer bg-cream p-1 text-ink hover:bg-sage/60"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {sent ? (
              <div className="mt-4 text-center">
                <div className="mx-auto mb-2 inline-flex h-10 w-10 items-center justify-center border-[3px] border-ink bg-pine text-white">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="font-pixel text-xl font-bold text-ink">
                  Thanks for your feedback!
                </p>
                <p className="mt-1 text-xs text-ink/80">
                  Your message has been delivered.
                </p>
                <button
                  type="button"
                  onClick={closeModal}
                  className="pixel-btn mt-4 cursor-pointer bg-coral-dark px-4 py-1.5 text-xs font-bold text-white hover:bg-coral"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
                <div>
                  <label
                    htmlFor="feedback-email"
                    className="mb-1 block text-xs font-bold text-ink"
                  >
                    Your Email
                  </label>
                  <input
                    id="feedback-email"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border-[3px] border-ink bg-cream px-3 py-2 text-base text-ink placeholder:text-ink/45 focus:outline-none sm:text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="feedback-message"
                    className="mb-1 block text-xs font-bold text-ink"
                  >
                    Message
                  </label>
                  <textarea
                    id="feedback-message"
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share a bug, suggestion, or feature idea..."
                    className="w-full resize-none border-[3px] border-ink bg-cream px-3 py-2 text-base text-ink placeholder:text-ink/45 focus:outline-none sm:text-xs"
                  />
                </div>

                {error && (
                  <p className="border-2 border-ink bg-coral/20 px-3 py-1.5 text-[11px] font-bold text-ink">
                    {error}
                  </p>
                )}

                <div className="mt-1 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="pixel-btn cursor-pointer bg-cream px-3 py-1.5 text-xs font-bold text-ink hover:bg-sage/60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sending}
                    className="pixel-btn inline-flex cursor-pointer items-center gap-1.5 bg-coral-dark px-4 py-1.5 text-xs font-bold text-white hover:bg-coral disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {sending ? "Sending..." : "Send Feedback"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}
