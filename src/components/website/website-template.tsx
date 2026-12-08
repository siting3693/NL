import type { ReactNode } from "react";
import type {
  WebsiteConfiguration,
  WebsiteTemplateId,
} from "@/lib/website/types";

type ContactEntry = {
  label: string;
  value: string;
};

const themeClasses = {
  "warm-professional-v1": {
    page: "bg-background",
    panel: "bg-surface",
  },
  "navy-gold-v1": {
    page: "bg-surface",
    panel: "bg-background",
  },
  "warm-neutral-v1": {
    page: "bg-light-grey",
    panel: "bg-surface",
  },
} as const;

function getVisibleContacts(
  configuration: WebsiteConfiguration,
): ContactEntry[] {
  const { publicProfile } = configuration;
  const entries: Array<ContactEntry & { visible: boolean }> = [
    {
      label: "Email",
      value: publicProfile.contactEmail.trim(),
      visible: publicProfile.visibility.showEmail,
    },
    {
      label: "Phone",
      value: publicProfile.contactPhone?.trim() ?? "",
      visible: publicProfile.visibility.showPhone,
    },
    {
      label: "Address",
      value: publicProfile.address.trim(),
      visible: publicProfile.visibility.showAddress,
    },
  ];

  return entries
    .filter((entry) => entry.visible && entry.value.length > 0)
    .map(({ label, value }) => ({ label, value }));
}

function ContactSection({
  configuration,
  className,
}: {
  configuration: WebsiteConfiguration;
  className?: string;
}) {
  const contacts = getVisibleContacts(configuration);
  if (!configuration.content.sections.contact || contacts.length === 0) {
    return null;
  }

  return (
    <section
      id="contact"
      aria-labelledby="website-contact-heading"
      className={className}
    >
      <h2
        id="website-contact-heading"
        className="font-heading text-2xl font-bold text-foreground"
      >
        Contact
      </h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        {contacts.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm font-semibold text-muted-foreground">
              {label}
            </dt>
            <dd className="mt-1 break-words text-base text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function AboutSection({
  configuration,
  className,
}: {
  configuration: WebsiteConfiguration;
  className?: string;
}) {
  if (!configuration.content.sections.about) return null;

  return (
    <section
      aria-labelledby="website-about-heading"
      className={className}
    >
      <h2
        id="website-about-heading"
        className="font-heading text-2xl font-bold text-foreground"
      >
        About {configuration.publicProfile.businessName}
      </h2>
      <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-muted-foreground">
        {configuration.publicProfile.description}
      </p>
    </section>
  );
}

function TemplateSections({
  configuration,
  wrapperClassName,
  gapClassName,
  sectionClassName,
}: {
  configuration: WebsiteConfiguration;
  wrapperClassName?: string;
  gapClassName: string;
  sectionClassName: string;
}) {
  const showAbout = configuration.content.sections.about;
  const showContact =
    configuration.content.sections.contact &&
    getVisibleContacts(configuration).length > 0;

  if (!showAbout && !showContact) return null;

  const gridColumnsClass = showAbout && showContact ? "md:grid-cols-2" : "";

  return (
    <div
      className={`grid ${gapClassName} ${gridColumnsClass} ${wrapperClassName ?? ""}`.trim()}
    >
      <AboutSection configuration={configuration} className={sectionClassName} />
      <ContactSection
        configuration={configuration}
        className={sectionClassName}
      />
    </div>
  );
}

function PageFrame({
  configuration,
  fullHeight = false,
  children,
}: {
  configuration: WebsiteConfiguration;
  fullHeight?: boolean;
  children: ReactNode;
}) {
  const theme = themeClasses[configuration.content.themePresetId];
  const heightClass = fullHeight ? "min-h-screen" : "min-h-[32rem]";
  return (
    <article
      data-template={configuration.templateId}
      data-theme={configuration.content.themePresetId}
      className={`${heightClass} text-foreground ${theme.page}`}
    >
      {children}
    </article>
  );
}

function LocalServiceTemplate({
  configuration,
  fullHeight,
}: {
  configuration: WebsiteConfiguration;
  fullHeight?: boolean;
}) {
  const theme = themeClasses[configuration.content.themePresetId];
  return (
    <PageFrame configuration={configuration} fullHeight={fullHeight}>
      <header className="border-b border-border px-6 py-5 sm:px-10">
        <p className="font-heading text-lg font-bold text-foreground">
          {configuration.publicProfile.businessName}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {configuration.publicProfile.category}
        </p>
      </header>
      <main className="mx-auto max-w-5xl space-y-8 px-6 py-10 sm:px-10 sm:py-14">
        <section className={`rounded-3xl border border-border p-7 sm:p-10 ${theme.panel}`}>
          <span className="inline-flex rounded-full bg-primary/20 px-3 py-1 text-xs font-bold uppercase tracking-wide text-foreground">
            Local service
          </span>
          <h1 className="mt-5 max-w-3xl font-heading text-3xl font-bold leading-tight text-foreground sm:text-5xl">
            {configuration.content.headline}
          </h1>
          <p className="mt-4 max-w-2xl whitespace-pre-wrap text-base leading-7 text-muted-foreground">
            {configuration.content.introduction}
          </p>
        </section>
        <TemplateSections
          configuration={configuration}
          gapClassName="gap-8"
          sectionClassName="rounded-2xl border border-border p-6"
        />
      </main>
    </PageFrame>
  );
}

function ModernProfessionalTemplate({
  configuration,
  fullHeight,
}: {
  configuration: WebsiteConfiguration;
  fullHeight?: boolean;
}) {
  const theme = themeClasses[configuration.content.themePresetId];
  return (
    <PageFrame configuration={configuration} fullHeight={fullHeight}>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 sm:px-10">
        <p className="font-heading text-lg font-bold text-foreground">
          {configuration.publicProfile.businessName}
        </p>
        <span className="text-sm font-medium text-muted-foreground">
          {configuration.publicProfile.category}
        </span>
      </header>
      <main className="mx-auto max-w-5xl px-6 pb-12 pt-8 sm:px-10 sm:pb-16 sm:pt-14">
        <section className={`rounded-3xl p-8 text-center sm:p-14 ${theme.panel}`}>
          <div aria-hidden="true" className="mx-auto h-1.5 w-16 rounded-full bg-primary" />
          <h1 className="mx-auto mt-6 max-w-3xl font-heading text-3xl font-bold leading-tight text-foreground sm:text-5xl">
            {configuration.content.headline}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl whitespace-pre-wrap text-base leading-7 text-muted-foreground">
            {configuration.content.introduction}
          </p>
        </section>
        <TemplateSections
          configuration={configuration}
          wrapperClassName="mt-8"
          gapClassName="gap-6"
          sectionClassName="rounded-2xl border border-border p-6 sm:p-8"
        />
      </main>
    </PageFrame>
  );
}

function ClassicTradeTemplate({
  configuration,
  fullHeight,
}: {
  configuration: WebsiteConfiguration;
  fullHeight?: boolean;
}) {
  const theme = themeClasses[configuration.content.themePresetId];
  return (
    <PageFrame configuration={configuration} fullHeight={fullHeight}>
      <div aria-hidden="true" className="h-2 bg-primary" />
      <header className="border-b border-border px-6 py-5 sm:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <p className="font-heading text-xl font-extrabold uppercase tracking-wide text-foreground">
            {configuration.publicProfile.businessName}
          </p>
          <span className="rounded-md border border-border px-3 py-1 text-sm font-semibold text-muted-foreground">
            {configuration.publicProfile.category}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-7 px-6 py-9 sm:px-10 sm:py-12">
        <section className={`border-l-4 border-primary p-6 sm:p-9 ${theme.panel}`}>
          <h1 className="font-heading text-3xl font-extrabold leading-tight text-foreground sm:text-5xl">
            {configuration.content.headline}
          </h1>
          <p className="mt-4 max-w-3xl whitespace-pre-wrap text-base leading-7 text-muted-foreground">
            {configuration.content.introduction}
          </p>
        </section>
        <TemplateSections
          configuration={configuration}
          gapClassName="gap-6"
          sectionClassName="border-t-2 border-border pt-5"
        />
      </main>
    </PageFrame>
  );
}

export const WEBSITE_TEMPLATE_REGISTRY: Record<
  WebsiteTemplateId,
  (props: {
    configuration: WebsiteConfiguration;
    fullHeight?: boolean;
  }) => ReactNode
> = {
  "local-service-v1": LocalServiceTemplate,
  "modern-professional-v1": ModernProfessionalTemplate,
  "classic-trade-v1": ClassicTradeTemplate,
};

export function WebsiteTemplate({
  configuration,
  fullHeight = false,
}: {
  configuration: WebsiteConfiguration;
  fullHeight?: boolean;
}) {
  const Template = WEBSITE_TEMPLATE_REGISTRY[configuration.templateId];
  return <Template configuration={configuration} fullHeight={fullHeight} />;
}
