import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Gap = "sm" | "md" | "lg";

const gaps: Record<Gap, string> = {
  sm: "gap-2",
  md: "gap-4",
  lg: "gap-6",
};

export function Container({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}
      {...props}
    />
  );
}

export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6",
        className,
      )}
      {...props}
    />
  );
}

export function SectionHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="space-y-1">
        <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
          {title}
        </h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return (
    <hr
      aria-orientation="horizontal"
      className={cn("border-0 border-t border-border", className)}
    />
  );
}

export function Grid({
  columns = 2,
  gap = "md",
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { columns?: 1 | 2 | 3 | 4; gap?: Gap }) {
  const columnClass = {
    1: "sm:grid-cols-1",
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 lg:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
  }[columns];

  return (
    <div className={cn("grid grid-cols-1", columnClass, gaps[gap], className)} {...props} />
  );
}

export function Stack({
  direction = "vertical",
  gap = "md",
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  direction?: "horizontal" | "vertical";
  gap?: Gap;
}) {
  return (
    <div
      className={cn(
        "flex",
        direction === "vertical" ? "flex-col" : "flex-row flex-wrap items-center",
        gaps[gap],
        className,
      )}
      {...props}
    />
  );
}
