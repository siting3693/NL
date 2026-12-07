import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { SignInButton } from "@/components/auth/sign-in-button";
import { Card, Container, LoadingIndicator } from "@/components/ui";
import { getAuthenticatedUser } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function SignInPage() {
  const user = await getAuthenticatedUser();
  if (user) redirect("/account");

  return (
    <main className="flex min-h-screen items-center bg-background px-4 py-10">
      <Container className="max-w-md">
        <Card className="p-6 sm:p-8">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg" aria-label="NL BizFlow home">
            <span aria-hidden="true" className="grid size-9 grid-cols-2 gap-1 rounded-xl bg-dark p-2">
              <span className="rounded-sm bg-primary" />
              <span className="rounded-sm bg-surface" />
              <span className="rounded-sm bg-surface" />
              <span className="rounded-sm bg-primary" />
            </span>
            <span className="font-heading text-lg font-bold text-dark">NL BizFlow</span>
          </Link>
          <h1 className="mt-8 font-heading text-page-heading font-bold text-dark">
            Welcome back
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Continue securely with Google. Signing in does not grant business-owner or administrator access.
          </p>
          <div className="mt-6">
            <Suspense
              fallback={<LoadingIndicator label="Preparing sign-in" />}
            >
              <SignInButton />
            </Suspense>
          </div>
        </Card>
      </Container>
    </main>
  );
}
