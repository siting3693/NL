import { z } from "zod";

const firebaseClientSchema = z.object({
  apiKey: z.string().min(1),
  authDomain: z.string().min(1),
  projectId: z.string().min(1),
  storageBucket: z.string().min(1),
  messagingSenderId: z.string().min(1),
  appId: z.string().min(1),
  measurementId: z.string().optional(),
});

export type FirebaseClientConfig = z.infer<typeof firebaseClientSchema>;

export function getFirebaseClientConfig(): FirebaseClientConfig {
  const result = firebaseClientSchema.safeParse({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
  });

  if (!result.success) {
    const missing = result.error.issues
      .map((issue) => {
        const fieldNames: Record<string, string> = {
          apiKey: "NEXT_PUBLIC_FIREBASE_API_KEY",
          authDomain: "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
          projectId: "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
          storageBucket: "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
          messagingSenderId: "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
          appId: "NEXT_PUBLIC_FIREBASE_APP_ID",
        };
        return fieldNames[issue.path[0]?.toString()] ?? issue.path.join(".");
      })
      .filter((value, index, values) => values.indexOf(value) === index);

    throw new Error(
      `Firebase client configuration is incomplete. Set: ${missing.join(", ")}. See .env.example.`,
    );
  }

  return result.data;
}
