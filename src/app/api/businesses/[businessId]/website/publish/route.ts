import { validateCsrf } from "@/lib/auth/csrf";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import {
  getOwnedWebsite,
  publishOwnedWebsite,
} from "@/lib/website/server";
import { createWebsiteHandlers } from "@/lib/website/route-handlers";

const handlers = createWebsiteHandlers({
  requireUser: requireAuthenticatedUser,
  validateCsrf,
  service: {
    get: getOwnedWebsite,
    publish: publishOwnedWebsite,
  },
});

export const POST = handlers.POST;
