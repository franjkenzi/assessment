// Database types for Supabase tables

export type LeadStatus = "PENDING" | "CONFIRMED";

export interface Lead {
  id: string;
  email: string;
  name: string;
  company_name: string;
  linkedin_url: string;
  document_name: string;
  document_size: number;
  document_type: string;
  document_last_modified: number;
  status: LeadStatus;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MagicLinkToken {
  id: string;
  lead_id: string;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

// API request/response types
export interface LeadSubmissionRequest {
  name: string;
  companyName: string;
  email: string;
  linkedinUrl: string;
  document: {
    name: string;
    size: number;
    type: string;
    lastModified: number;
  };
}

export interface LeadSubmissionResponse {
  success: boolean;
  message: string;
  // Only included in development mode when Resend is not configured
  devLink?: string;
}

export interface ConfirmationResponse {
  success: boolean;
  message: string;
  lead?: {
    name: string;
    companyName: string;
    email: string;
    linkedinUrl: string;
    document: {
      name: string;
      size: number;
      type: string;
      lastModified: number;
    };
    status: LeadStatus;
    confirmedAt: string | null;
  };
}
