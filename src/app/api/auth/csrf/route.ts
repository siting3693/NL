import { NextResponse } from "next/server";
import { createCsrfToken, setCsrfCookie } from "@/lib/auth/csrf";

export async function GET() {
  try {
    const token = createCsrfToken();
    await setCsrfCookie(token);
    return NextResponse.json({ token });
  } catch {
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 503 },
    );
  }
}
