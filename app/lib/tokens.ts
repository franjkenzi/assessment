import { createHash, randomBytes } from "crypto";

/**
 * Generates a cryptographically secure random token.
 * The token is URL-safe base64 encoded.
 */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Hashes a token using SHA-256.
 * We store the hash in the database, never the raw token.
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Returns the expiration timestamp (15 minutes from now).
 */
export function getTokenExpiration(): Date {
  const expiration = new Date();
  expiration.setMinutes(expiration.getMinutes() + 15);
  return expiration;
}
