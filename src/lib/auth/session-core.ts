import { isAllowedFirebaseIdentity } from "./authorization";
import type { AuthenticatedUser } from "./types";

export const SESSION_DURATION_MS = 14 * 24 * 60 * 60 * 1000;

export class AuthenticationError extends Error {
  constructor(
    public readonly code:
      | "missing_session"
      | "invalid_session"
      | "expired_session"
      | "revoked_session"
      | "admin_required",
  ) {
    super(code);
  }
}

export interface VerifiedFirebaseClaims {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  platformAdmin?: boolean;
  auth_time?: number;
  firebase?: { sign_in_provider?: string };
}

export interface FirebaseAuthSessionPort {
  verifyIdToken(
    idToken: string,
    checkRevoked: boolean,
  ): Promise<VerifiedFirebaseClaims>;
  createSessionCookie(
    idToken: string,
    options: { expiresIn: number },
  ): Promise<string>;
  verifySessionCookie(
    sessionCookie: string,
    checkRevoked: boolean,
  ): Promise<VerifiedFirebaseClaims>;
}

function getFirebaseAuthErrorCode(error: unknown): string | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }
  return null;
}

function mapTokenVerificationError(error: unknown): AuthenticationError | null {
  const code = getFirebaseAuthErrorCode(error);
  if (code === "auth/id-token-expired") {
    return new AuthenticationError("expired_session");
  }
  if (code === "auth/id-token-revoked") {
    return new AuthenticationError("revoked_session");
  }
  if (
    code === "auth/argument-error" ||
    code === "auth/invalid-id-token" ||
    code === "auth/user-disabled" ||
    code === "auth/user-not-found"
  ) {
    return new AuthenticationError("invalid_session");
  }
  return null;
}

function toAuthenticatedUser(
  claims: VerifiedFirebaseClaims,
): AuthenticatedUser {
  return {
    uid: claims.uid,
    email: claims.email ?? null,
    emailVerified: claims.email_verified === true,
    displayName: claims.name ?? null,
    photoURL: claims.picture ?? null,
    platformAdmin: claims.platformAdmin === true,
    claims: { platformAdmin: claims.platformAdmin === true },
  };
}

export async function createSessionWithAuth(
  auth: FirebaseAuthSessionPort,
  idToken: string,
  now: number = Date.now(),
): Promise<{ sessionCookie: string; user: AuthenticatedUser }> {
  let decoded: VerifiedFirebaseClaims;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch (error) {
    throw mapTokenVerificationError(error) ?? error;
  }
  if (
    !isAllowedFirebaseIdentity(
      decoded.firebase?.sign_in_provider,
      decoded.email_verified,
    )
  ) {
    throw new AuthenticationError("invalid_session");
  }

  const authTime = (decoded.auth_time ?? 0) * 1000;
  if (!authTime) {
    throw new AuthenticationError("invalid_session");
  }
  if (now - authTime > 5 * 60 * 1000) {
    throw new AuthenticationError("expired_session");
  }

  const sessionCookie = await auth.createSessionCookie(idToken, {
    expiresIn: SESSION_DURATION_MS,
  });
  const verified = await auth.verifySessionCookie(sessionCookie, true);

  return { sessionCookie, user: toAuthenticatedUser(verified) };
}

export async function getUserFromSession(
  auth: FirebaseAuthSessionPort,
  sessionCookie: string | null | undefined,
): Promise<AuthenticatedUser | null> {
  if (!sessionCookie) return null;

  try {
    const decoded = await auth.verifySessionCookie(sessionCookie, true);
    return toAuthenticatedUser(decoded);
  } catch {
    return null;
  }
}

export function requireAuthenticatedIdentity(
  user: AuthenticatedUser | null,
): AuthenticatedUser {
  if (!user) throw new AuthenticationError("missing_session");
  return user;
}

export function requirePlatformAdministrator(
  user: AuthenticatedUser,
): AuthenticatedUser {
  if (user.platformAdmin !== true) {
    throw new AuthenticationError("admin_required");
  }
  return user;
}
