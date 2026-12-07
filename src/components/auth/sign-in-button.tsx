"use client";

import { useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  type UserCredential,
} from "firebase/auth";
import { ArrowLeft, Globe } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Alert, Button, LoadingIndicator } from "@/components/ui";
import { getFirebaseClient } from "@/lib/firebase/client";

type SignInState = "idle" | "loading" | "redirecting";

function errorMessage(code?: string): string {
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Google Sign-In was cancelled. You can try again when ready.";
  }
  if (code === "auth/popup-blocked") {
    return "The sign-in popup was blocked. Allow popups or use the redirect sign-in option.";
  }
  if (code === "auth/network-request-failed") {
    return "A network connection is required. Check your connection and try again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This website domain is not authorised for Google Sign-In.";
  }
  return "Google Sign-In could not be completed. Please try again.";
}

async function exchangeSession(credential: UserCredential): Promise<void> {
  const idToken = await credential.user.getIdToken(true);
  const csrfResponse = await fetch("/api/auth/csrf", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!csrfResponse.ok) {
    throw new Error("csrf");
  }

  const csrf = (await csrfResponse.json()) as { token: string };
  const sessionResponse = await fetch("/api/auth/session", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "content-type": "application/json",
      "x-csrf-token": csrf.token,
    },
    body: JSON.stringify({ idToken }),
  });

  if (!sessionResponse.ok) {
    if (sessionResponse.status === 440) throw new Error("expired");
    throw new Error("session");
  }
}

export function SignInButton() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<SignInState>("idle");
  const [error, setError] = useState<string | null>(() => {
    if (searchParams.get("expired") === "1") {
      return "Your session has expired. Sign in again to continue.";
    }
    return null;
  });

  useEffect(() => {
    let active = true;
    void getRedirectResult(getFirebaseClient().auth)
      .then((credential) => {
        if (!active || !credential) return;
        setState("loading");
        void exchangeSession(credential)
          .then(() => router.replace("/account"))
          .catch(() => {
            if (active) {
              setError("The server could not establish a secure session.");
              setState("idle");
            }
          });
      })
      .catch((redirectError: unknown) => {
        if (!active) return;
        const code =
          typeof redirectError === "object" &&
          redirectError !== null &&
          "code" in redirectError
            ? String(redirectError.code)
            : undefined;
        setError(errorMessage(code));
        setState("idle");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignIn(useRedirect = false) {
    setError(null);
    setState(useRedirect ? "redirecting" : "loading");

    try {
      const { auth } = getFirebaseClient();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });

      if (useRedirect) {
        await signInWithRedirect(auth, provider);
        return;
      }

      try {
        const credential = await signInWithPopup(auth, provider);
        await exchangeSession(credential);
        router.replace("/account");
      } catch (popupError: unknown) {
        const code =
          typeof popupError === "object" &&
          popupError !== null &&
          "code" in popupError
            ? String(popupError.code)
            : undefined;

        if (
          code === "auth/popup-blocked" ||
          code === "auth/popup-blocked-by-browser"
        ) {
          setError(
            "The sign-in popup was blocked. Use redirect sign-in below.",
          );
          setState("idle");
          return;
        }
        if (popupError instanceof Error) {
          if (popupError.message === "expired") {
            setError("Sign in again with a recently authenticated Google account.");
          } else if (popupError.message === "csrf") {
            setError("A secure sign-in request could not be started.");
          } else if (popupError.message === "session") {
            setError("The server could not establish a secure session.");
          } else {
            setError(errorMessage(code));
          }
        } else {
          setError(errorMessage(code));
        }
        setState("idle");
      }
    } catch (configurationError) {
      setError(
        configurationError instanceof Error
          ? "Firebase configuration is incomplete or invalid."
          : "Google Sign-In could not be completed.",
      );
      setState("idle");
    }
  }

  const busy = state !== "idle";

  return (
    <div className="space-y-4">
      {error ? (
        <Alert variant="error" title="Sign-in not completed">
          {error}
        </Alert>
      ) : null}

      <Button
        type="button"
        size="lg"
        className="w-full"
        loading={state === "loading"}
        disabled={busy}
        startIcon={<Globe aria-hidden="true" className="size-5" />}
        onClick={() => void handleSignIn(false)}
      >
        Continue with Google
      </Button>

      {state === "idle" ? (
        <button
          type="button"
          className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-muted-foreground hover:bg-light-grey"
          onClick={() => void handleSignIn(true)}
        >
          Use redirect sign-in
        </button>
      ) : state === "redirecting" ? (
        <LoadingIndicator label="Opening Google Sign-In" />
      ) : null}

      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-muted-foreground hover:text-dark"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to main website
      </Link>
    </div>
  );
}
