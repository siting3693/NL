import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { WebsiteEditor } from "@/components/website/website-editor";
import { Card, Container, LoadingIndicator } from "@/components/ui";
import { getAuthenticatedUser } from "@/lib/auth/server";
import type { WebsiteEditorData } from "@/lib/website/types";
import { getOwnedWebsite } from "@/lib/website/server";
import { WebsiteError } from "@/lib/website/service-core";

export const metadata: Metadata = {
  title: "Website editor",
};

type WebsitePageProps = {
  params: Promise<{ businessId: string }>;
};

export default function WebsitePage({ params }: WebsitePageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center bg-background py-10">
          <Container className="max-w-7xl">
            <Card>
              <LoadingIndicator label="Loading website editor" />
            </Card>
          </Container>
        </main>
      }
    >
      <AuthenticatedWebsitePage params={params} />
    </Suspense>
  );
}

async function AuthenticatedWebsitePage({ params }: WebsitePageProps) {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/sign-in?expired=1");

  const { businessId } = await params;
  let data: WebsiteEditorData;
  try {
    data = await getOwnedWebsite(user, businessId);
  } catch (error) {
    if (
      error instanceof WebsiteError &&
      (error.code === "business_not_found" ||
        error.code === "business_deleted")
    ) {
      notFound();
    }
    throw error;
  }

  const editorInstanceKey = randomUUID();

  return (
    <main className="min-h-screen bg-background py-8 sm:py-10">
      <Container className="max-w-7xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/account/businesses"
            className="inline-flex min-h-9 items-center rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
          >
            Your businesses
          </Link>
          <p className="text-sm text-muted-foreground">
            Editing {data.currentBusinessProfile.businessName}
          </p>
        </div>
        <WebsiteEditor
          key={editorInstanceKey}
          businessId={businessId}
          data={data}
        />
      </Container>
    </main>
  );
}
