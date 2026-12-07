import { requirePlatformAdmin } from "@/lib/auth/server";
import { createAdminStatusHandler } from "@/lib/auth/route-handlers";

export const GET = createAdminStatusHandler({ requirePlatformAdmin });
