export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
  platformAdmin: boolean;
  claims: Readonly<Record<string, unknown>>;
}
