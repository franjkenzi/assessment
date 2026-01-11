import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { generateToken, hashToken, getTokenExpiration } from "@/app/lib/tokens";
import { sendConfirmationEmail } from "@/app/lib/email";
import {
  LeadSubmissionRequest,
  LeadSubmissionResponse,
} from "@/app/lib/types";
import { leadSubmissionRequestSchema } from "@/app/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    // Validate request body with Zod schema
    const validationResult = leadSubmissionRequestSchema.safeParse(body);

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0];
      return NextResponse.json<LeadSubmissionResponse>(
        {
          success: false,
          message: firstError?.message || "Validation failed",
        },
        { status: 400 }
      );
    }

    const validatedBody = validationResult.data;

    const supabase = createSupabaseServerClient();

    // Upsert lead (email is unique identifier)
    // This handles both new leads and updates to existing ones
    // Note: validatedBody.email is already lowercased and trimmed by Zod transform
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .upsert(
        {
          email: validatedBody.email,
          name: validatedBody.name,
          company_name: validatedBody.companyName,
          linkedin_url: validatedBody.linkedinUrl,
          document_name: validatedBody.document.name,
          document_size: validatedBody.document.size,
          document_type: validatedBody.document.type,
          document_last_modified: validatedBody.document.lastModified,
          status: "PENDING",
          confirmed_at: null,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "email",
        }
      )
      .select()
      .single();

    if (leadError) {
      console.error("Error upserting lead:", leadError);
      return NextResponse.json<LeadSubmissionResponse>(
        { success: false, message: "Failed to save lead" },
        { status: 500 }
      );
    }

    // Invalidate any existing unused tokens for this lead
    const { error: invalidateError } = await supabase
      .from("magic_link_tokens")
      .delete()
      .eq("lead_id", lead.id)
      .is("used_at", null);

    if (invalidateError) {
      console.error("Error invalidating old tokens:", invalidateError);
      // Continue anyway - this is not critical
    }

    // Generate new token
    const rawToken = generateToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = getTokenExpiration();

    // Store hashed token in database
    const { error: tokenError } = await supabase.from("magic_link_tokens").insert({
      lead_id: lead.id,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
    });

    if (tokenError) {
      console.error("Error creating token:", tokenError);
      return NextResponse.json<LeadSubmissionResponse>(
        { success: false, message: "Failed to create confirmation token" },
        { status: 500 }
      );
    }

    // Build confirmation link with raw token
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const confirmationLink = `${baseUrl}/confirm?token=${rawToken}`;

    // Send confirmation email
    const emailResult = await sendConfirmationEmail({
      to: validatedBody.email,
      name: validatedBody.name,
      companyName: validatedBody.companyName,
      linkedinUrl: validatedBody.linkedinUrl,
      document: validatedBody.document,
      confirmationLink,
    });

    if (!emailResult.success) {
      return NextResponse.json<LeadSubmissionResponse>(
        { success: false, message: "Failed to send confirmation email" },
        { status: 500 }
      );
    }

    // Return success response
    const response: LeadSubmissionResponse = {
      success: true,
      message: "Please check your email to confirm your submission",
    };

    // Include dev link if Resend is not configured (development mode)
    if (emailResult.devLink) {
      response.devLink = emailResult.devLink;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Unexpected error in POST /api/leads:", error);
    return NextResponse.json<LeadSubmissionResponse>(
      { success: false, message: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
