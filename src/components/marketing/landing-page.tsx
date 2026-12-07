import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  Globe,
  Inbox,
  LayoutTemplate,
  ListChecks,
  MessageSquareText,
  Star,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import {
  Badge,
  BodyText,
  Card,
  Container,
  DisplayHeading,
  Grid,
  SectionHeader,
  SectionHeading,
  Subheading,
} from "@/components/ui";
import {
  CustomerRequestPreview,
  OwnerWorkspacePreview,
  WebsiteTemplatePreview,
} from "./product-previews";
import { SiteHeader } from "./site-header";

const challenges = [
  {
    title: "An online presence takes time",
    description:
      "Building and updating a professional website can feel difficult without technical support.",
    Icon: Globe,
  },
  {
    title: "Customer details are scattered",
    description:
      "Requests can arrive through different channels and be hard to keep organised.",
    Icon: Inbox,
  },
  {
    title: "Scheduling is manual",
    description:
      "Coordinating availability and appointments can take focus away from the work itself.",
    Icon: CalendarDays,
  },
  {
    title: "Service information is hard to keep together",
    description:
      "Descriptions, durations and pricing details may live in several places.",
    Icon: ListChecks,
  },
];

const features = [
  {
    title: "Ready-made website templates",
    description:
      "Choose a professional starting point and personalise supported website content without coding.",
    Icon: LayoutTemplate,
  },
  {
    title: "A website for your business",
    description:
      "Publish a business-specific website with a unique public URL to share with customers.",
    Icon: Globe,
  },
  {
    title: "Service management",
    description:
      "Set up service descriptions, durations and pricing modes in one planned workspace.",
    Icon: Wrench,
  },
  {
    title: "Customer request management",
    description:
      "Keep customer service requests together so they are easier to review and manage.",
    Icon: Inbox,
  },
  {
    title: "Appointments and availability",
    description:
      "Configure operating hours and manage appointment availability for your services.",
    Icon: CalendarDays,
  },
  {
    title: "Invoice management",
    description:
      "Prepare invoices after service completion as part of the planned service workflow.",
    Icon: FileText,
  },
  {
    title: "Customer reviews",
    description:
      "Collect customer feedback after completed services through a planned reviews flow.",
    Icon: Star,
  },
  {
    title: "Business overview",
    description:
      "See basic business information in one place, with a planned overview of activity.",
    Icon: BarChart3,
  },
];

const workflow = [
  {
    title: "Create your business",
    description: "Register and enter your basic business information.",
  },
  {
    title: "Set up your services",
    description: "Add service details and choose how to present pricing.",
  },
  {
    title: "Choose a template",
    description: "Select a ready-made website design and customise supported content.",
  },
  {
    title: "Publish your website",
    description: "Preview your business website and share its unique URL.",
  },
  {
    title: "Manage your business",
    description: "Review requests and coordinate appointments through a planned dashboard.",
  },
];

const differentiators = [
  {
    title: "Made for service businesses",
    description:
      "Designed around service information, customer requests and appointment-led work.",
    Icon: BriefcaseBusiness,
  },
  {
    title: "A website without coding",
    description:
      "The planned template flow is intended to make creating a business website approachable.",
    Icon: LayoutTemplate,
  },
  {
    title: "One connected experience",
    description:
      "Website and service operations are planned to sit together instead of feeling scattered.",
    Icon: MessageSquareText,
  },
  {
    title: "Room to grow at your pace",
    description:
      "Small businesses can start with the essentials and use the capabilities they need.",
    Icon: Star,
  },
];

function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-background"
    >
      <Container className="grid min-w-0 gap-12 py-14 sm:py-18 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-14 lg:py-24">
        <div className="relative z-10">
          <Badge className="mb-5">
            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-primary" />
            Service business management platform
          </Badge>
          <DisplayHeading id="hero-title" className="max-w-2xl text-4xl sm:text-5xl">
            Your business,
            <br />
            online and organised.
          </DisplayHeading>
          <BodyText className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg sm:leading-8">
            NL BizFlow is being developed to help small service businesses create a professional
            website and organise their services, customer requests and appointments in one place.
          </BodyText>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/sign-in"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-primary bg-primary px-5 text-base font-semibold text-primary-foreground"
            >
              Get started
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3 font-semibold text-dark underline-offset-4 transition-colors hover:text-muted-foreground hover:underline"
            >
              Explore features
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Account registration is planned for a later phase.
          </p>
        </div>
        <div className="min-w-0">
          <OwnerWorkspacePreview />
        </div>
      </Container>
    </section>
  );
}

function ProblemSolutionSection() {
  return (
    <section
      id="challenges"
      aria-label="Challenges for small service businesses"
      className="scroll-mt-24 bg-surface py-16 sm:py-20"
    >
      <Container className="space-y-9">
        <SectionHeader
          title="Running a service business involves a lot of moving parts."
          description="Small service owners often balance customer communication, schedules and business information across different tools."
          className="max-w-3xl"
        />
        <Grid columns={4} gap="md">
          {challenges.map(({ title, description, Icon }) => (
            <Card key={title} className="h-full">
              <span className="mb-4 flex size-10 items-center justify-center rounded-xl bg-light-grey text-dark">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <Subheading className="text-base">{title}</Subheading>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </Card>
          ))}
        </Grid>
        <div className="rounded-2xl border border-border bg-background p-6 sm:p-8">
          <Badge variant="info">The idea behind NL BizFlow</Badge>
          <p className="mt-4 max-w-4xl font-heading text-xl font-semibold leading-8 text-dark sm:text-2xl">
            Bring the building blocks together: a business website, service details and the day-to-day
            customer workflows a small service business plans to manage.
          </p>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
            These are planned capabilities. The platform is in development and these workflows are
            not yet available.
          </p>
        </div>
      </Container>
    </section>
  );
}

function FeatureSection() {
  return (
    <section
      id="features"
      aria-label="Planned product features"
      className="scroll-mt-24 bg-background py-16 sm:py-20"
    >
      <Container className="space-y-9">
        <SectionHeader
          title="A practical toolkit for your service business."
          description="The capabilities below describe the intended product direction; they are not currently operational."
          action={<Badge variant="warning">Planned capabilities</Badge>}
          className="max-w-4xl"
        />
        <Grid columns={4} gap="md">
          {features.map(({ title, description, Icon }) => (
            <article key={title} className="h-full">
              <Card className="h-full transition-shadow duration-150 hover:shadow-md">
                <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/25 text-dark">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="font-heading text-base font-semibold text-dark">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
              </Card>
            </article>
          ))}
        </Grid>
      </Container>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-label="Planned product workflow"
      className="scroll-mt-24 bg-surface py-16 sm:py-20"
    >
      <Container className="space-y-9">
        <SectionHeader
          title="From business idea to an organised online presence."
          description="A simple, planned workflow designed for business owners, not developers."
          action={<Badge>Planned workflow</Badge>}
          className="max-w-4xl"
        />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {workflow.map((step, index) => (
            <li key={step.title} className="min-w-0">
              <Card className="h-full p-5">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-dark">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-heading text-base font-semibold text-dark">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
              </Card>
            </li>
          ))}
        </ol>
        <p className="text-sm leading-6 text-muted-foreground">
          Account creation, business setup and publishing are planned for later phases.
        </p>
      </Container>
    </section>
  );
}

function ProductPreviewSection() {
  return (
    <section
      id="product-preview"
      aria-label="Illustrative product previews"
      className="scroll-mt-24 bg-light-grey py-16 sm:py-20"
    >
      <Container className="space-y-9">
        <SectionHeader
          title="A first look at the product direction."
          description="These UI concepts help illustrate the intended experience. They are not screenshots of a live dashboard or working features."
          action={<Badge variant="info">Illustrative only</Badge>}
          className="max-w-4xl"
        />
        <div className="grid gap-6 lg:grid-cols-3">
          <OwnerWorkspacePreview />
          <WebsiteTemplatePreview />
          <CustomerRequestPreview />
        </div>
      </Container>
    </section>
  );
}

function WhyChooseSection() {
  return (
    <section
      id="why-nl-bizflow"
      aria-label="Why NL BizFlow is designed for service businesses"
      className="scroll-mt-24 bg-background py-16 sm:py-20"
    >
      <Container className="space-y-9">
        <SectionHeader
          title="Designed around the realities of small service businesses."
          description="An accessible, practical direction for independent providers, home-based services and local businesses."
          className="max-w-4xl"
        />
        <Grid columns={4} gap="md">
          {differentiators.map(({ title, description, Icon }) => (
            <Card key={title} className="h-full">
              <span className="mb-4 flex size-10 items-center justify-center rounded-xl bg-primary/25 text-dark">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <Subheading className="text-base">{title}</Subheading>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </Card>
          ))}
        </Grid>
        <p className="text-sm leading-6 text-muted-foreground">
          NL BizFlow is in development. These points describe the product goals, not available
          features or customer outcomes.
        </p>
      </Container>
    </section>
  );
}

function FinalCallToAction() {
  return (
    <section
      id="get-started"
      aria-labelledby="cta-title"
      className="scroll-mt-24 bg-surface py-12 sm:py-16"
    >
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-dark px-6 py-10 sm:px-10 sm:py-12">
          <span
            aria-hidden="true"
            className="absolute -right-10 -top-20 size-64 rounded-full border-[32px] border-primary/10"
          />
          <div className="relative z-10 max-w-2xl">
            <Badge className="border-white/20 bg-white/10 text-white">In development</Badge>
            <SectionHeading id="cta-title" className="mt-4 text-2xl text-white sm:text-3xl">
              Ready to bring your business online?
            </SectionHeading>
            <BodyText className="mt-3 text-sm text-white/80 sm:text-base">
              NL BizFlow is being built to help you create a business website and organise service
              operations. Account registration is coming in a later phase.
            </BodyText>
            <Link
              href="/sign-in"
              className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl border border-primary bg-primary px-5 text-base font-semibold text-primary-foreground"
            >
              Get started
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background py-10">
      <Container>
        <div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-start">
          <div className="max-w-md">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 rounded-lg font-heading font-bold text-dark"
            >
              <span
                aria-hidden="true"
                className="grid size-8 grid-cols-2 gap-1 rounded-lg bg-dark p-1.5"
              >
                <span className="rounded-sm bg-primary" />
                <span className="rounded-sm bg-surface" />
                <span className="rounded-sm bg-surface" />
                <span className="rounded-sm bg-primary" />
              </span>
              NL BizFlow
            </a>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              A planned service business management platform for creating a business website and
              organising service workflows.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
            {[
              { href: "#home", label: "Home" },
              { href: "#features", label: "Features" },
              { href: "#how-it-works", label: "How it works" },
              { href: "#why-nl-bizflow", label: "Why NL BizFlow" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-md font-medium text-muted-foreground hover:text-dark"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="mt-8 border-t border-border pt-5 text-xs text-muted-foreground">
          NL BizFlow · Service business management platform in development.
        </div>
      </Container>
    </footer>
  );
}

export function LandingPage() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-surface px-4 py-2 font-semibold text-dark focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content">
        <HeroSection />
        <ProblemSolutionSection />
        <FeatureSection />
        <HowItWorksSection />
        <ProductPreviewSection />
        <WhyChooseSection />
        <FinalCallToAction />
      </main>
      <SiteFooter />
    </>
  );
}
