"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  leadCaptureSchema,
  type LeadCaptureFormData,
} from "@/app/lib/validation";
import { LeadSubmissionResponse } from "@/app/lib/types";
import { EmailPreview } from "@/app/components/EmailPreview";

type FormState = "form" | "pending" | "error";

export function LeadCaptureForm() {
  const [formState, setFormState] = useState<FormState>("form");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string>("");
  const [devLink, setDevLink] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isValid },
  } = useForm<LeadCaptureFormData>({
    resolver: zodResolver(leadCaptureSchema),
    mode: "onChange",
  });

  // Watch all fields to check if they have values
  const watchedFields = watch();
  const allFieldsFilled =
    watchedFields.name?.trim() &&
    watchedFields.companyName?.trim() &&
    watchedFields.email?.trim() &&
    watchedFields.linkedinUrl?.trim() &&
    watchedFields.document?.length > 0;

  const isSubmitDisabled = isSubmitting || !isValid || !allFieldsFilled;

  const onSubmit = async (data: LeadCaptureFormData) => {
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      // Extract file metadata
      const file = data.document[0];

      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: data.name,
          companyName: data.companyName,
          email: data.email,
          linkedinUrl: data.linkedinUrl,
          document: {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified,
          },
        }),
      });

      const result: LeadSubmissionResponse = await response.json();

      if (!response.ok || !result.success) {
        setErrorMessage(result.message || "Failed to submit form");
        setFormState("error");
        return;
      }

      // Success - show pending confirmation state
      setSubmittedEmail(data.email);
      if (result.devLink) {
        setDevLink(result.devLink);
      }
      setFormState("pending");
    } catch (error) {
      console.error("Error submitting form:", error);
      setErrorMessage("An unexpected error occurred. Please try again.");
      setFormState("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    reset();
    setFormState("form");
    setSubmittedEmail("");
    setDevLink("");
    setErrorMessage("");
  };

  // Show pending confirmation state
  if (formState === "pending") {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
              <svg
                className="h-5 w-5 text-amber-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-amber-900">
                Please confirm your email
              </h3>
              <p className="text-sm text-amber-700">
                We&apos;ve sent a confirmation link to{" "}
                <span className="font-medium">{submittedEmail}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
          <p className="text-sm text-slate-600">
            Click the link in your email to confirm your submission. The link
            will expire in 15 minutes.
          </p>
          <p className="mt-3 text-sm text-slate-500">
            Didn&apos;t receive the email? Check your spam folder or submit
            again.
          </p>
        </div>

        {/* Show EmailPreview in development mode */}
        {devLink && (
          <EmailPreview email={submittedEmail} devLink={devLink} />
        )}

        <button
          type="button"
          onClick={handleReset}
          className="w-full rounded-xl border-2 border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Submit another response
        </button>
      </div>
    );
  }

  // Show error state
  if (formState === "error") {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100">
              <svg
                className="h-5 w-5 text-rose-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-rose-900">
                Submission failed
              </h3>
              <p className="text-sm text-rose-700">{errorMessage}</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="w-full rounded-xl border-2 border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Try again
        </button>
      </div>
    );
  }

  // Show form
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Name Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="name"
          className="block text-sm font-medium text-slate-700"
        >
          Name <span className="text-rose-500">*</span>
        </label>
        <input
          id="name"
          type="text"
          placeholder="John Doe"
          aria-invalid={errors.name ? "true" : "false"}
          aria-describedby={errors.name ? "name-error" : undefined}
          className={`w-full rounded-xl border-2 px-4 py-3 text-slate-800 placeholder-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 ${
            errors.name
              ? "border-rose-300 bg-rose-50/50 focus:border-rose-400 focus:ring-rose-200"
              : "border-slate-200 bg-white focus:border-indigo-400 focus:ring-indigo-200"
          }`}
          {...register("name")}
        />
        {errors.name && (
          <p id="name-error" className="text-sm text-rose-600">
            {errors.name.message}
          </p>
        )}
      </div>

      {/* Company Name Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="companyName"
          className="block text-sm font-medium text-slate-700"
        >
          Company Name <span className="text-rose-500">*</span>
        </label>
        <input
          id="companyName"
          type="text"
          placeholder="Acme Inc."
          aria-invalid={errors.companyName ? "true" : "false"}
          aria-describedby={
            errors.companyName ? "companyName-error" : undefined
          }
          className={`w-full rounded-xl border-2 px-4 py-3 text-slate-800 placeholder-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 ${
            errors.companyName
              ? "border-rose-300 bg-rose-50/50 focus:border-rose-400 focus:ring-rose-200"
              : "border-slate-200 bg-white focus:border-indigo-400 focus:ring-indigo-200"
          }`}
          {...register("companyName")}
        />
        {errors.companyName && (
          <p id="companyName-error" className="text-sm text-rose-600">
            {errors.companyName.message}
          </p>
        )}
      </div>

      {/* Email Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-700"
        >
          Email <span className="text-rose-500">*</span>
        </label>
        <input
          id="email"
          type="email"
          placeholder="john@acme.com"
          aria-invalid={errors.email ? "true" : "false"}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={`w-full rounded-xl border-2 px-4 py-3 text-slate-800 placeholder-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 ${
            errors.email
              ? "border-rose-300 bg-rose-50/50 focus:border-rose-400 focus:ring-rose-200"
              : "border-slate-200 bg-white focus:border-indigo-400 focus:ring-indigo-200"
          }`}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" className="text-sm text-rose-600">
            {errors.email.message}
          </p>
        )}
      </div>

      {/* LinkedIn URL Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="linkedinUrl"
          className="block text-sm font-medium text-slate-700"
        >
          LinkedIn URL <span className="text-rose-500">*</span>
        </label>
        <input
          id="linkedinUrl"
          type="url"
          placeholder="https://linkedin.com/in/johndoe"
          aria-invalid={errors.linkedinUrl ? "true" : "false"}
          aria-describedby={
            errors.linkedinUrl ? "linkedinUrl-error" : undefined
          }
          className={`w-full rounded-xl border-2 px-4 py-3 text-slate-800 placeholder-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 ${
            errors.linkedinUrl
              ? "border-rose-300 bg-rose-50/50 focus:border-rose-400 focus:ring-rose-200"
              : "border-slate-200 bg-white focus:border-indigo-400 focus:ring-indigo-200"
          }`}
          {...register("linkedinUrl")}
        />
        {errors.linkedinUrl && (
          <p id="linkedinUrl-error" className="text-sm text-rose-600">
            {errors.linkedinUrl.message}
          </p>
        )}
      </div>

      {/* Document Upload Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="document"
          className="block text-sm font-medium text-slate-700"
        >
          Document <span className="text-rose-500">*</span>
        </label>
        <div
          className={`relative rounded-xl border-2 border-dashed transition-all ${
            errors.document
              ? "border-rose-300 bg-rose-50/50"
              : "border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/30"
          }`}
        >
          <input
            id="document"
            type="file"
            accept=".pdf,.doc,.docx"
            aria-invalid={errors.document ? "true" : "false"}
            aria-describedby={errors.document ? "document-error" : undefined}
            className="w-full cursor-pointer px-4 py-4 text-sm text-slate-600 file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white file:transition-colors hover:file:bg-indigo-700"
            {...register("document")}
          />
        </div>
        <p className="text-xs text-slate-500">
          Accepted formats: PDF, DOC, DOCX
        </p>
        {errors.document && (
          <p id="document-error" className="text-sm text-rose-600">
            {errors.document.message}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitDisabled}
        className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:from-indigo-700 hover:to-violet-700 hover:shadow-xl hover:shadow-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
      >
        {isSubmitting ? (
          <span className="flex items-center justify-center gap-2">
            <svg
              className="h-4 w-4 animate-spin"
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
            Submitting...
          </span>
        ) : (
          "Submit"
        )}
      </button>
    </form>
  );
}
