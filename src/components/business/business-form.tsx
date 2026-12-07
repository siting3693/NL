"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert, Button, Card, Dialog, Input, Textarea } from "@/components/ui";
import { normalizeBusinessSlug } from "@/lib/business/slug";
import type { BusinessView } from "@/lib/business/types";

type FormValues = {
  businessName: string;
  description: string;
  category: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  timezone: string;
  slug: string;
};

function csrfToken(): Promise<string> {
  return fetch("/api/auth/csrf", {
    credentials: "same-origin",
    cache: "no-store",
  }).then(async (response) => {
    if (!response.ok) throw new Error("CSRF validation is unavailable.");
    const body = (await response.json()) as { token?: unknown };
    if (typeof body.token !== "string" || !body.token) {
      throw new Error("CSRF token is unavailable.");
    }
    return body.token;
  });
}

async function responseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === "string") return body.error;
  } catch {
    return "The request could not be completed.";
  }
  return "The request could not be completed.";
}

export function BusinessForm({
  mode,
  business,
  ownerEmail,
}: {
  mode: "create" | "edit";
  business?: BusinessView;
  ownerEmail: string | null;
}) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>({
    businessName: business?.businessName ?? "",
    description: business?.description ?? "",
    category: business?.category ?? "",
    contactEmail: business?.contactEmail ?? ownerEmail ?? "",
    contactPhone: business?.contactPhone ?? "",
    address: business?.address ?? "",
    timezone: business?.timezone ?? "UTC",
    slug: business?.slug ?? "",
  });
  const [slugWasEdited, setSlugWasEdited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);

  function updateField<Key extends keyof FormValues>(
    key: Key,
    value: FormValues[Key],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
    if (mode === "create") setIdempotencyKey(null);
  }

  function updateBusinessName(value: string) {
    setValues((current) => ({
      ...current,
      businessName: value,
      ...(mode === "create" && !slugWasEdited
        ? { slug: normalizeBusinessSlug(value) }
        : {}),
    }));
    if (mode === "create") setIdempotencyKey(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const token = await csrfToken();
      const creating = mode === "create";
      const key = creating ? idempotencyKey ?? crypto.randomUUID() : null;
      if (key) setIdempotencyKey(key);

      const response = await fetch(
        creating
          ? "/api/businesses"
          : `/api/businesses/${business?.id ?? ""}`,
        {
          method: creating ? "POST" : "PATCH",
          credentials: "same-origin",
          headers: {
            "content-type": "application/json",
            "x-csrf-token": token,
            ...(key ? { "idempotency-key": key } : {}),
          },
          body: JSON.stringify({
            businessName: values.businessName,
            description: values.description,
            category: values.category,
            contactEmail: values.contactEmail,
            contactPhone: values.contactPhone,
            address: values.address,
            timezone: values.timezone,
            ...(creating ? { slug: values.slug } : {}),
          }),
        },
      );

      if (!response.ok) {
        setError(await responseError(response));
        return;
      }

      if (creating) {
        const body = (await response.json()) as {
          business?: { id?: unknown };
        };
        if (typeof body.business?.id !== "string") {
          throw new Error("The created business could not be opened.");
        }
        router.push(`/account/businesses/${body.business.id}/edit`);
      } else {
        router.refresh();
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "The request could not be completed.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!business) return;
    setDeleting(true);
    setError(null);
    try {
      const token = await csrfToken();
      const response = await fetch(`/api/businesses/${business.id}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "x-csrf-token": token },
      });
      if (!response.ok) {
        setError(await responseError(response));
        return;
      }
      router.replace("/account/businesses");
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "The business could not be deleted.",
      );
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  }

  return (
    <>
      <Card>
        <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)}>
          {error ? (
            <Alert variant="error" title="Business request failed">
              {error}
            </Alert>
          ) : null}

          <Input
            label="Business name"
            required
            minLength={2}
            maxLength={120}
            value={values.businessName}
            onChange={(event) => updateBusinessName(event.target.value)}
          />
          <Textarea
            label="Description"
            maxLength={1000}
            value={values.description}
            onChange={(event) => updateField("description", event.target.value)}
          />
          <Input
            label="Category"
            required
            minLength={2}
            maxLength={80}
            value={values.category}
            onChange={(event) => updateField("category", event.target.value)}
          />
          {mode === "create" ? (
            <Input
              label="Business URL"
              required
              minLength={3}
              maxLength={63}
              helperText="This address is permanent and cannot be changed after registration."
              value={values.slug}
              onChange={(event) => {
                setSlugWasEdited(true);
                updateField("slug", normalizeBusinessSlug(event.target.value));
              }}
            />
          ) : (
            <Input
              label="Business URL"
              value={values.slug}
              readOnly
              helperText="Business URLs are permanent and cannot be changed."
            />
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Contact email"
              type="email"
              required
              maxLength={320}
              value={values.contactEmail}
              onChange={(event) => updateField("contactEmail", event.target.value)}
            />
            <Input
              label="Contact phone"
              type="tel"
              maxLength={32}
              value={values.contactPhone}
              onChange={(event) => updateField("contactPhone", event.target.value)}
            />
          </div>
          <Textarea
            label="Business address"
            required
            maxLength={500}
            value={values.address}
            onChange={(event) => updateField("address", event.target.value)}
          />
          <Input
            label="IANA timezone"
            required
            maxLength={100}
            placeholder="America/Los_Angeles"
            helperText="Use a timezone such as America/Los_Angeles or Europe/London."
            value={values.timezone}
            onChange={(event) => updateField("timezone", event.target.value)}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Link
              href="/account/businesses"
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
            >
              Cancel
            </Link>
            <div className="flex flex-wrap gap-3">
              {mode === "edit" ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  Delete business
                </Button>
              ) : null}
              <Button type="submit" loading={loading}>
                {mode === "create" ? "Register business" : "Save changes"}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <Dialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete this business?"
        description="Deletion is irreversible in this phase. The business record and its URL will remain reserved, but it will disappear from your active business list."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={deleting}
              onClick={() => void handleDelete()}
            >
              Delete business
            </Button>
          </>
        }
      />
    </>
  );
}
