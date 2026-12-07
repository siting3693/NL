import { NextResponse } from "next/server";
import { z } from "zod";
import { validateCsrf } from "@/lib/auth/csrf";
import {
  AuthenticationError,
  createSessionCookie,
  getAuthenticatedUser,
  persistUserProfile,
  setSessionCookie,
} from "@/lib/auth/server";

const sessionSchema = z.object({
  idToken: z.string().min(1).max(8192),
});

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      platformAdmin: user.platformAdmin,
    },
  });
}

export async function POST(request: Request) {
  if (!(await validateCsrf(request))) {
    return NextResponse.json(
      { error: "Invalid CSRF token." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 },
    );
  }

  const result = sessionSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 },
    );
  }

  try {
    const { sessionCookie, user } =
      await createSessionCookie(result.data.idToken);
    await setSessionCookie(sessionCookie);

    await persistUserProfile(user);

    return NextResponse.json({
      authenticated: true,
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        platformAdmin: user.platformAdmin,
      },
    });
  } catch (error) {
    if (error instanceof AuthenticationError) {
      const status =
        error.code === "expired_session" ? 440 : 401;
      return NextResponse.json(
        { error: "The Firebase session is invalid or expired." },
        { status },
      );
    }

    console.error("Session creation failed.");
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 503 },
    );
  }
}
