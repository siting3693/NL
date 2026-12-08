import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WebsiteTemplate } from "@/components/website/website-template";
import {
  createPublicWebsiteMetadata,
  getAppBaseUrl,
} from "@/lib/website/public-metadata";
import { getPublicWebsiteForSlug } from "@/lib/website/public-server";
import { PublicWebsiteNotFound } from "@/lib/website/service-core";

type PublicWebsitePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PublicWebsitePageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;

  try {
    const website = await getPublicWebsiteForSlug(slug);
    return createPublicWebsiteMetadata(website, getAppBaseUrl());
  } catch (error) {
    if (error instanceof PublicWebsiteNotFound) {
      return {
        title: { absolute: "Business website not found" },
        robots: { index: false, follow: false },
      };
    }
    throw error;
  }
}

export default function PublicWebsitePage({
  params,
}: PublicWebsitePageProps) {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen bg-background"
          role="status"
          aria-label="Loading business website"
        />
      }
    >
      <PublishedWebsitePage params={params} />
    </Suspense>
  );
}

async function PublishedWebsitePage({ params }: PublicWebsitePageProps) {
  await connection();
  const { slug } = await params;

  let website;
  try {
    website = await getPublicWebsiteForSlug(slug);
  } catch (error) {
    if (error instanceof PublicWebsiteNotFound) notFound();
    throw error;
  }

  return (
    <div className="min-h-screen bg-background">
      <WebsiteTemplate configuration={website.configuration} />
    </div>
  );
}
