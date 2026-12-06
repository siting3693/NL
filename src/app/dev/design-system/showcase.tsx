"use client";

import {
  ArrowRight,
  CalendarDays,
  CircleHelp,
  FileText,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  Alert,
  Avatar,
  Badge,
  BodyText,
  Button,
  Card,
  Caption,
  Checkbox,
  Container,
  Dialog,
  Divider,
  DisplayHeading,
  DropdownMenu,
  EmptyState,
  FormLabel,
  HelperText,
  Grid,
  Input,
  LoadingIndicator,
  MetricCard,
  MutedText,
  PageHeading,
  RadioGroup,
  SectionHeader,
  SectionHeading,
  Select,
  Skeleton,
  Stack,
  StatusBadge,
  Subheading,
  Switch,
  Table,
  Textarea,
  Toast,
  Tooltip,
} from "@/components/ui";

const palette = [
  { label: "Primary", value: "#F5C542", className: "bg-primary" },
  { label: "Deep navy", value: "#202B3C", className: "bg-dark" },
  { label: "Warm white", value: "#FFFCF4", className: "bg-background" },
  { label: "White", value: "#FFFFFF", className: "bg-surface" },
  { label: "Light grey", value: "#F3F4F6", className: "bg-light-grey" },
  { label: "Border", value: "#D9DEE5", className: "bg-border" },
  { label: "Success", value: "#3C8C79", className: "bg-success" },
  { label: "Warning", value: "#E69A45", className: "bg-warning" },
  { label: "Alert", value: "#D96B66", className: "bg-error" },
];

const tableRows = [
  { name: "Harbor Cleaning", service: "Office cleaning", state: "Active" },
  { name: "Northside Repairs", service: "Home maintenance", state: "Pending" },
  { name: "Willow Studio", service: "Garden design", state: "Complete" },
];

const tableColumns = [
  {
    key: "business",
    header: "Business",
    rowHeader: true,
    render: (row: (typeof tableRows)[number]) => (
      <span className="font-medium">{row.name}</span>
    ),
  },
  {
    key: "service",
    header: "Service",
    render: (row: (typeof tableRows)[number]) => row.service,
  },
  {
    key: "status",
    header: "Status",
    render: (row: (typeof tableRows)[number]) => {
      const variant =
        row.state === "Active"
          ? "success"
          : row.state === "Pending"
            ? "warning"
            : "neutral";
      return <StatusBadge status={row.state} variant={variant} />;
    },
  },
];

export default function DesignSystemShowcase() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("standard");
  const [menuMessage, setMenuMessage] = useState("Choose a menu action to preview it.");
  const [emptyActionDone, setEmptyActionDone] = useState(false);

  return (
    <main className="min-h-screen bg-background py-8 sm:py-12">
      <a
        href="#showcase-content"
        className="sr-only z-50 rounded-lg bg-surface px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to design system content
      </a>
      <Container className="space-y-10">
        <header className="space-y-4 border-b border-border pb-8">
          <Badge variant="success">Internal development showcase</Badge>
          <DisplayHeading>Design system</DisplayHeading>
          <MutedText className="max-w-2xl text-base">
            NL BizFlow reusable UI foundation. This unlinked route is available in
            development only and demonstrates the components used by the app.
          </MutedText>
        </header>

        <nav aria-label="Showcase sections" className="flex flex-wrap gap-2">
          {[
            ["colors", "Colors"],
            ["typography", "Typography"],
            ["buttons", "Buttons"],
            ["forms", "Forms"],
            ["layout", "Layout"],
            ["feedback", "Feedback"],
            ["dialog-tooltip", "Dialog & tooltip"],
            ["loading-empty", "Loading & empty"],
            ["data-display", "Data display"],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-light-grey"
            >
              {label}
            </a>
          ))}
        </nav>

        <div id="showcase-content" className="space-y-12">
          <section id="colors" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Colour palette"
              description="Semantic tokens from the Modern Warm Professional direction."
            />
            <Grid columns={3} gap="md">
              {palette.map((color) => (
                <Card key={color.label} className="flex items-center gap-4 p-4">
                  <span
                    aria-hidden="true"
                    className={`size-12 shrink-0 rounded-xl border border-border ${color.className}`}
                  />
                  <span>
                    <span className="block text-sm font-semibold text-foreground">
                      {color.label}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {color.value}
                    </span>
                  </span>
                </Card>
              ))}
            </Grid>
          </section>

          <section id="typography" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Typography"
              description="Plus Jakarta Sans for headings; Inter for body and data."
            />
            <Card className="space-y-5">
              <DisplayHeading>Display heading</DisplayHeading>
              <PageHeading>Page heading</PageHeading>
              <SectionHeading>Section heading</SectionHeading>
              <Subheading>Subheading and interface labels</Subheading>
              <BodyText>
                Body text is comfortable to read and works for paragraphs,
                descriptions, and table content.
              </BodyText>
              <MutedText>Muted text for supporting information and helper copy.</MutedText>
              <FormLabel>Form label</FormLabel>
              <HelperText>Helper text for a form field.</HelperText>
              <HelperText error>Error helper text for invalid input.</HelperText>
              <Caption>Small supporting caption</Caption>
            </Card>
          </section>

          <section id="buttons" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Buttons"
              description="Variants, sizes, icons, loading, and disabled states."
            />
            <Card>
              <Stack direction="horizontal" gap="sm" className="items-center">
                <Button startIcon={<Plus aria-hidden="true" className="size-4" />}>
                  Primary
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Destructive</Button>
                <Button size="sm">Small</Button>
                <Button size="lg" endIcon={<ArrowRight aria-hidden="true" className="size-4" />}>
                  Large
                </Button>
                <Button loading>Saving</Button>
                <Button disabled>Disabled</Button>
              </Stack>
            </Card>
          </section>

          <section id="forms" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Form components"
              description="Native form semantics with labels, helper text, and validation states."
            />
            <Grid columns={2} gap="md">
              <Card className="space-y-5">
                <Input
                  label="Business name"
                  placeholder="e.g. Northside Repairs"
                  helperText="This is a standard text input."
                />
                <Input
                  label="Email address"
                  type="email"
                  placeholder="name@example.com"
                  required
                />
                <Input
                  label="Invalid input example"
                  defaultValue="not-an-email"
                  error="Enter a valid email address."
                />
                <Input label="Disabled input" defaultValue="Unavailable" disabled />
                <Textarea
                  label="Description"
                  placeholder="Describe the service..."
                  helperText="Resizable textarea with an associated label."
                />
                <Textarea
                  label="Invalid textarea"
                  defaultValue="Too short"
                  error="Add a little more detail."
                  rows={3}
                />
                <Textarea label="Disabled textarea" defaultValue="Unavailable" disabled />
                <Select label="Service category" defaultValue="repairs">
                  <option value="cleaning">Cleaning</option>
                  <option value="repairs">Repairs</option>
                  <option value="garden">Garden services</option>
                </Select>
                <Select label="Invalid select" defaultValue="" error="Choose a service.">
                  <option value="">Select a service</option>
                  <option value="cleaning">Cleaning</option>
                  <option value="repairs">Repairs</option>
                </Select>
                <Select label="Disabled select" defaultValue="unavailable" disabled>
                  <option value="unavailable">Unavailable</option>
                </Select>
                <Checkbox
                  label="I agree to the sample terms"
                  helperText="Checkboxes remain keyboard-accessible native controls."
                />
                <Checkbox label="Unavailable option" disabled />
              </Card>
              <Card className="space-y-6">
                <RadioGroup
                  label="Choose a service plan"
                  name="showcase-plan"
                  options={[
                    {
                      value: "standard",
                      label: "Standard",
                      description: "For a small service business.",
                    },
                    {
                      value: "plus",
                      label: "Plus",
                      description: "For teams that need more capacity.",
                    },
                  ]}
                  value={selectedPlan}
                  onValueChange={setSelectedPlan}
                />
                <p className="text-sm text-muted-foreground">
                  Selected plan: <strong className="text-foreground">{selectedPlan}</strong>
                </p>
                <Divider />
                <Switch
                  label="Marketing updates"
                  description="Try toggling with mouse, Space, or Enter."
                  checked={marketingEnabled}
                  onCheckedChange={setMarketingEnabled}
                />
                <Switch
                  label="Disabled switch"
                  checked={false}
                  disabled
                  onCheckedChange={() => undefined}
                />
              </Card>
            </Grid>
          </section>

          <section id="layout" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Cards and layout"
              description="Responsive container, card, section header, divider, grid, and stack."
            />
            <Grid columns={3} gap="md">
              <Card>
                <Subheading>Standard card</Subheading>
                <MutedText className="mt-2">
                  Subtle border, warm surface, restrained elevation.
                </MutedText>
              </Card>
              <Card>
                <SectionHeader
                  title="Card with action"
                  description="Section header pattern"
                  action={<Button size="sm" variant="outline">View</Button>}
                />
              </Card>
              <Card className="space-y-4">
                <p className="text-sm font-semibold text-foreground">Divider and stack</p>
                <Divider />
                <Stack direction="horizontal" gap="sm">
                  <Badge>One</Badge>
                  <Badge>Two</Badge>
                  <Badge>Three</Badge>
                </Stack>
              </Card>
            </Grid>
          </section>

          <section id="feedback" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Badges and alerts"
              description="Semantic status is communicated with text and icon, not color alone."
            />
            <Card className="space-y-5">
              <Stack direction="horizontal" gap="sm">
                <Badge>Neutral</Badge>
                <Badge variant="success">Success</Badge>
                <Badge variant="warning">Warning</Badge>
                <Badge variant="error">Error</Badge>
                <Badge variant="info">Information</Badge>
              </Stack>
              <Alert variant="success" title="Changes saved">
                Your sample settings were saved successfully.
              </Alert>
              <Alert variant="warning" title="Review required">
                Check the highlighted fields before continuing.
              </Alert>
              <Alert variant="error" title="Something went wrong">
                The example error state provides a clear explanation.
              </Alert>
              <Alert variant="info" title="Helpful information">
                Alerts remain visible until the context is resolved.
              </Alert>
            </Card>
          </section>

          <section id="dialog-tooltip" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Dialogs and tooltips"
              description="Dialog uses the native modal element for Escape handling and focus management."
            />
            <Card className="flex flex-wrap items-center gap-4">
              <Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
              <Tooltip content="Tooltips are available on hover and keyboard focus.">
                <Button variant="outline" startIcon={<CircleHelp aria-hidden="true" className="size-4" />}>
                  Focus or hover for help
                </Button>
              </Tooltip>
              <Dialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                title="Sample dialog"
                description="This modal is responsive and can be closed with Escape or the action below."
                footer={
                  <>
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={() => setDialogOpen(false)}>Continue</Button>
                  </>
                }
              >
                <p className="text-sm leading-6 text-muted-foreground">
                  The browser handles focus containment and restores focus to the
                  trigger when this dialog closes.
                </p>
              </Dialog>
            </Card>
          </section>

          <section id="loading-empty" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Loading and empty states"
              description="Reusable skeleton, spinner, and empty-state treatments."
            />
            <Grid columns={2}>
              <Card className="space-y-4">
                <LoadingIndicator label="Loading records" />
                <div className="space-y-3" aria-label="Loading content preview">
                  <Skeleton className="h-5 w-2/5" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
              </Card>
              <EmptyState
                icon={<FileText aria-hidden="true" className="size-6" />}
                title="No records yet"
                description="When new sample records are available, they will appear here."
                action={
                  <Stack direction="vertical" gap="sm" className="items-center">
                    <Button
                      onClick={() => setEmptyActionDone(true)}
                      startIcon={<Plus aria-hidden="true" className="size-4" />}
                    >
                      Create example
                    </Button>
                    {emptyActionDone ? (
                      <p role="status" className="text-sm text-muted-foreground">
                        Example action completed.
                      </p>
                    ) : null}
                  </Stack>
                }
              />
            </Grid>
          </section>

          <section id="data-display" className="scroll-mt-8 space-y-5">
            <SectionHeader
              title="Data display"
              description="Responsive table, status badge, metric card, avatar, and dropdown."
            />
            <Grid columns={3}>
              <MetricCard
                label="Open requests"
                value="24"
                trend="up"
                trendLabel="12%"
                description="compared with last week"
                icon={FileText}
              />
              <MetricCard
                label="Customers"
                value="1,284"
                description="sample metric card"
                icon={Users}
              />
              <MetricCard
                label="Appointments"
                value="18"
                trend="down"
                trendLabel="3%"
                description="compared with last week"
                icon={CalendarDays}
              />
            </Grid>
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name="Avery Morgan" />
                <Avatar name="Northside Repairs" size="sm" />
                <Avatar name="Harbor Cleaning" />
                <DropdownMenu
                  label="More actions"
                  items={[
                    { label: "View details", icon: <Search aria-hidden="true" className="size-4" />, onSelect: () => setMenuMessage("Details selected.") },
                    { label: "Edit example", onSelect: () => setMenuMessage("Edit selected.") },
                    { label: "Disabled action", disabled: true, onSelect: () => undefined },
                  ]}
                />
                <span aria-live="polite" className="text-sm text-muted-foreground">
                  {menuMessage}
                </span>
              </div>
              <Table
                caption="Sample businesses and their services"
                columns={tableColumns}
                rows={tableRows}
                getRowKey={(row) => row.name}
              />
              <Table
                caption="Empty table example"
                columns={tableColumns}
                rows={[]}
                getRowKey={(row) => row.name}
                emptyMessage="No businesses to show yet."
              />
            </Card>
          </section>

          <section className="space-y-4">
            <SectionHeader
              title="Toast notification"
              description="Dismiss to verify the notification action."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setToastVisible(true)}
                >
                  Show toast
                </Button>
              }
            />
            {toastVisible ? (
              <Toast
                variant="success"
                title="Saved"
                onDismiss={() => setToastVisible(false)}
              >
                Your sample preference has been saved.
              </Toast>
            ) : null}
          </section>
        </div>

        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          NL BizFlow · Phase 2 component showcase
        </footer>
      </Container>
    </main>
  );
}
