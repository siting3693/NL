import { validateCsrf } from "@/lib/auth/csrf";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import {
  getOwnedBusiness,
  softDeleteOwnedBusiness,
  updateOwnedBusiness,
} from "@/lib/business/server";
import { createBusinessItemHandlers } from "@/lib/business/route-handlers";

const handlers = createBusinessItemHandlers({
  requireUser: requireAuthenticatedUser,
  validateCsrf,
  service: {
    get: getOwnedBusiness,
    update: updateOwnedBusiness,
    softDelete: softDeleteOwnedBusiness,
  },
});

export const GET = handlers.GET;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
