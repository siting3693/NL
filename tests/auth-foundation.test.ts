import assert from "node:assert/strict";
import test from "node:test";
import {
  isAllowedFirebaseIdentity,
  isPlatformAdmin,
} from "../src/lib/auth/authorization";
import {
  isValidCsrfRequest,
  createCsrfToken,
  requireCsrfSecret,
  verifyCsrfToken,
} from "../src/lib/auth/csrf-token";
import {
  createSessionWithAuth,
  AuthenticationError,
  getUserFromSession,
  requireAuthenticatedIdentity,
  requirePlatformAdministrator,
  SESSION_DURATION_MS,
  type FirebaseAuthSessionPort,
  type VerifiedFirebaseClaims,
} from "../src/lib/auth/session-core";
import { buildUserProfile } from "../src/lib/auth/profile";
import {
  createAdminStatusHandler,
  createLogoutHandler,
  createSessionPostHandler,
} from "../src/lib/auth/route-handlers";
import {
  getClearedSessionCookieOptions,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "../src/lib/auth/session-cookies";
import { withPlatformAdminClaim } from "../scripts/admin-claims.mjs";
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

function claims(
  overrides: Partial<VerifiedFirebaseClaims> = {},
): VerifiedFirebaseClaims {
  return {
    uid: "verified-uid",
    email: "verified@example.com",
    email_verified: true,
    name: "Verified User",
    auth_time: 1_000,
    firebase: { sign_in_provider: "google.com" },
    ...overrides,
  };
}

function fakeAuth(
  idTokenClaims: VerifiedFirebaseClaims = claims(),
  sessionClaims: VerifiedFirebaseClaims = claims(),
  onCall: {
    verifyIdToken?: (checkRevoked: boolean) => void;
    createSessionCookie?: (expiresIn: number) => void;
    verifySessionCookie?: (cookie: string, checkRevoked: boolean) => void;
  } = {},
): FirebaseAuthSessionPort {
  return {
    async verifyIdToken(_token, checkRevoked) {
      onCall.verifyIdToken?.(checkRevoked);
      return idTokenClaims;
    },
    async createSessionCookie(_token, options) {
      onCall.createSessionCookie?.(options.expiresIn);
      return "mock-session-cookie";
    },
    async verifySessionCookie(cookie, checkRevoked) {
      onCall.verifySessionCookie?.(cookie, checkRevoked);
      return sessionClaims;
    },
  };
}

async function responseJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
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

test("Google identity with verified email is accepted", () => {
  assert.equal(isAllowedFirebaseIdentity("google.com", true), true);
});

test("non-Google providers are rejected even with verified email", () => {
  assert.equal(isAllowedFirebaseIdentity("password", true), false);
  assert.equal(isAllowedFirebaseIdentity("facebook.com", true), false);
});

test("Google identity with unverified email is rejected", () => {
  assert.equal(isAllowedFirebaseIdentity("google.com", false), false);
});

test("CSRF secret must be present and at least 32 bytes", () => {
  assert.throws(() => requireCsrfSecret(undefined));
  assert.throws(() => requireCsrfSecret("short"));
  assert.equal(requireCsrfSecret("a".repeat(32)), "a".repeat(32));
});

test("CSRF tokens verify only with their matching signing secret", () => {
  const secret = "test-key-".repeat(4);
  const token = createCsrfToken(secret);

  assert.equal(verifyCsrfToken(token, secret), true);
  assert.equal(verifyCsrfToken(`${token}x`, secret), false);
  assert.equal(verifyCsrfToken(token, "b".repeat(32)), false);
});

test("CSRF request validation rejects missing, mismatched, and invalid tokens", () => {
  const secret = "local-test-secret-".repeat(2);
  const token = createCsrfToken(secret);

  assert.equal(isValidCsrfRequest(undefined, token, secret), false);
  assert.equal(isValidCsrfRequest(token, undefined, secret), false);
  assert.equal(isValidCsrfRequest(token, `${token}x`, secret), false);
  assert.equal(isValidCsrfRequest("invalid.signature", "invalid.signature", secret), false);
  assert.equal(isValidCsrfRequest(token, token, secret), true);
});

test("session creation rejects invalid Firebase ID tokens", async () => {
  const auth = fakeAuth();
  auth.verifyIdToken = async () => {
    throw Object.assign(new Error("invalid token"), {
      code: "auth/invalid-id-token",
    });
  };

  await assert.rejects(
    createSessionWithAuth(auth, "bad-token"),
    (error: unknown) =>
      error instanceof AuthenticationError && error.code === "invalid_session",
  );
});

test("expired and revoked ID tokens map to authentication failures", async () => {
  for (const [code, expected] of [
    ["auth/id-token-expired", "expired_session"],
    ["auth/id-token-revoked", "revoked_session"],
  ] as const) {
    const auth = fakeAuth();
    auth.verifyIdToken = async () => {
      throw Object.assign(new Error("token rejected"), { code });
    };
    await assert.rejects(
      createSessionWithAuth(auth, "rejected-token"),
      (error: unknown) =>
        error instanceof AuthenticationError && error.code === expected,
    );
  }
});

test("session creation rejects non-Google and unverified identities", async () => {
  await assert.rejects(
    createSessionWithAuth(
      fakeAuth(claims({ firebase: { sign_in_provider: "password" } })),
      "valid-token",
    ),
    AuthenticationError,
  );
  await assert.rejects(
    createSessionWithAuth(
      fakeAuth(claims({ email_verified: false })),
      "valid-token",
    ),
    AuthenticationError,
  );
});

test("session creation enforces recent sign-in and creates a 14-day session", async () => {
  let tokenRevocationChecked = false;
  let sessionDuration = 0;
  let sessionRevocationChecked = false;
  const now = 1_000_000;
  const auth = fakeAuth(
    claims({ auth_time: now / 1000 }),
    claims({ platformAdmin: true }),
    {
      verifyIdToken: (check) => {
        tokenRevocationChecked = check;
      },
      createSessionCookie: (duration) => {
        sessionDuration = duration;
      },
      verifySessionCookie: (_cookie, check) => {
        sessionRevocationChecked = check;
      },
    },
  );

  const result = await createSessionWithAuth(auth, "valid-token", now);
  assert.equal(tokenRevocationChecked, true);
  assert.equal(sessionRevocationChecked, true);
  assert.equal(sessionDuration, SESSION_DURATION_MS);
  assert.equal(result.user.uid, "verified-uid");
  assert.equal(result.user.platformAdmin, true);

  const clientClaimDoesNotOverrideSessionClaim = await createSessionWithAuth(
    fakeAuth(
      claims({ platformAdmin: true }),
      claims({ platformAdmin: false }),
    ),
    "valid-token",
    now,
  );
  assert.equal(clientClaimDoesNotOverrideSessionClaim.user.platformAdmin, false);

  await assert.rejects(
    createSessionWithAuth(
      fakeAuth(claims({ auth_time: (now - 301_000) / 1000 })),
      "old-token",
      now,
    ),
    (error: unknown) =>
      error instanceof AuthenticationError && error.code === "expired_session",
  );
});

test("session cookie is secure and has explicit clearing attributes", () => {
  const now = 1_000;
  const options = getSessionCookieOptions(true, now);
  const cleared = getClearedSessionCookieOptions(true);

  assert.equal(SESSION_COOKIE_NAME, "nlbf_session");
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, "lax");
  assert.equal(options.path, "/");
  assert.equal(options.maxAge, 14 * 24 * 60 * 60);
  assert.equal(options.expires.getTime(), now + SESSION_DURATION_MS);
  assert.equal(cleared.maxAge, 0);
  assert.equal(cleared.expires.getTime(), 0);
  assert.equal(cleared.httpOnly, true);
});

test("session verification rejects missing, invalid, expired, and revoked cookies", async () => {
  let verifyCalls = 0;
  const auth = fakeAuth(claims(), claims(), {
    verifySessionCookie: (_cookie, checkRevoked) => {
      verifyCalls += 1;
      assert.equal(checkRevoked, true);
    },
  });

  assert.equal(await getUserFromSession(auth, null), null);
  assert.equal(verifyCalls, 0);
  const valid = await getUserFromSession(auth, "session-cookie");
  assert.equal(valid?.uid, "verified-uid");
  assert.equal(verifyCalls, 1);

  for (const code of [
    "auth/invalid-session-cookie",
    "auth/session-cookie-expired",
    "auth/session-cookie-revoked",
  ]) {
    const rejectedAuth: FirebaseAuthSessionPort = {
      ...fakeAuth(),
      async verifySessionCookie(_cookie, checkRevoked) {
        assert.equal(checkRevoked, true);
        throw Object.assign(new Error("session rejected"), { code });
      },
    };
    assert.equal(await getUserFromSession(rejectedAuth, "rejected-cookie"), null);
  }
});

test("unauthenticated and non-admin identities are denied by authorization guards", () => {
  assert.throws(
    () => requireAuthenticatedIdentity(null),
    (error: unknown) =>
      error instanceof AuthenticationError && error.code === "missing_session",
  );
  assert.throws(
    () => requirePlatformAdministrator(user(false)),
    (error: unknown) =>
      error instanceof AuthenticationError && error.code === "admin_required",
  );
  assert.equal(requirePlatformAdministrator(user(true)).platformAdmin, true);
});

test("session route rejects missing CSRF before attempting token verification", async () => {
  let tokenChecks = 0;
  const post = createSessionPostHandler({
    validateCsrf: async () => false,
    createSessionCookie: async () => {
      tokenChecks += 1;
      return { sessionCookie: "unused", user: user(false) };
    },
    setSessionCookie: async () => {},
    persistUserProfile: async () => {},
  });
  const response = await post(
    new Request("https://example.test/api/auth/session", {
      method: "POST",
      body: JSON.stringify({ idToken: "token" }),
    }),
  );

  assert.equal(response.status, 403);
  assert.equal(tokenChecks, 0);
});

test("session route rejects invalid Firebase credentials with 401", async () => {
  const post = createSessionPostHandler({
    validateCsrf: async () => true,
    createSessionCookie: async () => {
      throw new AuthenticationError("invalid_session");
    },
    setSessionCookie: async () => {},
    persistUserProfile: async () => {},
  });
  const response = await post(
    new Request("https://example.test/api/auth/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: "invalid-token" }),
    }),
  );

  assert.equal(response.status, 401);
});

test("session route ignores client UIDs and roles, using verified identity", async () => {
  let receivedIdToken = "";
  let persistedUid = "";
  const trusted = user(false);
  const post = createSessionPostHandler({
    validateCsrf: async () => true,
    createSessionCookie: async (idToken) => {
      receivedIdToken = idToken;
      return { sessionCookie: "session-cookie", user: trusted };
    },
    setSessionCookie: async () => {},
    persistUserProfile: async (identity) => {
      persistedUid = identity.uid;
    },
  });
  const response = await post(
    new Request("https://example.test/api/auth/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        idToken: "signed-token",
        uid: "attacker-uid",
        role: "platformAdmin",
        platformAdmin: true,
      }),
    }),
  );
  const body = await responseJson(response);
  const responseUser = body.user as Record<string, unknown>;

  assert.equal(response.status, 200);
  assert.equal(receivedIdToken, "signed-token");
  assert.equal(persistedUid, trusted.uid);
  assert.equal(responseUser.uid, trusted.uid);
  assert.equal(responseUser.platformAdmin, false);
});

test("session cookie is not set if trusted profile persistence fails", async () => {
  let cookieWrites = 0;
  const post = createSessionPostHandler({
    validateCsrf: async () => true,
    createSessionCookie: async () => ({
      sessionCookie: "session-cookie",
      user: user(false),
    }),
    setSessionCookie: async () => {
      cookieWrites += 1;
    },
    persistUserProfile: async () => {
      throw new Error("Firestore unavailable");
    },
  });
  const response = await post(
    new Request("https://example.test/api/auth/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: "signed-token" }),
    }),
  );

  assert.equal(response.status, 503);
  assert.equal(cookieWrites, 0);
});

test("logout clears only the application session and rejects missing CSRF", async () => {
  let clearCalls = 0;
  const post = createLogoutHandler({
    validateCsrf: async () => true,
    clearSessionCookie: async () => {
      clearCalls += 1;
    },
  });
  const response = await post(new Request("https://example.test/logout", { method: "POST" }));

  assert.equal(response.status, 200);
  assert.equal((await responseJson(response)).authenticated, false);
  assert.equal(clearCalls, 1);

  const rejected = createLogoutHandler({
    validateCsrf: async () => false,
    clearSessionCookie: async () => {
      clearCalls += 1;
    },
  });
  assert.equal(
    (await rejected(new Request("https://example.test/logout", { method: "POST" }))).status,
    403,
  );
  assert.equal(clearCalls, 1);
});

test("administrator route returns 401, 403, and 200 for the respective guards", async () => {
  const unauthenticated = createAdminStatusHandler({
    requirePlatformAdmin: async () => {
      throw new AuthenticationError("missing_session");
    },
  });
  const normalUser = createAdminStatusHandler({
    requirePlatformAdmin: async () => {
      throw new AuthenticationError("admin_required");
    },
  });
  const adminUser = createAdminStatusHandler({
    requirePlatformAdmin: async () => user(true),
  });

  assert.equal((await unauthenticated()).status, 401);
  assert.equal((await normalUser()).status, 403);
  assert.equal((await adminUser()).status, 200);
});

test("profile data comes from trusted identity and contains no privilege fields", () => {
  const profile = buildUserProfile(user(false), true, "server-time");

  assert.equal(profile.uid, "test-user");
  assert.equal(profile.email, "test@example.com");
  assert.equal("platformAdmin" in profile, false);
  assert.equal("role" in profile, false);
  assert.equal("createdAt" in profile, false);
});

test("administrator provisioning preserves unrelated existing claims", () => {
  const claimsWithAdmin = withPlatformAdminClaim({
    supportAgent: true,
    region: "north",
  });

  assert.deepEqual(claimsWithAdmin, {
    supportAgent: true,
    region: "north",
    platformAdmin: true,
  });
});
