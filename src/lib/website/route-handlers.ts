import { AuthenticationError } from "@/lib/auth/session-core";
import type { AuthenticatedUser } from "@/lib/auth/types";
import type {
  PublishedWebsiteResponse,
  WebsiteEditorData,
} from "./types";
import { WebsiteError } from "./service-core";
import { publishWebsiteSchema, type PublishWebsiteInput } from "./validation";

type RouteContext = { params: Promise<{ businessId: string }> };

type WebsiteService = {
  get: (user: AuthenticatedUser, businessId: string) => Promise<WebsiteEditorData>;
  publish: (
    user: AuthenticatedUser,
    businessId: string,
    input: PublishWebsiteInput,
  ) => Promise<PublishedWebsiteResponse>;
};

type Dependencies = {
  requireUser: () => Promise<AuthenticatedUser>;
  validateCsrf: (request: Request) => Promise<boolean>;
  service: WebsiteService;
};

function errorResponse(error: unknown): Response {
  if (error instanceof AuthenticationError) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }
  if (error instanceof WebsiteError) {
    if (error.code === "business_not_found") {
      return Response.json({ error: "Business not found." }, { status: 404 });
    }
    if (error.code === "business_deleted") {
      return Response.json(
        { error: "Deleted businesses cannot be changed." },
        { status: 409 },
      );
    }
    return Response.json(
      {
        error: "The published website changed. Reload the latest version.",
        code: "version_conflict",
      },
      { status: 409 },
    );
  }

  console.error("Website request failed.");
  return Response.json(
    { error: "Website service unavailable." },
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

export function createWebsiteHandlers(dependencies: Dependencies) {
  return {
    async GET(_request: Request, context: RouteContext) {
      try {
        const user = await dependencies.requireUser();
        const { businessId } = await context.params;
        const website = await dependencies.service.get(user, businessId);
        return Response.json(website);
      } catch (error) {
        return errorResponse(error);
      }
    },

    async POST(request: Request, context: RouteContext) {
      try {
        if (!(await dependencies.validateCsrf(request))) {
          return Response.json({ error: "Invalid CSRF token." }, { status: 403 });
        }

        const body = await parseBody(request);
        if (body instanceof Response) return body;

        const parsed = publishWebsiteSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json(
            { error: "Invalid website configuration." },
            { status: 400 },
          );
        }

        const user = await dependencies.requireUser();
        const { businessId } = await context.params;
        const publishedWebsite = await dependencies.service.publish(
          user,
          businessId,
          parsed.data,
        );
        return Response.json({ publishedWebsite });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}
