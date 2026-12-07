import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { BusinessForm } from "@/components/business/business-form";
import { Card, Container, LoadingIndicator } from "@/components/ui";
import { getAuthenticatedUser } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Register a business",
};

export default function NewBusinessPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center bg-background py-10">
          <Container className="max-w-3xl">
            <Card>
              <LoadingIndicator label="Loading business registration" />
            </Card>
          </Container>
        </main>
      }
    >
      <AuthenticatedNewBusiness />
    </Suspense>
  );
}

async function AuthenticatedNewBusiness() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/sign-in?expired=1");

  return (
    <main className="min-h-screen bg-background py-10">
      <Container className="max-w-3xl">
        <Link
          href="/account/businesses"
          className="mb-5 inline-flex min-h-9 items-center rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
        >
          Your businesses
        </Link>
        <h1 className="mb-2 font-heading text-page-heading font-bold text-dark">
          Register a business
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Each business has one owner and a permanent unique URL.
        </p>
        <BusinessForm mode="create" ownerEmail={user.email} />
      </Container>
    </main>
  );
}
