import type { AuthenticatedUser } from "./types";

export function buildUserProfile(
  identity: AuthenticatedUser,
  exists: boolean,
  serverTimestamp: unknown,
): Record<string, unknown> {
  if (!identity.uid || identity.uid.length > 128) {
    throw new Error("Invalid authenticated identity.");
  }

  return {
    uid: identity.uid,
    displayName: identity.displayName?.slice(0, 200) ?? null,
    email: identity.email?.slice(0, 320) ?? null,
    photoURL: identity.photoURL?.slice(0, 2048) ?? null,
    lastSignInAt: serverTimestamp,
    updatedAt: serverTimestamp,
    ...(!exists ? { createdAt: serverTimestamp } : {}),
  };
}
