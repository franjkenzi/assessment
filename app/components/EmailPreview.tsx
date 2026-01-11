"use client";

import { useState, useCallback } from "react";

interface EmailPreviewProps {
  email: string;
  devLink: string;
}

export function EmailPreview({ email, devLink }: EmailPreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(devLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy link:", err);
    }
  }, [devLink]);

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-6">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100">
          <svg
            className="h-4 w-4 text-violet-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
            />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-violet-900">
          Development Mode
        </h3>
      </div>

      <p className="mb-4 text-sm text-violet-700">
        Resend is not configured. Use this link to test the confirmation flow:
      </p>

      <div className="space-y-3 rounded-lg bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-x-2">
          <span className="font-medium text-slate-500">To:</span>
          <span className="text-slate-800">{email}</span>
        </div>

        <div className="flex flex-wrap gap-x-2">
          <span className="font-medium text-slate-500">Subject:</span>
          <span className="text-slate-800">Confirm your submission</span>
        </div>

        <hr className="my-3 border-slate-200" />

        <div className="space-y-4 text-slate-700">
          <p>
            Click the link below to confirm your submission. This link expires
            in 15 minutes.
          </p>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="mb-2 text-sm font-medium text-slate-500">
              Confirmation Link:
            </p>
            <code className="block break-all rounded bg-slate-100 px-3 py-2 text-sm text-indigo-600">
              {devLink}
            </code>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
                    />
                  </svg>
                  Copy link
                </>
              )}
            </button>

            <a
              href={devLink}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 active:scale-[0.98]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
              Open link
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
