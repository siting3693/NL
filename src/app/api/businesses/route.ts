import { validateCsrf } from "@/lib/auth/csrf";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import {
  createOwnedBusiness,
  listOwnedBusinesses,
} from "@/lib/business/server";
import { createBusinessCollectionHandlers } from "@/lib/business/route-handlers";

const handlers = createBusinessCollectionHandlers({
  requireUser: requireAuthenticatedUser,
  validateCsrf,
  service: {
    list: listOwnedBusinesses,
    create: createOwnedBusiness,
  },
});

export const GET = handlers.GET;
export const POST = handlers.POST;
