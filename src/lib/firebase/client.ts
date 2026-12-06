"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import { getFirebaseClientConfig } from "./config";

export interface FirebaseClientServices {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

let services: FirebaseClientServices | undefined;

export function getFirebaseClient(): FirebaseClientServices {
  if (services) {
    return services;
  }

  const app = getApps().length ? getApp() : initializeApp(getFirebaseClientConfig());

  services = {
    app,
    auth: getAuth(app),
    firestore: getFirestore(app),
  };

  return services;
}

export function getFirebaseStorage(): FirebaseStorage {
  const { app } = getFirebaseClient();
  const storageBucket = app.options.storageBucket;

  if (!storageBucket) {
    throw new Error(
      "Firebase Storage is not configured. Set NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET and enable Firebase Storage on the Firebase Blaze plan before requesting Storage.",
    );
  }

  return getStorage(app);
}
