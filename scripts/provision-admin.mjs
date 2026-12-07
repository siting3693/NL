import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function readArgs() {
  const uid = process.argv[2]?.trim();
  if (!uid) {
    throw new Error("Usage: npm run admin:provision -- <firebase-uid>");
  }
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) {
    throw new Error("The target Firebase UID is invalid.");
  }
  return uid;
}

function getAdminApp() {
  if (getApps().length) return getApps()[0];

  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (credentialsPath) return initializeApp();

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Firebase Admin credentials are missing. Configure GOOGLE_APPLICATION_CREDENTIALS or the explicit service-account variables.",
    );
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

try {
  const uid = readArgs();
  const auth = getAuth(getAdminApp());
  const user = await auth.getUser(uid);
  const existingClaims =
    user.customClaims && typeof user.customClaims === "object"
      ? user.customClaims
      : {};

  await auth.setCustomUserClaims(uid, {
    ...existingClaims,
    platformAdmin: true,
  });

  console.log(`Platform administrator claim assigned to verified UID ${uid}.`);
  console.log(
    "The user must sign in again or refresh/recreate the session so updated claims are included.",
  );
} catch (error) {
  const message =
    error instanceof Error ? error.message : "Administrator provisioning failed.";
  console.error(`Provisioning failed: ${message}`);
  process.exitCode = 1;
}
