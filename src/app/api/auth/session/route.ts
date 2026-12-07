import { validateCsrf } from "@/lib/auth/csrf";
import {
  createSessionCookie,
  getAuthenticatedUser,
  persistUserProfile,
  setSessionCookie,
} from "@/lib/auth/server";
import {
  createSessionGetHandler,
  createSessionPostHandler,
} from "@/lib/auth/route-handlers";

export const GET = createSessionGetHandler({ getAuthenticatedUser });
export const POST = createSessionPostHandler({
  validateCsrf,
  createSessionCookie,
  setSessionCookie,
  persistUserProfile,
});
