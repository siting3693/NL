import "server-only";

import { cookies } from "next/headers";
import {
  createCsrfToken as signCsrfToken,
  requireCsrfSecret,
  verifyCsrfToken as verifySignedCsrfToken,
} from "./csrf-token";

export const CSRF_COOKIE_NAME = "nlbf_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

function getCsrfSecret(): string {
  return requireCsrfSecret(process.env.CSRF_SECRET);
}

export function createCsrfToken(): string {
  return signCsrfToken(getCsrfSecret());
}

export function verifyCsrfToken(token: string): boolean {
  try {
    return verifySignedCsrfToken(token, getCsrfSecret());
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
