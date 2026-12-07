import "server-only";

import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { isAllowedFirebaseIdentity } from "./authorization";
import { getFirebaseAdminApp } from "@/lib/firebase/admin";
import type { AuthenticatedUser } from "./types";

export const SESSION_COOKIE_NAME = "nlbf_session";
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

export async function createSessionCookie(
  idToken: string,
): Promise<{ sessionCookie: string; user: AuthenticatedUser }> {
  const auth = getAuth(getFirebaseAdminApp());
  const decoded = await auth.verifyIdToken(idToken, true);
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

  const recentAuthenticationLimit = 5 * 60 * 1000;
  if (Date.now() - authTime > recentAuthenticationLimit) {
    throw new AuthenticationError("expired_session");
  }

  const sessionCookie = await auth.createSessionCookie(idToken, {
    expiresIn: SESSION_DURATION_MS,
  });

  const verified = await auth.verifySessionCookie(sessionCookie, true);
  const user: AuthenticatedUser = {
    uid: verified.uid,
    email: typeof verified.email === "string" ? verified.email : null,
    emailVerified: verified.email_verified === true,
    displayName:
      typeof verified.name === "string" ? verified.name : null,
    photoURL:
      typeof verified.picture === "string" ? verified.picture : null,
    platformAdmin: verified.platformAdmin === true,
    claims: verified,
  };

  return { sessionCookie, user };
}

export async function setSessionCookie(sessionCookie: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(Date.now() + SESSION_DURATION_MS),
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  try {
    const auth = getAuth(getFirebaseAdminApp());
    const decoded = await auth.verifySessionCookie(sessionCookie, true);
    return {
      uid: decoded.uid,
      email: typeof decoded.email === "string" ? decoded.email : null,
      emailVerified: decoded.email_verified === true,
      displayName:
        typeof decoded.name === "string" ? decoded.name : null,
      photoURL:
        typeof decoded.picture === "string" ? decoded.picture : null,
      platformAdmin: decoded.platformAdmin === true,
      claims: decoded,
    };
  } catch {
    return null;
  }
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) throw new AuthenticationError("missing_session");
  return user;
}

export async function requirePlatformAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();
  if (!user.platformAdmin) {
    throw new AuthenticationError("admin_required");
  }
  return user;
}

export async function persistUserProfile(
  identity: AuthenticatedUser,
): Promise<void> {
  if (!identity.uid || identity.uid.length > 128) {
    throw new Error("Invalid authenticated identity.");
  }

  const db = getFirestore(getFirebaseAdminApp());
  const profileRef = db.collection("users").doc(identity.uid);
  const existing = await profileRef.get();
  const now = FieldValue.serverTimestamp();
  await profileRef.set(
    {
      uid: identity.uid,
      displayName: identity.displayName?.slice(0, 200) ?? null,
      email: identity.email?.slice(0, 320) ?? null,
      photoURL: identity.photoURL?.slice(0, 2048) ?? null,
      lastSignInAt: now,
      updatedAt: now,
      ...(!existing.exists ? { createdAt: now } : {}),
    },
    { merge: true },
  );
}
