import "server-only";

import { App, cert, getApps, initializeApp } from "firebase-admin/app";

function getAdminApp(): App {
  const existingApp = getApps()[0];
  if (existingApp) {
    return existingApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const credentialFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;

  if (credentialFile) {
    return initializeApp();
  }

  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }

  throw new Error(
    "Firebase Admin configuration is missing. Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY. See .env.example.",
  );
}

export function getFirebaseAdminApp(): App {
  return getAdminApp();
}
