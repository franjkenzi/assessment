# Lead Capture with Magic Link Confirmation

A Next.js application with a lead capture form that uses magic link email confirmation via Supabase.

## Features

- Lead capture form with validation (name, company, email, LinkedIn URL, document upload)
- Magic link email confirmation (15-minute expiration, single-use tokens)
- Supabase persistence with PostgreSQL
- Email deduplication (upsert on email)
- Secure token handling (SHA-256 hashed tokens in DB)
- Development mode with console-logged magic links when Resend is not configured

## Prerequisites

- Node.js 18+
- pnpm
- Supabase project

## Environment Variables

Create a `.env.local` file in the project root with the following variables:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Application URL (for magic link generation)
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Email Configuration (optional - if not set, magic links are logged to console)
RESEND_API_KEY=your-resend-api-key
RESEND_FROM_EMAIL=onboarding@resend.dev
```

### Getting Supabase Keys

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Settings** > **API**
4. Copy the **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
5. Copy the **service_role** key (under "Project API keys") → `SUPABASE_SERVICE_ROLE_KEY`

> **Security Note**: The `service_role` key bypasses Row Level Security and should NEVER be exposed to the client. It's only used in server-side API routes.

### Getting Resend API Key (Optional)

1. Create an account at [Resend](https://resend.com)
2. Go to **API Keys** and create a new key
3. Copy the key → `RESEND_API_KEY`

If Resend is not configured, the application will log magic links to the server console and display them in the UI for development/testing purposes.

## Database Schema

The application uses two tables in Supabase:

### `leads` Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| email | TEXT | Unique identifier for deduplication |
| name | TEXT | Lead's full name |
| company_name | TEXT | Company name |
| linkedin_url | TEXT | LinkedIn profile URL |
| document_name | TEXT | Uploaded document filename |
| document_size | INTEGER | Document size in bytes |
| document_type | TEXT | MIME type of document |
| document_last_modified | BIGINT | Document last modified timestamp |
| status | TEXT | 'PENDING' or 'CONFIRMED' |
| confirmed_at | TIMESTAMPTZ | When the lead was confirmed |
| created_at | TIMESTAMPTZ | Record creation time |
| updated_at | TIMESTAMPTZ | Record last update time |

### `magic_link_tokens` Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| lead_id | UUID | Foreign key to leads table |
| token_hash | TEXT | SHA-256 hash of the token |
| expires_at | TIMESTAMPTZ | Token expiration (15 minutes) |
| used_at | TIMESTAMPTZ | When token was consumed (null if unused) |
| created_at | TIMESTAMPTZ | Token creation time |

### Running the Migration

The database schema has been applied via the Supabase MCP. If you need to recreate it manually, run this SQL in the Supabase SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create leads table
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  linkedin_url TEXT NOT NULL,
  document_name TEXT NOT NULL,
  document_size INTEGER NOT NULL,
  document_type TEXT NOT NULL,
  document_last_modified BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED')),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create magic_link_tokens table
CREATE TABLE IF NOT EXISTS magic_link_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_magic_link_tokens_hash ON magic_link_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_magic_link_tokens_lead_id ON magic_link_tokens(lead_id);
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_leads_updated_at ON leads;
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

## Installation

```bash
# Install dependencies
pnpm install

# Add Supabase client (if not already installed)
pnpm add @supabase/supabase-js
```

## Running the Application

```bash
# Development mode
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

The application runs on [http://localhost:3000](http://localhost:3000).

## Testing the Flow

### 1. Submit the Form

1. Open [http://localhost:3000](http://localhost:3000)
2. Fill in all required fields:
   - Name
   - Company Name
   - Email
   - LinkedIn URL
   - Upload a document (PDF, DOC, or DOCX)
3. Click **Submit**

### 2. Check for Magic Link

**If Resend is configured:**
- Check your email inbox for the confirmation email
- Click the "Confirm Email" button in the email

**If Resend is NOT configured (Development Mode):**
- The magic link will be logged in the server console
- A "Development Mode" section will appear in the UI with the magic link
- Click "Open link" or copy the link to test

### 3. Confirm Your Submission

1. Click the magic link (or navigate to `/confirm?token=...`)
2. The page will show:
   - "Confirming your submission..." while validating
   - "Confirmation successful!" with your submitted data if successful
   - An error message if the token is invalid, expired, or already used

### 4. Verify in Supabase

Check your Supabase dashboard:
1. Go to **Table Editor** > **leads**
2. Verify the lead's `status` is `CONFIRMED`
3. Check `confirmed_at` is set

## Security Features

- **Hashed Tokens**: Tokens are hashed with SHA-256 before storage. The raw token is only sent via email.
- **Single-Use Tokens**: Atomic update ensures tokens can only be used once (race condition prevention).
- **Token Expiration**: Tokens expire after 15 minutes.
- **Server-Side Only**: Supabase service role key is only used in API routes, never exposed to client.
- **Deduplication**: Email is the unique identifier. Re-submissions update existing leads and invalidate old tokens.

## Project Structure

```
app/
├── api/
│   ├── confirm/
│   │   └── route.ts      # Token validation & lead confirmation
│   └── leads/
│       └── route.ts      # Lead submission & token generation
├── components/
│   ├── EmailPreview.tsx  # Dev mode magic link display
│   └── LeadCaptureForm.tsx # Main form component
├── confirm/
│   └── page.tsx          # Confirmation page
├── lib/
│   ├── email.ts          # Email service (Resend or console)
│   ├── supabase-server.ts # Server-side Supabase client
│   ├── tokens.ts         # Token generation & hashing
│   ├── types.ts          # TypeScript interfaces
│   └── validation.ts     # Zod schemas
└── page.tsx              # Home page with form
```

## API Endpoints

### POST /api/leads

Creates or updates a lead and sends a magic link email.

**Request Body:**
```json
{
  "name": "John Doe",
  "companyName": "Acme Inc.",
  "email": "john@example.com",
  "linkedinUrl": "https://linkedin.com/in/johndoe",
  "document": {
    "name": "resume.pdf",
    "size": 102400,
    "type": "application/pdf",
    "lastModified": 1704067200000
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Please check your email to confirm your submission",
  "devLink": "http://localhost:3000/confirm?token=..." // Only in dev mode
}
```

### GET /api/confirm?token=...

Validates and consumes a magic link token.

**Response (Success):**
```json
{
  "success": true,
  "message": "Confirmation successful",
  "lead": {
    "name": "John Doe",
    "companyName": "Acme Inc.",
    "email": "john@example.com",
    "linkedinUrl": "https://linkedin.com/in/johndoe",
    "document": {
      "name": "resume.pdf",
      "size": 102400,
      "type": "application/pdf",
      "lastModified": 1704067200000
    },
    "status": "CONFIRMED",
    "confirmedAt": "2024-01-01T12:00:00.000Z"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "message": "This link has already been used"
}
```
