import {
  AlertCircle,
  CheckCircle2,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import {
  cloneElement,
  isValidElement,
  useId,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils/cn";

export type FeedbackVariant = "success" | "warning" | "error" | "info";

const feedbackStyles: Record<
  FeedbackVariant,
  { className: string; icon: typeof Info }
> = {
  success: {
    className: "border-success/30 bg-success/10",
    icon: CheckCircle2,
  },
  warning: {
    className: "border-warning/40 bg-warning/10",
    icon: TriangleAlert,
  },
  error: {
    className: "border-destructive/30 bg-destructive/10",
    icon: AlertCircle,
  },
  info: {
    className: "border-focus-ring/30 bg-focus-ring/10",
    icon: Info,
  },
};

export function Badge({
  variant = "neutral",
  className,
  children,
}: {
  variant?: "neutral" | FeedbackVariant;
  className?: string;
  children: ReactNode;
}) {
  const styles =
    variant === "neutral"
      ? "border-border bg-light-grey text-foreground"
      : {
          success: "border-success/30 bg-success/10 text-foreground",
          warning: "border-warning/40 bg-warning/10 text-foreground",
          error: "border-destructive/30 bg-destructive/10 text-foreground",
          info: "border-focus-ring/30 bg-focus-ring/10 text-foreground",
        }[variant];

  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: FeedbackVariant;
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  const { className: variantClass, icon: Icon } = feedbackStyles[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-foreground",
        variantClass,
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {children ? (
          <div className="mt-1 text-sm leading-6 text-muted-foreground">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Tooltip({
  content,
  children,
  className,
}: {
  content: string;
  children: ReactNode;
  className?: string;
}) {
  const tooltipId = useId();
  const trigger = isValidElement<{ "aria-describedby"?: string }>(children)
    ? cloneElement(children, {
        "aria-describedby": [
          children.props["aria-describedby"],
          tooltipId,
        ]
          .filter(Boolean)
          .join(" "),
      })
    : (
        <span tabIndex={0} aria-describedby={tooltipId}>
          {children}
        </span>
      );

  return (
    <span className={cn("group relative inline-flex outline-none", className)}>
      {trigger}
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-max max-w-56 -translate-x-1/2 rounded-lg bg-dark px-3 py-2 text-xs font-medium text-white shadow-md group-hover:block group-focus:block group-focus-within:block"
      >
        {content}
      </span>
    </span>
  );
}

export function LoadingIndicator({
  label = "Loading",
  size = "md",
  className,
}: {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = { sm: "size-4", md: "size-6", lg: "size-8" };

  return (
    <span
      role="status"
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-2 text-sm text-muted-foreground",
        className,
      )}
    >
      <LoaderCircle aria-hidden="true" className={cn("animate-spin", sizes[size])} />
      <span>{label}</span>
    </span>
  );
}

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-light-grey", className)}
      {...props}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? (
        <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-light-grey text-muted-foreground">
          {icon}
        </span>
      ) : null}
      <h3 className="font-heading text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
