"use client";

import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { FeedbackVariant } from "./feedback";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={() => onOpenChange(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onOpenChange(false);
        }
      }}
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-dark/40"
    >
      <div className="space-y-5 p-5 sm:p-6">
        <header className="space-y-1">
          <h2 id={titleId} className="font-heading text-xl font-bold">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </header>
        {children ? <div>{children}</div> : null}
        {footer ? (
          <footer className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
            {footer}
          </footer>
        ) : null}
      </div>
    </dialog>
  );
}

export function Toast({
  variant = "info",
  title,
  children,
  onDismiss,
  className,
}: {
  variant?: FeedbackVariant;
  title: string;
  children?: ReactNode;
  onDismiss: () => void;
  className?: string;
}) {
  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "warning"
        ? TriangleAlert
        : variant === "error"
          ? AlertCircle
          : Info;

  const styles = {
    success: "border-success/30 bg-success/10",
    warning: "border-warning/40 bg-warning/10",
    error: "border-destructive/30 bg-destructive/10",
    info: "border-focus-ring/30 bg-focus-ring/10",
  };

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex w-full max-w-sm items-start gap-3 rounded-xl border p-4 text-foreground shadow-lg",
        styles[variant],
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {children ? (
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{children}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 hover:bg-black/5"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
