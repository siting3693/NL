"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Card,
  Input,
  RadioGroup,
  Switch,
  Textarea,
} from "@/components/ui";
import type { BusinessProfile } from "@/lib/business/types";
import {
  createConfigurationFromPublished,
  createWebsiteEditorConfiguration,
  parsePublishedWebsiteResponse,
  synchronizeWebsiteProfile,
} from "@/lib/website/editor-state";
import {
  WEBSITE_TEMPLATE_IDS,
  WEBSITE_THEME_PRESET_IDS,
  type WebsiteConfiguration,
  type WebsiteEditorData,
  type WebsiteTemplateId,
  type WebsiteThemePresetId,
} from "@/lib/website/types";
import { publishWebsiteSchema } from "@/lib/website/validation";
import { WebsitePreview } from "./website-preview";

type BusyAction = "sync" | "publish" | "reload" | null;

const templateOptions = [
  {
    value: "local-service-v1",
    label: "Local Service",
    description: "Warm and approachable, with a clear introduction and contact area.",
  },
  {
    value: "modern-professional-v1",
    label: "Modern Professional",
    description: "Spacious typography and a structured professional layout.",
  },
  {
    value: "classic-trade-v1",
    label: "Classic Trade",
    description: "Strong headings and concise information hierarchy.",
  },
];

const themeOptions = [
  {
    value: "warm-professional-v1",
    label: "Warm Professional",
    description: "Warm-white surfaces with restrained golden-yellow accents.",
  },
  {
    value: "navy-gold-v1",
    label: "Navy and Gold",
    description: "White surfaces, deep navy text, and restrained golden accents.",
  },
  {
    value: "warm-neutral-v1",
    label: "Warm Neutral",
    description: "Light neutral surfaces and accents from the approved palette.",
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBusinessProfile(value: unknown): BusinessProfile {
  if (
    !isRecord(value) ||
    typeof value.businessName !== "string" ||
    typeof value.description !== "string" ||
    typeof value.category !== "string" ||
    typeof value.contactEmail !== "string" ||
    (value.contactPhone !== null && typeof value.contactPhone !== "string") ||
    typeof value.address !== "string" ||
    typeof value.timezone !== "string"
  ) {
    throw new Error("The latest business profile could not be loaded.");
  }

  return {
    businessName: value.businessName,
    description: value.description,
    category: value.category,
    contactEmail: value.contactEmail,
    contactPhone: value.contactPhone,
    address: value.address,
    timezone: value.timezone,
  };
}

function parseWebsiteEditorData(value: unknown): WebsiteEditorData {
  if (!isRecord(value)) {
    throw new Error("The latest website data could not be loaded.");
  }
  const publishedWebsite =
    value.publishedWebsite === null
      ? null
      : parsePublishedWebsiteResponse(value.publishedWebsite);

  return {
    publishedWebsite,
    currentBusinessProfile: parseBusinessProfile(value.currentBusinessProfile),
  };
}

async function responseError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") return body.error;
  } catch {
    return "The request could not be completed.";
  }
  return "The request could not be completed.";
}

async function getOwnerWebsite(businessId: string): Promise<WebsiteEditorData> {
  const response = await fetch(
    `/api/businesses/${businessId}/website`,
    {
      credentials: "same-origin",
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error(await responseError(response));
  return parseWebsiteEditorData(await response.json());
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch("/api/auth/csrf", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) throw new Error(await responseError(response));

  const body: unknown = await response.json();
  if (!isRecord(body) || typeof body.token !== "string" || !body.token) {
    throw new Error("CSRF token is unavailable.");
  }
  return body.token;
}

function isWebsiteTemplateId(value: string): value is WebsiteTemplateId {
  return WEBSITE_TEMPLATE_IDS.some((templateId) => templateId === value);
}

function isWebsiteThemePresetId(
  value: string,
): value is WebsiteThemePresetId {
  return WEBSITE_THEME_PRESET_IDS.some((themeId) => themeId === value);
}

export function WebsiteEditor({
  businessId,
  data,
}: {
  businessId: string;
  data: WebsiteEditorData;
}) {
  const [configuration, setConfiguration] = useState(() =>
    createWebsiteEditorConfiguration(data),
  );
  const [savedConfiguration, setSavedConfiguration] = useState(() =>
    createWebsiteEditorConfiguration(data),
  );
  const [expectedVersion, setExpectedVersion] = useState(
    data.publishedWebsite?.version ?? 0,
  );
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [versionConflict, setVersionConflict] = useState(false);
  const isDirty =
    JSON.stringify(configuration) !== JSON.stringify(savedConfiguration);

  useEffect(() => {
    if (!isDirty) return;

    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [isDirty]);

  function updateProfileField<
    Key extends keyof WebsiteConfiguration["publicProfile"],
  >(key: Key, value: WebsiteConfiguration["publicProfile"][Key]) {
    setConfiguration((current) => ({
      ...current,
      publicProfile: { ...current.publicProfile, [key]: value },
    }));
    setNotice(null);
  }

  function updateContactVisibility(
    key: keyof WebsiteConfiguration["publicProfile"]["visibility"],
    checked: boolean,
  ) {
    setConfiguration((current) => ({
      ...current,
      publicProfile: {
        ...current.publicProfile,
        visibility: { ...current.publicProfile.visibility, [key]: checked },
      },
    }));
    setNotice(null);
  }

  function updateContentField<
    Key extends keyof WebsiteConfiguration["content"],
  >(key: Key, value: WebsiteConfiguration["content"][Key]) {
    setConfiguration((current) => ({
      ...current,
      content: { ...current.content, [key]: value },
    }));
    setNotice(null);
  }

  function updateSection(
    key: keyof WebsiteConfiguration["content"]["sections"],
    checked: boolean,
  ) {
    setConfiguration((current) => ({
      ...current,
      content: {
        ...current.content,
        sections: { ...current.content.sections, [key]: checked },
      },
    }));
    setNotice(null);
  }

  async function synchronizeProfile() {
    setBusyAction("sync");
    setError(null);
    setNotice(null);
    try {
      const latestData = await getOwnerWebsite(businessId);
      setConfiguration((current) =>
        synchronizeWebsiteProfile(current, latestData.currentBusinessProfile),
      );
      setNotice(
        "Business details refreshed. Your website content and settings were preserved.",
      );
    } catch (syncError) {
      setError(
        syncError instanceof Error
          ? syncError.message
          : "The latest business details could not be loaded.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function reloadLatestPublication() {
    setBusyAction("reload");
    setError(null);
    setNotice(null);
    try {
      const latestData = await getOwnerWebsite(businessId);
      const latestConfiguration = createConfigurationFromPublished(
        latestData.publishedWebsite,
        latestData.currentBusinessProfile,
      );
      setConfiguration(latestConfiguration);
      setSavedConfiguration(latestConfiguration);
      setExpectedVersion(latestData.publishedWebsite?.version ?? 0);
      setVersionConflict(false);
      setNotice("The latest published version has been loaded.");
    } catch (reloadError) {
      setError(
        reloadError instanceof Error
          ? reloadError.message
          : "The latest website version could not be loaded.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction("publish");
    setError(null);
    setNotice(null);

    const parsedInput = publishWebsiteSchema.safeParse({
      ...configuration,
      expectedVersion,
    });
    if (!parsedInput.success) {
      setError(
        "Review the website fields and make sure all values meet the stated limits.",
      );
      setBusyAction(null);
      return;
    }

    try {
      const token = await getCsrfToken();
      const response = await fetch(
        `/api/businesses/${businessId}/website/publish`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "content-type": "application/json",
            "x-csrf-token": token,
          },
          body: JSON.stringify(parsedInput.data),
        },
      );

      if (!response.ok) {
        if (response.status === 409) setVersionConflict(true);
        throw new Error(await responseError(response));
      }

      const body: unknown = await response.json();
      const publishedWebsite = isRecord(body)
        ? parsePublishedWebsiteResponse(body.publishedWebsite)
        : null;
      if (!publishedWebsite) {
        throw new Error("The publication response was invalid.");
      }

      const publishedConfiguration = createConfigurationFromPublished(
        publishedWebsite,
        data.currentBusinessProfile,
      );
      setConfiguration(publishedConfiguration);
      setSavedConfiguration(publishedConfiguration);
      setExpectedVersion(publishedWebsite.version);
      setVersionConflict(false);
      setNotice("Your website was published successfully.");
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : "The website could not be published.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  function confirmLeave(event: React.MouseEvent<HTMLAnchorElement>) {
    if (
      isDirty &&
      !window.confirm(
        "You have unpublished changes. Leave and discard these changes?",
      )
    ) {
      event.preventDefault();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/account/businesses/${businessId}/edit`}
            onClick={confirmLeave}
            className="mb-3 inline-flex min-h-9 items-center rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
          >
            Manage business
          </Link>
          <h1 className="font-heading text-page-heading font-bold text-dark">
            Website editor
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Changes stay in this editor until you explicitly publish them.
            Leaving without publishing discards your changes.
          </p>
        </div>
        <p
          className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted-foreground"
          aria-live="polite"
        >
          {isDirty ? "Unpublished changes" : "In sync with the last publication"}
        </p>
      </div>

      {error ? (
        <Alert variant="error" title="Website update failed">
          {error}
          {versionConflict ? (
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={busyAction === "reload"}
                disabled={busyAction !== null && busyAction !== "reload"}
                onClick={() => void reloadLatestPublication()}
              >
                Reload latest published version
              </Button>
            </div>
          ) : null}
        </Alert>
      ) : null}
      {notice ? (
        <Alert variant="success" title="Website editor">
          {notice}
        </Alert>
      ) : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(20rem,0.8fr)_minmax(0,1.2fr)]">
        <Card className="min-w-0">
          <form className="space-y-7" onSubmit={(event) => void publish(event)}>
            <section className="space-y-4" aria-labelledby="website-profile-heading">
              <div>
                <h2
                  id="website-profile-heading"
                  className="font-heading text-lg font-bold text-foreground"
                >
                  Business details
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  These details are saved in the website snapshot when you publish.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Refresh the six profile fields from your current business profile.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={busyAction === "sync"}
                  disabled={busyAction !== null}
                  onClick={() => void synchronizeProfile()}
                >
                  Use current business details
                </Button>
              </div>
              <Input
                label="Business name"
                required
                minLength={2}
                maxLength={120}
                value={configuration.publicProfile.businessName}
                onChange={(event) =>
                  updateProfileField("businessName", event.target.value)
                }
              />
              <Textarea
                label="Business description"
                maxLength={1000}
                value={configuration.publicProfile.description}
                onChange={(event) =>
                  updateProfileField("description", event.target.value)
                }
              />
              <Input
                label="Category"
                required
                minLength={2}
                maxLength={80}
                value={configuration.publicProfile.category}
                onChange={(event) =>
                  updateProfileField("category", event.target.value)
                }
              />
              <Input
                label="Contact email"
                type="email"
                required
                maxLength={320}
                value={configuration.publicProfile.contactEmail}
                onChange={(event) =>
                  updateProfileField("contactEmail", event.target.value)
                }
              />
              <Input
                label="Contact phone"
                type="tel"
                maxLength={32}
                value={configuration.publicProfile.contactPhone ?? ""}
                onChange={(event) =>
                  updateProfileField("contactPhone", event.target.value)
                }
              />
              <Textarea
                label="Business address"
                required
                maxLength={500}
                value={configuration.publicProfile.address}
                onChange={(event) =>
                  updateProfileField("address", event.target.value)
                }
              />
              <div className="space-y-4 rounded-xl border border-border p-4">
                <h3 className="text-sm font-bold text-foreground">
                  Contact visibility
                </h3>
                <Switch
                  label="Show email"
                  checked={configuration.publicProfile.visibility.showEmail}
                  onCheckedChange={(checked) =>
                    updateContactVisibility("showEmail", checked)
                  }
                />
                <Switch
                  label="Show phone"
                  checked={configuration.publicProfile.visibility.showPhone}
                  onCheckedChange={(checked) =>
                    updateContactVisibility("showPhone", checked)
                  }
                />
                <Switch
                  label="Show address"
                  checked={configuration.publicProfile.visibility.showAddress}
                  onCheckedChange={(checked) =>
                    updateContactVisibility("showAddress", checked)
                  }
                />
              </div>
            </section>

            <section className="space-y-4 border-t border-border pt-6" aria-labelledby="website-content-heading">
              <div>
                <h2
                  id="website-content-heading"
                  className="font-heading text-lg font-bold text-foreground"
                >
                  Website content
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Preview changes here before explicitly publishing them.
                </p>
              </div>
              <Input
                label="Headline"
                required
                minLength={1}
                maxLength={120}
                value={configuration.content.headline}
                onChange={(event) =>
                  updateContentField("headline", event.target.value)
                }
              />
              <Textarea
                label="Introduction"
                maxLength={2000}
                value={configuration.content.introduction}
                onChange={(event) =>
                  updateContentField("introduction", event.target.value)
                }
              />
              <RadioGroup
                label="Template"
                value={configuration.templateId}
                options={templateOptions}
                onValueChange={(value) => {
                  if (isWebsiteTemplateId(value)) {
                    setConfiguration((current) => ({
                      ...current,
                      templateId: value,
                    }));
                    setNotice(null);
                  }
                }}
              />
              <RadioGroup
                label="Light theme"
                value={configuration.content.themePresetId}
                options={themeOptions}
                onValueChange={(value) => {
                  if (isWebsiteThemePresetId(value)) {
                    updateContentField("themePresetId", value);
                  }
                }}
              />
              <div className="space-y-4 rounded-xl border border-border p-4">
                <h3 className="text-sm font-bold text-foreground">Sections</h3>
                <Switch
                  label="About section"
                  checked={configuration.content.sections.about}
                  onCheckedChange={(checked) => updateSection("about", checked)}
                  description="Uses the business description from this website snapshot."
                />
                <Switch
                  label="Contact section"
                  checked={configuration.content.sections.contact}
                  onCheckedChange={(checked) =>
                    updateSection("contact", checked)
                  }
                  description="Only renders when at least one enabled contact field has a value."
                />
              </div>
            </section>

            <div className="space-y-3 border-t border-border pt-6">
              <Button
                type="submit"
                loading={busyAction === "publish"}
                disabled={busyAction !== null}
                className="w-full"
              >
                Publish website
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Publishing replaces the current live snapshot only after server validation succeeds.
                {expectedVersion > 0
                  ? ` Current publication version: ${expectedVersion}.`
                  : ""}
              </p>
            </div>
          </form>
        </Card>

        <WebsitePreview configuration={configuration} />
      </div>
    </div>
  );
}
