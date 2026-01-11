import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { generateToken, hashToken, getTokenExpiration } from "@/app/lib/tokens";
import { sendConfirmationEmail } from "@/app/lib/email";
import {
  LeadSubmissionRequest,
  LeadSubmissionResponse,
} from "@/app/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body: LeadSubmissionRequest = await request.json();

    // Validate required fields
    if (
      !body.name ||
      !body.email ||
      !body.companyName ||
      !body.linkedinUrl ||
      !body.document
    ) {
      return NextResponse.json<LeadSubmissionResponse>(
        { success: false, message: "Missing required fields" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServerClient();

    // Upsert lead (email is unique identifier)
    // This handles both new leads and updates to existing ones
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .upsert(
        {
          email: body.email.toLowerCase().trim(),
          name: body.name.trim(),
          company_name: body.companyName.trim(),
          linkedin_url: body.linkedinUrl.trim(),
          document_name: body.document.name,
          document_size: body.document.size,
          document_type: body.document.type,
          document_last_modified: body.document.lastModified,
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
      to: body.email,
      name: body.name,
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
