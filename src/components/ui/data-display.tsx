import { TrendingDown, TrendingUp } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Badge, type FeedbackVariant } from "./feedback";

export function Avatar({
  name,
  imageUrl,
  size = "md",
  className,
}: {
  name: string;
  imageUrl?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
  const sizes = {
    sm: "size-8 text-xs",
    md: "size-10 text-sm",
    lg: "size-14 text-base",
  };
  const style: CSSProperties | undefined = imageUrl
    ? {
        backgroundImage: `url("${imageUrl.replace(/["\\]/g, "")}")`,
      }
    : undefined;

  return (
    <span
      role="img"
      aria-label={name}
      style={style}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/30 bg-cover bg-center font-semibold text-foreground",
        sizes[size],
        className,
      )}
    >
      {!imageUrl ? initials || "?" : null}
    </span>
  );
}

export function StatusBadge({
  status,
  variant = "neutral",
}: {
  status: string;
  variant?: "neutral" | FeedbackVariant;
}) {
  return <Badge variant={variant}>{status}</Badge>;
}

export interface TableColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "center" | "right";
  rowHeader?: boolean;
  className?: string;
}

export function Table<T>({
  columns,
  rows,
  getRowKey,
  caption,
  emptyMessage = "There is no data to display.",
  className,
}: {
  columns: TableColumn<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string;
  caption: string;
  emptyMessage?: string;
  className?: string;
}) {
  const alignment = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };

  return (
    <div
      className={cn(
        "w-full overflow-x-auto rounded-xl border border-border",
        className,
      )}
    >
      <table className="w-full min-w-[36rem] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-light-grey text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "whitespace-nowrap px-4 py-3",
                  alignment[column.align ?? "left"],
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length ? (
            rows.map((row, index) => (
              <tr
                key={getRowKey(row, index)}
                className="bg-surface transition-colors hover:bg-background"
              >
                {columns.map((column) => {
                  const cellClass = cn(
                    "px-4 py-3 text-foreground",
                    alignment[column.align ?? "left"],
                    column.className,
                  );
                  const content = column.render(row);

                  return column.rowHeader ? (
                    <th
                      key={column.key}
                      scope="row"
                      className={cn(cellClass, "text-left font-medium")}
                    >
                      {content}
                    </th>
                  ) : (
                    <td key={column.key} className={cellClass}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={Math.max(columns.length, 1)}
                className="px-4 py-10 text-center text-muted-foreground"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function MetricCard({
  label,
  value,
  description,
  trend,
  trendLabel,
  icon: Icon,
  className,
}: {
  label: string;
  value: ReactNode;
  description?: string;
  trend?: "up" | "down" | "neutral";
  trendLabel?: string;
  icon?: LucideIcon;
  className?: string;
}) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : null;

  return (
    <article
      className={cn(
        "rounded-2xl border border-border bg-surface p-5 shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon ? (
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/20 text-foreground">
            <Icon aria-hidden="true" className="size-5" />
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-heading text-3xl font-bold leading-tight text-foreground">
        {value}
      </p>
      {description || trendLabel ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {TrendIcon ? (
            <span
              aria-hidden="true"
              className={trend === "up" ? "text-success" : "text-destructive-foreground"}
            >
              <TrendIcon className="inline size-4" />
            </span>
          ) : null}
          {trendLabel ? (
            <span className="font-medium text-foreground">{trendLabel}</span>
          ) : null}
          {description ? (
            <span className="text-muted-foreground">{description}</span>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
