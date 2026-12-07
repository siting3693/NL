import { NextResponse } from "next/server";
import { validateCsrf } from "@/lib/auth/csrf";
import { clearSessionCookie } from "@/lib/auth/server";

export async function POST(request: Request) {
  if (!(await validateCsrf(request))) {
    return NextResponse.json(
      { error: "Invalid CSRF token." },
      { status: 403 },
    );
  }

  await clearSessionCookie();
  return NextResponse.json({ authenticated: false });
}
