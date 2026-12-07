import { NextResponse } from "next/server";
import {
  AuthenticationError,
  requirePlatformAdmin,
} from "@/lib/auth/server";

export async function GET() {
  try {
    await requirePlatformAdmin();
    return NextResponse.json({ authorized: true });
  } catch (error) {
    if (error instanceof AuthenticationError) {
      if (error.code === "missing_session") {
        return NextResponse.json(
          { authorized: false, error: "Authentication required." },
          { status: 401 },
        );
      }
      return NextResponse.json(
        { authorized: false, error: "Administrator access required." },
        { status: 403 },
      );
    }

    return NextResponse.json(
      { authorized: false, error: "Authentication unavailable." },
      { status: 503 },
    );
  }
}
