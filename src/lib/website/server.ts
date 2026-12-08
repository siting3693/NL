import "server-only";

import { getFirestore } from "firebase-admin/firestore";
import { getFirebaseAdminApp } from "@/lib/firebase/admin";
import type { AuthenticatedUser } from "@/lib/auth/types";
import {
  getWebsiteForOwner as getWebsiteForOwnerRecord,
  publishWebsite as publishWebsiteRecord,
} from "./service-core";
import type { PublishWebsiteInput } from "./validation";

function getDb() {
  return getFirestore(getFirebaseAdminApp());
}

export function getOwnedWebsite(
  owner: AuthenticatedUser,
  businessId: string,
) {
  return getWebsiteForOwnerRecord(getDb(), owner.uid, businessId);
}

export function publishOwnedWebsite(
  owner: AuthenticatedUser,
  businessId: string,
  input: PublishWebsiteInput,
) {
  return publishWebsiteRecord(getDb(), owner.uid, businessId, input);
}
