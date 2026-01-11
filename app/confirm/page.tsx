"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ConfirmationResponse } from "@/app/lib/types";

type ConfirmState = "loading" | "success" | "error";

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function ConfirmContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [state, setState] = useState<ConfirmState>("loading");
  const [data, setData] = useState<ConfirmationResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    if (!token) {
      setState("error");
      setErrorMessage("No confirmation token provided");
      return;
    }

    const confirmToken = async () => {
      try {
        const response = await fetch(`/api/confirm?token=${encodeURIComponent(token)}`);
        const result: ConfirmationResponse = await response.json();

        if (!response.ok || !result.success) {
          setState("error");
          setErrorMessage(result.message || "Confirmation failed");
          return;
        }

        setState("success");
        setData(result);
      } catch (error) {
        console.error("Confirmation error:", error);
        setState("error");
        setErrorMessage("An unexpected error occurred");
      }
    };

    confirmToken();
  }, [token]);

  // Loading state
  if (state === "loading") {
    return (
      <div className="text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
          <svg
            className="h-8 w-8 animate-spin text-indigo-600"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-slate-900">
          Confirming your submission...
        </h1>
        <p className="mt-2 text-slate-600">
          Please wait while we verify your confirmation link.
        </p>
      </div>
    );
  }

  // Error state
  if (state === "error") {
    return (
      <div className="text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100">
          <svg
            className="h-8 w-8 text-rose-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-slate-900">
          Confirmation failed
        </h1>
        <p className="mt-2 text-rose-600">{errorMessage}</p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-100 px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-200"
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
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Back to form
        </Link>
      </div>
    );
  }

  // Success state
  const lead = data?.lead;

  return (
    <div className="space-y-6">
      {/* Success notification */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
            <svg
              className="h-6 w-6 text-emerald-600"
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
          </div>
          <div>
            <h2 className="text-lg font-semibold text-emerald-900">
              Confirmation successful!
            </h2>
            <p className="text-sm text-emerald-700">
              Your submission has been verified and confirmed.
            </p>
          </div>
        </div>
      </div>

      {/* Lead data display */}
      {lead && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">
            Your Submission Details
          </h3>

          <div className="space-y-4">
            {/* Status badge */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-500">Status:</span>
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                {lead.status}
              </span>
            </div>

            {/* Name */}
            <div className="border-t border-slate-100 pt-4">
              <span className="block text-sm font-medium text-slate-500">
                Name
              </span>
              <span className="mt-1 block text-slate-900">{lead.name}</span>
            </div>

            {/* Company */}
            <div className="border-t border-slate-100 pt-4">
              <span className="block text-sm font-medium text-slate-500">
                Company
              </span>
              <span className="mt-1 block text-slate-900">
                {lead.companyName}
              </span>
            </div>

            {/* Email */}
            <div className="border-t border-slate-100 pt-4">
              <span className="block text-sm font-medium text-slate-500">
                Email
              </span>
              <span className="mt-1 block text-slate-900">{lead.email}</span>
            </div>

            {/* LinkedIn */}
            <div className="border-t border-slate-100 pt-4">
              <span className="block text-sm font-medium text-slate-500">
                LinkedIn
              </span>
              <a
                href={lead.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block text-indigo-600 hover:text-indigo-700 hover:underline"
              >
                {lead.linkedinUrl}
              </a>
            </div>

            {/* Document */}
            <div className="border-t border-slate-100 pt-4">
              <span className="block text-sm font-medium text-slate-500">
                Document
              </span>
              <div className="mt-2 rounded-lg bg-slate-50 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
                    <svg
                      className="h-5 w-5 text-indigo-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {lead.document.name}
                    </p>
                    <p className="text-sm text-slate-500">
                      {formatFileSize(lead.document.size)} • {lead.document.type}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Confirmed at */}
            {lead.confirmedAt && (
              <div className="border-t border-slate-100 pt-4">
                <span className="block text-sm font-medium text-slate-500">
                  Confirmed at
                </span>
                <span className="mt-1 block text-slate-900">
                  {new Date(lead.confirmedAt).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Back to form link */}
      <Link
        href="/"
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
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
            d="M10 19l-7-7m0 0l7-7m-7 7h18"
          />
        </svg>
        Submit another response
      </Link>
    </div>
  );
}

export default function ConfirmPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/40 px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="rounded-2xl border border-slate-200/60 bg-white/80 p-8 shadow-xl shadow-slate-200/50 backdrop-blur-sm">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-200">
              <svg
                className="h-7 w-7 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Email Confirmation
            </h1>
          </div>

          <ConfirmContent />
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Your information is secure and will never be shared.
        </p>
      </div>
    </main>
  );
}
