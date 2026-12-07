import { z } from "zod";
import { AuthenticationError } from "./session-core";
import type { AuthenticatedUser } from "./types";

const sessionSchema = z.object({
  idToken: z.string().min(1).max(8192),
});

function userResponse(user: AuthenticatedUser) {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    platformAdmin: user.platformAdmin,
  };
}

export function createSessionGetHandler(dependencies: {
  getAuthenticatedUser: () => Promise<AuthenticatedUser | null>;
}) {
  return async function GET() {
    const user = await dependencies.getAuthenticatedUser();
    if (!user) {
      return Response.json({ authenticated: false }, { status: 401 });
    }

    return Response.json({
      authenticated: true,
      user: userResponse(user),
    });
  };
}

export function createSessionPostHandler(dependencies: {
  validateCsrf: (request: Request) => Promise<boolean>;
  createSessionCookie: (
    idToken: string,
  ) => Promise<{ sessionCookie: string; user: AuthenticatedUser }>;
  setSessionCookie: (sessionCookie: string) => Promise<void>;
  persistUserProfile: (user: AuthenticatedUser) => Promise<void>;
}) {
  return async function POST(request: Request) {
    if (!(await dependencies.validateCsrf(request))) {
      return Response.json({ error: "Invalid CSRF token." }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const result = sessionSchema.safeParse(body);
    if (!result.success) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    try {
      const { sessionCookie, user } = await dependencies.createSessionCookie(
        result.data.idToken,
      );
      await dependencies.persistUserProfile(user);
      await dependencies.setSessionCookie(sessionCookie);

      return Response.json({
        authenticated: true,
        user: userResponse(user),
      });
    } catch (error) {
      if (error instanceof AuthenticationError) {
        const status = error.code === "expired_session" ? 440 : 401;
        return Response.json(
          { error: "The Firebase session is invalid or expired." },
          { status },
        );
      }

      console.error("Session creation failed.");
      return Response.json(
        { error: "Authentication service unavailable." },
        { status: 503 },
      );
    }
  };
}

export function createLogoutHandler(dependencies: {
  validateCsrf: (request: Request) => Promise<boolean>;
  clearSessionCookie: () => Promise<void>;
}) {
  return async function POST(request: Request) {
    if (!(await dependencies.validateCsrf(request))) {
      return Response.json({ error: "Invalid CSRF token." }, { status: 403 });
    }

    await dependencies.clearSessionCookie();
    return Response.json({ authenticated: false });
  };
}

export function createAdminStatusHandler(dependencies: {
  requirePlatformAdmin: () => Promise<AuthenticatedUser>;
}) {
  return async function GET() {
    try {
      await dependencies.requirePlatformAdmin();
      return Response.json({ authorized: true });
    } catch (error) {
      if (error instanceof AuthenticationError) {
        if (error.code === "missing_session") {
          return Response.json(
            { authorized: false, error: "Authentication required." },
            { status: 401 },
          );
        }
        return Response.json(
          { authorized: false, error: "Administrator access required." },
          { status: 403 },
        );
      }

      return Response.json(
        { authorized: false, error: "Authentication unavailable." },
        { status: 503 },
      );
    }
  };
}
