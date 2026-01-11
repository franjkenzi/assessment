import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { hashToken } from "@/app/lib/tokens";
import { ConfirmationResponse, Lead, MagicLinkToken } from "@/app/lib/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json<ConfirmationResponse>(
        { success: false, message: "Token is required" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServerClient();
    const tokenHash = hashToken(token);

    // Find token and validate it (atomic update to prevent race conditions)
    // We use a transaction-like approach: update WHERE used_at IS NULL
    // This ensures only one request can consume the token
    const { data: tokenData, error: tokenError } = await supabase
      .from("magic_link_tokens")
      .update({ used_at: new Date().toISOString() })
      .eq("token_hash", tokenHash)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .select()
      .single();

    if (tokenError || !tokenData) {
      // Token not found, already used, or expired
      // Check if it exists to provide better error message
      const { data: existingToken } = await supabase
        .from("magic_link_tokens")
        .select("used_at, expires_at")
        .eq("token_hash", tokenHash)
        .single();

      if (existingToken) {
        if (existingToken.used_at) {
          return NextResponse.json<ConfirmationResponse>(
            { success: false, message: "This link has already been used" },
            { status: 400 }
          );
        }
        if (new Date(existingToken.expires_at) < new Date()) {
          return NextResponse.json<ConfirmationResponse>(
            { success: false, message: "This link has expired" },
            { status: 400 }
          );
        }
      }

      return NextResponse.json<ConfirmationResponse>(
        { success: false, message: "Invalid confirmation link" },
        { status: 400 }
      );
    }

    const magicLinkToken = tokenData as MagicLinkToken;

    // Update lead status to CONFIRMED
    const confirmedAt = new Date().toISOString();
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .update({
        status: "CONFIRMED",
        confirmed_at: confirmedAt,
      })
      .eq("id", magicLinkToken.lead_id)
      .select()
      .single();

    if (leadError || !lead) {
      console.error("Error updating lead:", leadError);
      return NextResponse.json<ConfirmationResponse>(
        { success: false, message: "Failed to confirm submission" },
        { status: 500 }
      );
    }

    const confirmedLead = lead as Lead;

    return NextResponse.json<ConfirmationResponse>({
      success: true,
      message: "Confirmation successful",
      lead: {
        name: confirmedLead.name,
        companyName: confirmedLead.company_name,
        email: confirmedLead.email,
        linkedinUrl: confirmedLead.linkedin_url,
        document: {
          name: confirmedLead.document_name,
          size: confirmedLead.document_size,
          type: confirmedLead.document_type,
          lastModified: confirmedLead.document_last_modified,
        },
        status: confirmedLead.status,
        confirmedAt: confirmedLead.confirmed_at,
      },
    });
  } catch (error) {
    console.error("Unexpected error in GET /api/confirm:", error);
    return NextResponse.json<ConfirmationResponse>(
      { success: false, message: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
