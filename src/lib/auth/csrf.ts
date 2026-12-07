import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const CSRF_COOKIE_NAME = "nlbf_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";
const CSRF_TOKEN_BYTES = 32;

function getCsrfSecret(): string {
  const secret = process.env.CSRF_SECRET;
  if (!secret) {
    throw new Error("CSRF_SECRET is not configured.");
  }
  return secret;
}

export function createCsrfToken(): string {
  const nonce = randomBytes(CSRF_TOKEN_BYTES).toString("base64url");
  const signature = createHmac("sha256", getCsrfSecret())
    .update(nonce)
    .digest("base64url");
  return `${nonce}.${signature}`;
}

export function verifyCsrfToken(token: string): boolean {
  if (!token || token.length > 256) return false;

  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;

  const nonce = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  const signature = createHmac("sha256", getCsrfSecret())
    .update(nonce)
    .digest("base64url");

  try {
    const supplied = Buffer.from(suppliedSignature);
    const expected = Buffer.from(signature);
    return supplied.length === expected.length &&
      timingSafeEqual(supplied, expected);
  } catch {
    return false;
  }
}

export async function setCsrfCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
}

export async function validateCsrf(request: Request): Promise<boolean> {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return false;
  }

  return verifyCsrfToken(headerToken);
}
