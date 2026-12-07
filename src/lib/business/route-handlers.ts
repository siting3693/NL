import { z } from "zod";
import { AuthenticationError } from "@/lib/auth/session-core";
import type { AuthenticatedUser } from "@/lib/auth/types";
import {
  createBusinessSchema,
  idempotencyKeySchema,
  updateBusinessSchema,
} from "./validation";
import { BusinessError } from "./service-core";
import type { BusinessView } from "./types";

type BusinessService = {
  list: (user: AuthenticatedUser) => Promise<BusinessView[]>;
  get: (user: AuthenticatedUser, businessId: string) => Promise<BusinessView>;
  create: (
    user: AuthenticatedUser,
    input: z.infer<typeof createBusinessSchema>,
    idempotencyKey: string,
  ) => Promise<{ id: string; slug: string }>;
  update: (
    user: AuthenticatedUser,
    businessId: string,
    input: z.infer<typeof updateBusinessSchema>,
  ) => Promise<void>;
  softDelete: (user: AuthenticatedUser, businessId: string) => Promise<void>;
};

type CollectionDependencies = {
  requireUser: () => Promise<AuthenticatedUser>;
  validateCsrf: (request: Request) => Promise<boolean>;
  service: Pick<BusinessService, "list" | "create">;
};

type RouteContext = { params: Promise<{ businessId: string }> };
type ItemDependencies = {
  requireUser: () => Promise<AuthenticatedUser>;
  validateCsrf: (request: Request) => Promise<boolean>;
  service: Pick<BusinessService, "get" | "update" | "softDelete">;
};

function errorResponse(error: unknown): Response {
  if (error instanceof AuthenticationError) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }
  if (error instanceof BusinessError) {
    if (error.code === "business_not_found") {
      return Response.json({ error: "Business not found." }, { status: 404 });
    }
    if (error.code === "business_deleted") {
      return Response.json(
        { error: "Deleted businesses cannot be changed." },
        { status: 409 },
      );
    }
    if (error.code === "slug_taken") {
      return Response.json(
        { error: "That business URL is already reserved." },
        { status: 409 },
      );
    }
    return Response.json(
      { error: "The idempotency key was already used with different details." },
      { status: 409 },
    );
  }

  console.error("Business request failed.");
  return Response.json(
    { error: "Business service unavailable." },
    { status: 503 },
  );
}

async function parseBody(request: Request): Promise<unknown | Response> {
  try {
    return await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
}

export function createBusinessCollectionHandlers(
  dependencies: CollectionDependencies,
) {
  return {
    async GET() {
      try {
        const user = await dependencies.requireUser();
        return Response.json({ businesses: await dependencies.service.list(user) });
      } catch (error) {
        return errorResponse(error);
      }
    },

    async POST(request: Request) {
      if (!(await dependencies.validateCsrf(request))) {
        return Response.json({ error: "Invalid CSRF token." }, { status: 403 });
      }

      const body = await parseBody(request);
      if (body instanceof Response) return body;

      const parsed = createBusinessSchema.safeParse(body);
      const idempotencyKey = idempotencyKeySchema.safeParse(
        request.headers.get("idempotency-key"),
      );
      if (!parsed.success || !idempotencyKey.success) {
        return Response.json({ error: "Invalid business details." }, { status: 400 });
      }

      try {
        const user = await dependencies.requireUser();
        const business = await dependencies.service.create(
          user,
          parsed.data,
          idempotencyKey.data,
        );
        return Response.json({ business }, { status: 201 });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}

export function createBusinessItemHandlers(dependencies: ItemDependencies) {
  return {
    async GET(_request: Request, context: RouteContext) {
      try {
        const user = await dependencies.requireUser();
        const { businessId } = await context.params;
        const business = await dependencies.service.get(user, businessId);
        return Response.json({ business });
      } catch (error) {
        return errorResponse(error);
      }
    },

    async PATCH(request: Request, context: RouteContext) {
      if (!(await dependencies.validateCsrf(request))) {
        return Response.json({ error: "Invalid CSRF token." }, { status: 403 });
      }

      const body = await parseBody(request);
      if (body instanceof Response) return body;
      const parsed = updateBusinessSchema.safeParse(body);
      if (!parsed.success) {
        return Response.json({ error: "Invalid business details." }, { status: 400 });
      }

      try {
        const user = await dependencies.requireUser();
        const { businessId } = await context.params;
        await dependencies.service.update(user, businessId, parsed.data);
        return Response.json({ updated: true });
      } catch (error) {
        return errorResponse(error);
      }
    },

    async DELETE(request: Request, context: RouteContext) {
      if (!(await dependencies.validateCsrf(request))) {
        return Response.json({ error: "Invalid CSRF token." }, { status: 403 });
      }

      try {
        const user = await dependencies.requireUser();
        const { businessId } = await context.params;
        await dependencies.service.softDelete(user, businessId);
        return Response.json({ deleted: true });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}
