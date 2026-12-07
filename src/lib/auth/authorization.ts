import type { AuthenticatedUser } from "./types";

export function isAllowedFirebaseIdentity(
  signInProvider: unknown,
  emailVerified: unknown,
): boolean {
  return signInProvider === "google.com" && emailVerified === true;
}

export function isPlatformAdmin(user: AuthenticatedUser | null): boolean {
  return user?.platformAdmin === true;
}
