import { z } from "zod";

export const leadCaptureSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name must be less than 100 characters"),
  companyName: z
    .string()
    .min(1, "Company name is required")
    .max(200, "Company name must be less than 200 characters"),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  linkedinUrl: z
    .string()
    .min(1, "LinkedIn URL is required")
    .url("Please enter a valid URL")
    .refine((url) => url.includes("linkedin.com"), {
      message: "URL must be a LinkedIn profile (must include linkedin.com)",
    }),
  document: z
    .custom<FileList>()
    .refine((files) => files && files.length > 0, "Document is required")
    .refine(
      (files) => {
        if (!files || files.length === 0) return true;
        const file = files[0];
        const validTypes = [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ];
        return validTypes.includes(file.type);
      },
      { message: "Please upload a PDF or Word document (.pdf, .doc, .docx)" }
    ),
});

export type LeadCaptureFormData = z.infer<typeof leadCaptureSchema>;

export interface DocumentMetadata {
  name: string;
  size: number;
  type: string;
  lastModified: number;
}

export interface SubmissionData {
  name: string;
  companyName: string;
  email: string;
  linkedinUrl: string;
  document: DocumentMetadata;
}
