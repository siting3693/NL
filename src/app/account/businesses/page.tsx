import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { BusinessList } from "@/components/business/business-list";
import {
  Card,
  Container,
  LoadingIndicator,
  SectionHeader,
} from "@/components/ui";
import { getAuthenticatedUser } from "@/lib/auth/server";
import { listOwnedBusinesses } from "@/lib/business/server";

export const metadata: Metadata = {
  title: "Your businesses",
};

export default function BusinessesPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center bg-background py-10">
          <Container className="max-w-5xl">
            <Card>
              <LoadingIndicator label="Loading your businesses" />
            </Card>
          </Container>
        </main>
      }
    >
      <AuthenticatedBusinesses />
    </Suspense>
  );
}

async function AuthenticatedBusinesses() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/sign-in?expired=1");

  const businesses = await listOwnedBusinesses(user);

  return (
    <main className="min-h-screen bg-background py-10">
      <Container className="max-w-5xl">
        <SectionHeader
          title="Your businesses"
          description="Manage the business profiles registered to your account."
          action={
            <Link
              href="/account/businesses/new"
              className="inline-flex min-h-11 items-center rounded-xl border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Register a business
            </Link>
          }
          className="mb-6"
        />
        <BusinessList businesses={businesses} />
      </Container>
    </main>
  );
}
