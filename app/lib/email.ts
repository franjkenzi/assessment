interface SendConfirmationEmailParams {
  to: string;
  name: string;
  companyName: string;
  linkedinUrl: string;
  document: {
    name: string;
    size: number;
    type: string;
    lastModified: number;
  };
  confirmationLink: string;
}

interface EmailResult {
  success: boolean;
  devLink?: string;
  error?: string;
}

/**
 * Sends a confirmation email with the magic link.
 * Uses Resend if configured, otherwise logs to console and returns a dev link.
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export async function sendConfirmationEmail({
  to,
  name,
  companyName,
  linkedinUrl,
  document,
  confirmationLink,
}: SendConfirmationEmailParams): Promise<EmailResult> {
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "noreply@codsmith.com";

  // If Resend is not configured, log the link and return it for dev purposes
  if (!resendApiKey) {
    console.log("\n========================================");
    console.log("📧 DEVELOPMENT MODE - Email not sent");
    console.log("========================================");
    console.log(`To: ${to}`);
    console.log(`Name: ${name}`);
    console.log(`Company: ${companyName}`);
    console.log(`LinkedIn: ${linkedinUrl}`);
    console.log(`Document: ${document.name} (${formatFileSize(document.size)})`);
    console.log(`\n🔗 Magic Link:\n${confirmationLink}`);
    console.log("========================================\n");

    return {
      success: true,
      devLink: confirmationLink,
    };
  }

  // Send email using Resend
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [to],
        subject: "Confirm your submission",
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background-color: #f8fafc;">
              <div style="background-color: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                <div style="text-align: center; margin-bottom: 32px;">
                  <div style="width: 56px; height: 56px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 16px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                    </svg>
                  </div>
                  <h1 style="color: #0f172a; font-size: 24px; margin: 0;">Confirm Your Submission</h1>
                </div>
                
                <p style="color: #475569; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                  Hi ${name},
                </p>
                
                <p style="color: #475569; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                  Thank you for your submission. Please click the button below to confirm your email address. This link will expire in 15 minutes.
                </p>

                <div style="background-color: #f8fafc; border-radius: 12px; padding: 24px; margin-bottom: 32px; border: 1px solid #e2e8f0;">
                  <h2 style="color: #0f172a; font-size: 18px; font-weight: 600; margin: 0 0 16px 0;">Your Submission Details</h2>
                  
                  <div style="margin-bottom: 12px;">
                    <span style="color: #64748b; font-size: 14px; font-weight: 500;">Name:</span>
                    <span style="color: #0f172a; font-size: 14px; margin-left: 8px;">${name}</span>
                  </div>
                  
                  <div style="margin-bottom: 12px;">
                    <span style="color: #64748b; font-size: 14px; font-weight: 500;">Company:</span>
                    <span style="color: #0f172a; font-size: 14px; margin-left: 8px;">${companyName}</span>
                  </div>
                  
                  <div style="margin-bottom: 12px;">
                    <span style="color: #64748b; font-size: 14px; font-weight: 500;">Email:</span>
                    <span style="color: #0f172a; font-size: 14px; margin-left: 8px;">${to}</span>
                  </div>
                  
                  <div style="margin-bottom: 12px;">
                    <span style="color: #64748b; font-size: 14px; font-weight: 500;">LinkedIn:</span>
                    <a href="${linkedinUrl}" style="color: #6366f1; font-size: 14px; margin-left: 8px; text-decoration: none;">${linkedinUrl}</a>
                  </div>
                  
                  <div>
                    <span style="color: #64748b; font-size: 14px; font-weight: 500;">Document:</span>
                    <span style="color: #0f172a; font-size: 14px; margin-left: 8px;">${document.name} (${formatFileSize(document.size)})</span>
                  </div>
                </div>
                
                <div style="text-align: center; margin-bottom: 32px;">
                  <a href="${confirmationLink}" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; text-decoration: none; padding: 14px 32px; border-radius: 12px; font-weight: 600; font-size: 16px;">
                    Confirm Email
                  </a>
                </div>
                
                <p style="color: #94a3b8; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">
                  If the button doesn't work, copy and paste this link into your browser:
                </p>
                
                <p style="color: #6366f1; font-size: 14px; word-break: break-all; background-color: #f1f5f9; padding: 12px; border-radius: 8px; margin-bottom: 32px;">
                  ${confirmationLink}
                </p>
                
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
                
                <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0;">
                  If you didn't request this email, you can safely ignore it.
                </p>
              </div>
            </body>
          </html>
        `,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Resend API error:", errorData);
      
      // If it's a domain verification error (403), fall back to dev mode
      // This happens on free Resend accounts that haven't verified a domain
      if (response.status === 403) {
        console.log("\n========================================");
        console.log("📧 RESEND DOMAIN NOT VERIFIED - Falling back to dev mode");
        console.log("========================================");
        console.log(`To: ${to}`);
        console.log(`Name: ${name}`);
        console.log(`Company: ${companyName}`);
        console.log(`LinkedIn: ${linkedinUrl}`);
        console.log(`Document: ${document.name} (${formatFileSize(document.size)})`);
        console.log(`\n🔗 Magic Link:\n${confirmationLink}`);
        console.log("\n💡 To send real emails, verify a domain at resend.com/domains");
        console.log("========================================\n");

        return {
          success: true,
          devLink: confirmationLink,
        };
      }
      
      return {
        success: false,
        error: errorData.message || "Failed to send email",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to send email:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
