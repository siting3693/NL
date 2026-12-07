import { validateCsrf } from "@/lib/auth/csrf";
import { clearSessionCookie } from "@/lib/auth/server";
import { createLogoutHandler } from "@/lib/auth/route-handlers";

export const POST = createLogoutHandler({
  validateCsrf,
  clearSessionCookie,
});
