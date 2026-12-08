"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui";
import type { WebsiteConfiguration } from "@/lib/website/types";
import { WebsiteTemplate } from "./website-template";

type PreviewMode = "desktop" | "mobile";

export function WebsitePreview({
  configuration,
}: {
  configuration: WebsiteConfiguration;
}) {
  const [mode, setMode] = useState<PreviewMode>("desktop");

  return (
    <Card className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Live preview
          </h2>
          <p className="text-sm text-muted-foreground">
            Preview uses your current unpublished editor changes.
          </p>
        </div>
        <div
          className="inline-flex rounded-xl border border-border bg-light-grey p-1"
          role="group"
          aria-label="Preview size"
        >
          {(["desktop", "mobile"] as const).map((previewMode) => (
            <Button
              key={previewMode}
              type="button"
              size="sm"
              variant={mode === previewMode ? "primary" : "ghost"}
              aria-pressed={mode === previewMode}
              onClick={() => setMode(previewMode)}
            >
              {previewMode === "desktop" ? "Desktop" : "Mobile"}
            </Button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-light-grey p-3 sm:p-5">
        <div
          className={
            mode === "mobile"
              ? "mx-auto w-[375px] max-w-full overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
              : "mx-auto w-full max-w-5xl overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
          }
          aria-label={`${mode} website preview`}
        >
          <WebsiteTemplate configuration={configuration} />
        </div>
      </div>
    </Card>
  );
}
