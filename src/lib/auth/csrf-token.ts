import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const CSRF_TOKEN_BYTES = 32;

export function requireCsrfSecret(secret: string | undefined): string {
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("CSRF_SECRET must contain at least 32 bytes of random data.");
  }
  return secret;
}

export function createCsrfToken(secret: string): string {
  const nonce = randomBytes(CSRF_TOKEN_BYTES).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(nonce)
    .digest("base64url");
  return `${nonce}.${signature}`;
}

export function verifyCsrfToken(token: string, secret: string): boolean {
  if (!token || token.length > 256) return false;

  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;

  const nonce = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  const signature = createHmac("sha256", secret)
    .update(nonce)
    .digest("base64url");
  const supplied = Buffer.from(suppliedSignature);
  const expected = Buffer.from(signature);

  return supplied.length === expected.length &&
    timingSafeEqual(supplied, expected);
}

export function isValidCsrfRequest(
  cookieToken: string | null | undefined,
  headerToken: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return false;
  }

  try {
    return verifyCsrfToken(headerToken, requireCsrfSecret(secret));
  } catch {
    return false;
  }
}
