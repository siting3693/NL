import type { HTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function DisplayHeading({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn(
        "font-heading text-display font-bold tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function PageHeading({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn(
        "font-heading text-page-heading font-bold tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function SectionHeading({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        "font-heading text-xl font-bold leading-snug text-foreground sm:text-2xl",
        className,
      )}
      {...props}
    />
  );
}

export function Subheading({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-heading text-lg font-semibold text-foreground", className)}
      {...props}
    />
  );
}

export function BodyText({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-base leading-7 text-foreground", className)}
      {...props}
    />
  );
}

export function MutedText({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm leading-6 text-muted-foreground", className)}
      {...props}
    />
  );
}

export function Caption({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-xs leading-5 text-muted-foreground", className)}
      {...props}
    />
  );
}

export function FormLabel({
  required,
  children,
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean; children: ReactNode }) {
  return (
    <label
      className={cn("text-sm font-semibold text-foreground", className)}
      {...props}
    >
      {children}
      {required ? (
        <span aria-hidden="true" className="ml-1 text-destructive-foreground">
          *
        </span>
      ) : null}
    </label>
  );
}

export function HelperText({
  error = false,
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement> & { error?: boolean }) {
  return (
    <p
      className={cn(
        "text-sm leading-5",
        error ? "font-medium text-destructive-foreground" : "text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
