import { SESSION_DURATION_MS } from "./session-core";

export const SESSION_COOKIE_NAME = "nlbf_session";

export function getSessionCookieOptions(
  isProduction: boolean,
  now: number = Date.now(),
) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    expires: new Date(now + SESSION_DURATION_MS),
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  };
}

export function getClearedSessionCookieOptions(isProduction: boolean) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  };
}
