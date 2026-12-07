import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountPanel } from "@/components/auth/account-panel";
import { Card, Container, LoadingIndicator } from "@/components/ui";
import { getAuthenticatedUser } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Account",
};

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center bg-background py-10">
          <Container className="max-w-3xl">
            <Card>
              <LoadingIndicator label="Verifying your session" />
            </Card>
          </Container>
        </main>
      }
    >
      <AuthenticatedAccount />
    </Suspense>
  );
}

async function AuthenticatedAccount() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/sign-in?expired=1");

  return <AccountPanel user={user} />;
}
