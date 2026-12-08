import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { BusinessForm } from "@/components/business/business-form";
import { Card, Container, LoadingIndicator } from "@/components/ui";
import { getAuthenticatedUser } from "@/lib/auth/server";
import { BusinessError } from "@/lib/business/service-core";
import { getOwnedBusiness } from "@/lib/business/server";

export const metadata: Metadata = {
  title: "Manage business",
};

type EditPageProps = {
  params: Promise<{ businessId: string }>;
};

export default function EditBusinessPage({ params }: EditPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center bg-background py-10">
          <Container className="max-w-3xl">
            <Card>
              <LoadingIndicator label="Loading business details" />
            </Card>
          </Container>
        </main>
      }
    >
      <AuthenticatedEditBusiness params={params} />
    </Suspense>
  );
}

async function AuthenticatedEditBusiness({ params }: EditPageProps) {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/sign-in?expired=1");

  const { businessId } = await params;
  let business;
  try {
    business = await getOwnedBusiness(user, businessId);
  } catch (error) {
    if (error instanceof BusinessError && error.code === "business_not_found") {
      notFound();
    }
    throw error;
  }

  return (
    <main className="min-h-screen bg-background py-10">
      <Container className="max-w-3xl">
        <Link
          href="/account/businesses"
          className="mb-5 inline-flex min-h-9 items-center rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
        >
          Your businesses
        </Link>
        <Link
          href={`/account/businesses/${businessId}/website`}
          className="mb-5 ml-2 inline-flex min-h-9 items-center rounded-xl border border-primary px-3 text-sm font-semibold text-foreground hover:bg-primary/10"
        >
          Edit website
        </Link>
        <h1 className="mb-2 font-heading text-page-heading font-bold text-dark">
          Manage {business.businessName}
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">
          The business URL is permanent. Deleted businesses cannot be restored.
        </p>
        <BusinessForm mode="edit" business={business} ownerEmail={user.email} />
      </Container>
    </main>
  );
}
