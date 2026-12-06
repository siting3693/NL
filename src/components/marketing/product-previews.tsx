import { CalendarDays, FileText, Globe, Inbox, LayoutTemplate, ListChecks } from "lucide-react";
import { Badge } from "@/components/ui";

const workspaceLinks = [
  { label: "Overview", Icon: LayoutTemplate },
  { label: "Website", Icon: Globe },
  { label: "Services", Icon: ListChecks },
  { label: "Requests", Icon: Inbox },
  { label: "Appointments", Icon: CalendarDays },
  { label: "Invoices", Icon: FileText },
];

export function OwnerWorkspacePreview() {
  return (
    <figure className="m-0">
      <figcaption className="mb-3 flex flex-wrap items-center gap-2">
        <Badge>Illustrative preview</Badge>
        <span className="text-sm font-semibold text-foreground">Owner workspace</span>
      </figcaption>
      <div
        role="img"
        aria-label="Illustrative owner workspace concept with planned website, service, request, appointment and invoice areas"
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-dark/10"
      >
        <div className="flex h-9 items-center gap-1.5 border-b border-border bg-light-grey px-4">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="ml-3 text-[10px] font-medium text-muted-foreground">
            NL BizFlow · workspace concept
          </span>
        </div>
        <div className="grid min-h-72 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <aside className="hidden border-r border-border bg-background p-3 sm:block">
            <p className="mb-4 px-2 font-heading text-xs font-bold text-dark">NL BizFlow</p>
            <ul className="space-y-1">
              {workspaceLinks.map(({ label, Icon }, index) => (
                <li
                  key={label}
                  className={`flex items-center gap-2 rounded-lg px-2 py-2 text-[10px] font-medium ${
                    index === 0 ? "bg-primary/25 text-dark" : "text-muted-foreground"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                  {label}
                </li>
              ))}
            </ul>
          </aside>
          <div className="min-w-0 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  Planned owner dashboard
                </p>
                <p className="mt-1 font-heading text-sm font-bold text-dark sm:text-base">
                  Your business workspace
                </p>
              </div>
              <span className="rounded-full border border-border px-2 py-1 text-[9px] font-semibold text-muted-foreground">
                Concept
              </span>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] font-semibold text-dark">Services</p>
                <p className="mt-1 text-[9px] leading-4 text-muted-foreground">
                  Add descriptions, durations and pricing options.
                </p>
                <div className="mt-3 h-1.5 w-3/4 rounded-full bg-primary/50" />
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] font-semibold text-dark">Customer requests</p>
                <p className="mt-1 text-[9px] leading-4 text-muted-foreground">
                  Requests will be organised here.
                </p>
                <div className="mt-3 h-1.5 w-1/2 rounded-full bg-border" />
              </div>
            </div>
            <div className="mt-2 rounded-xl border border-dashed border-border p-3">
              <p className="text-[10px] font-semibold text-dark">Appointments and availability</p>
              <p className="mt-1 text-[9px] leading-4 text-muted-foreground">
                A planned area for the schedule you configure.
              </p>
              <div className="mt-3 flex gap-1.5">
                <span className="h-5 flex-1 rounded bg-light-grey" />
                <span className="h-5 flex-1 rounded bg-light-grey" />
                <span className="h-5 flex-1 rounded bg-primary/20" />
                <span className="h-5 flex-1 rounded bg-light-grey" />
                <span className="h-5 flex-1 rounded bg-light-grey" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Illustrative concept only. This is not a live dashboard or operational product screen.
      </p>
    </figure>
  );
}

export function WebsiteTemplatePreview() {
  return (
    <figure className="m-0 flex h-full flex-col">
      <figcaption className="mb-3 flex flex-wrap items-center gap-2">
        <Badge>Illustrative preview</Badge>
        <span className="text-sm font-semibold text-foreground">Business website template</span>
      </figcaption>
      <div
        role="img"
        aria-label="Illustrative business website template concept with placeholder business identity, service introduction and service cards"
        className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
      >
        <div className="flex h-9 items-center gap-1.5 border-b border-border bg-light-grey px-3">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="ml-auto text-[9px] text-muted-foreground">Website concept</span>
        </div>
        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <span className="font-heading text-xs font-bold text-dark">Your Business</span>
            <span className="text-[9px] font-medium text-muted-foreground">Services · About</span>
          </div>
          <div className="my-4 rounded-xl bg-background p-4 sm:p-5">
            <span className="inline-block size-7 rounded-lg bg-primary/40" />
            <p className="mt-3 font-heading text-base font-bold leading-tight text-dark sm:text-lg">
              A welcoming website for your services
            </p>
            <p className="mt-2 max-w-xs text-[10px] leading-4 text-muted-foreground">
              Space for a business introduction and the services you offer.
            </p>
            <span className="mt-3 inline-flex text-[9px] font-semibold text-dark">
              Planned service section
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {["Service description", "Service description"].map((item, index) => (
              <div key={`${item}-${index}`} className="rounded-lg border border-border p-2.5">
                <span className="block h-8 rounded-md bg-primary/15" />
                <span className="mt-2 block text-[9px] font-semibold text-dark">{item}</span>
                <span className="mt-1 block h-1 w-3/4 rounded bg-border" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Illustrative concept only. No live website or template editor is available yet.
      </p>
    </figure>
  );
}

export function CustomerRequestPreview() {
  return (
    <figure className="m-0 flex h-full flex-col">
      <figcaption className="mb-3 flex flex-wrap items-center gap-2">
        <Badge>Illustrative preview</Badge>
        <span className="text-sm font-semibold text-foreground">Customer request journey</span>
      </figcaption>
      <div
        role="img"
        aria-label="Illustrative customer request concept showing planned service selection, availability and contact detail steps"
        className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-border bg-background px-4 py-3">
          <span className="font-heading text-xs font-bold text-dark">Your Business</span>
          <span className="rounded-full bg-primary/25 px-2 py-1 text-[9px] font-semibold text-dark">
            Request concept
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Planned customer experience
          </p>
          <p className="mt-1 font-heading text-base font-bold text-dark">
            Request a service
          </p>
          <ol className="mt-4 space-y-3">
            {[
              "Choose a service",
              "Choose a suitable time",
              "Share request details",
            ].map((step, index) => (
              <li key={step} className="flex items-center gap-3">
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                    index === 0 ? "bg-primary text-dark" : "bg-light-grey text-muted-foreground"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="h-2 flex-1 rounded-full bg-light-grey" />
                <span className="sr-only">{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-xl border border-dashed border-border p-3">
            <p className="text-[9px] font-semibold text-dark">Request details</p>
            <span className="mt-2 block h-7 rounded-md bg-background" />
            <span className="mt-2 block h-7 rounded-md bg-background" />
          </div>
          <span className="mt-4 self-start text-[9px] font-medium text-muted-foreground">
            Planned request step
          </span>
        </div>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Illustrative concept only. Customer requests and appointment booking are not active.
      </p>
    </figure>
  );
}
