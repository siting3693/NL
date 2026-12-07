import assert from "node:assert/strict";
import test from "node:test";
import { isPlatformAdmin } from "../src/lib/auth/authorization";
import type { AuthenticatedUser } from "../src/lib/auth/types";

function user(platformAdmin: boolean): AuthenticatedUser {
  return {
    uid: "test-user",
    email: "test@example.com",
    emailVerified: true,
    displayName: "Test User",
    photoURL: null,
    platformAdmin,
    claims: platformAdmin ? { platformAdmin: true } : {},
  };
}

test("a normal authenticated user is not a platform administrator", () => {
  assert.equal(isPlatformAdmin(user(false)), false);
});

test("a verified platformAdmin claim grants administrator authorization", () => {
  assert.equal(isPlatformAdmin(user(true)), true);
});

test("client-style missing or null identity is denied", () => {
  assert.equal(isPlatformAdmin(null), false);
});
