"use client";

import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Alert, Badge, Button, Card, Container, LoadingIndicator } from "@/components/ui";
import { getFirebaseClient } from "@/lib/firebase/client";
import type { AuthenticatedUser } from "@/lib/auth/types";

export function AccountPanel({ user }: { user: AuthenticatedUser }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    setLoading(true);
    setError(null);
    try {
      const csrfResponse = await fetch("/api/auth/csrf", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!csrfResponse.ok) throw new Error("csrf");
      const csrf = (await csrfResponse.json()) as { token: string };

      const logoutResponse = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "x-csrf-token": csrf.token },
      });
      if (!logoutResponse.ok) throw new Error("logout");

      await signOut(getFirebaseClient().auth);
      router.replace("/");
      router.refresh();
    } catch {
      setError("Sign-out could not be completed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background py-10">
      <Container className="max-w-3xl">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge variant="success">Authenticated</Badge>
              <h1 className="mt-4 font-heading text-page-heading font-bold text-dark">
                Account
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Signed in through Google
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              loading={loading}
              startIcon={<LogOut aria-hidden="true" className="size-4" />}
              onClick={() => void handleLogout()}
            >
              Sign out
            </Button>
          </div>

          {error ? (
            <Alert variant="error" title="Sign-out failed" className="mt-5">
              {error}
            </Alert>
          ) : null}

          <dl className="mt-6 grid gap-4 rounded-xl border border-border bg-surface p-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Name</dt>
              <dd className="mt-1 text-sm text-dark">{user.displayName ?? "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Email</dt>
              <dd className="mt-1 break-all text-sm text-dark">{user.email ?? "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">User ID</dt>
              <dd className="mt-1 break-all font-mono text-xs text-dark">{user.uid}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Access</dt>
              <dd className="mt-1 text-sm text-dark">
                {user.platformAdmin ? "Platform administrator" : "Standard authenticated user"}
              </dd>
            </div>
          </dl>

          <Link
            href="/account/businesses"
            className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-light-grey"
          >
            Manage businesses
          </Link>

          {loading ? <LoadingIndicator label="Signing out" className="mt-5" /> : null}
        </Card>
      </Container>
    </main>
  );
}
