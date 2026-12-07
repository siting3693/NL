import "server-only";

import { getFirestore } from "firebase-admin/firestore";
import { getFirebaseAdminApp } from "@/lib/firebase/admin";
import type { AuthenticatedUser } from "@/lib/auth/types";
import {
  createBusiness as createBusinessRecord,
  getBusiness as getBusinessRecord,
  listBusinesses as listBusinessRecords,
  softDeleteBusiness as softDeleteBusinessRecord,
  updateBusiness as updateBusinessRecord,
} from "./service-core";
import type {
  CreateBusinessInput,
  UpdateBusinessInput,
} from "./types";

function getDb() {
  return getFirestore(getFirebaseAdminApp());
}

export function listOwnedBusinesses(owner: AuthenticatedUser) {
  return listBusinessRecords(getDb(), owner.uid);
}

export function getOwnedBusiness(
  owner: AuthenticatedUser,
  businessId: string,
) {
  return getBusinessRecord(getDb(), owner.uid, businessId);
}

export function createOwnedBusiness(
  owner: AuthenticatedUser,
  input: CreateBusinessInput,
  idempotencyKey: string,
) {
  return createBusinessRecord(getDb(), owner, input, idempotencyKey);
}

export function updateOwnedBusiness(
  owner: AuthenticatedUser,
  businessId: string,
  input: UpdateBusinessInput,
) {
  return updateBusinessRecord(getDb(), owner.uid, businessId, input);
}

export function softDeleteOwnedBusiness(
  owner: AuthenticatedUser,
  businessId: string,
) {
  return softDeleteBusinessRecord(getDb(), owner.uid, businessId);
}
