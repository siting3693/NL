import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui";
import type { BusinessView } from "@/lib/business/types";

export function BusinessList({ businesses }: { businesses: BusinessView[] }) {
  if (businesses.length === 0) {
    return (
      <EmptyState
        title="No businesses registered yet"
        description="Register your first business to start building its profile."
        action={
          <Link
            href="/account/businesses/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Register a business
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      {businesses.map((business) => (
        <Card key={business.id}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {business.businessName}
                </h2>
                <Badge variant="success">Active</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {business.category} · /{business.slug}
              </p>
              <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                {business.description || "No description provided."}
              </p>
            </div>
            <Link
              href={`/account/businesses/${business.id}/edit`}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
            >
              Manage
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );
}
