import type { AuthenticatedUser } from "./types";

export function isPlatformAdmin(user: AuthenticatedUser | null): boolean {
  return user?.platformAdmin === true;
}
