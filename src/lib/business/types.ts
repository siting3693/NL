import type {
  CreateBusinessInput,
  UpdateBusinessInput,
} from "./validation";

export type BusinessStatus = "active" | "deleted";

export type BusinessProfile = Omit<CreateBusinessInput, "slug">;

export interface BusinessView extends BusinessProfile {
  id: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export type { CreateBusinessInput, UpdateBusinessInput };
