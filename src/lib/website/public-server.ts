import "server-only";

import { cache } from "react";
import { getFirestore } from "firebase-admin/firestore";
import { getFirebaseAdminApp } from "@/lib/firebase/admin";
import { getPublishedWebsiteForSlug } from "./service-core";

function getDb() {
  return getFirestore(getFirebaseAdminApp());
}

export const getPublicWebsiteForSlug = cache((slug: string) =>
  getPublishedWebsiteForSlug(getDb(), slug),
);
