import "server-only";

import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { getFirebaseAdminApp } from "@/lib/firebase/admin";
import {
  AuthenticationError,
  createSessionWithAuth,
  getUserFromSession,
  requireAuthenticatedIdentity,
  requirePlatformAdministrator,
  SESSION_DURATION_MS,
} from "./session-core";
import {
  getClearedSessionCookieOptions,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "./session-cookies";
import { buildUserProfile } from "./profile";
import type { AuthenticatedUser } from "./types";

export { SESSION_COOKIE_NAME, SESSION_DURATION_MS, AuthenticationError };

export async function createSessionCookie(
  idToken: string,
): Promise<{ sessionCookie: string; user: AuthenticatedUser }> {
  const auth = getAuth(getFirebaseAdminApp());
  return createSessionWithAuth(auth, idToken);
}

export async function setSessionCookie(sessionCookie: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    SESSION_COOKIE_NAME,
    sessionCookie,
    getSessionCookieOptions(process.env.NODE_ENV === "production"),
  );
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    SESSION_COOKIE_NAME,
    "",
    getClearedSessionCookieOptions(process.env.NODE_ENV === "production"),
  );
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  const auth = getAuth(getFirebaseAdminApp());
  return getUserFromSession(auth, sessionCookie);
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  return requireAuthenticatedIdentity(await getAuthenticatedUser());
}

export async function requirePlatformAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();
  return requirePlatformAdministrator(user);
}

export async function persistUserProfile(
  identity: AuthenticatedUser,
): Promise<void> {
  const db = getFirestore(getFirebaseAdminApp());
  const profileRef = db.collection("users").doc(identity.uid);
  const existing = await profileRef.get();
  const now = FieldValue.serverTimestamp();
  await profileRef.set(buildUserProfile(identity, existing.exists, now), {
    merge: true,
  });
}
