"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

type FieldProps = {
  label?: ReactNode;
  helperText?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
};

function FieldDescription({
  id,
  helperText,
  error,
}: {
  id: string;
  helperText?: ReactNode;
  error?: ReactNode;
}) {
  return (
    <>
      {helperText ? (
        <p id={`${id}-help`} className="text-sm text-muted-foreground">
          {helperText}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive-foreground">
          {error}
        </p>
      ) : null}
    </>
  );
}

function FieldLabel({
  htmlFor,
  label,
  required,
}: {
  htmlFor: string;
  label?: ReactNode;
  required?: boolean;
}) {
  if (!label) return null;

  return (
    <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
      {label}
      {required ? (
        <span aria-hidden="true" className="ml-1 text-destructive-foreground">
          *
        </span>
      ) : null}
    </label>
  );
}

function describedBy(id: string, helperText?: ReactNode, error?: ReactNode) {
  return [
    helperText ? `${id}-help` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ") || undefined;
}

const fieldClass =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-focus-ring focus-visible:ring-2 focus-visible:ring-focus-ring/25 disabled:cursor-not-allowed disabled:bg-light-grey disabled:text-muted-foreground aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/20";

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size">,
    FieldProps {}

export function Input({
  id,
  label,
  helperText,
  error,
  wrapperClassName,
  className,
  required,
  ...props
}: InputProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", wrapperClassName)}>
      <FieldLabel htmlFor={controlId} label={label} required={required} />
      <input
        id={controlId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(controlId, helperText, error)}
        className={cn(fieldClass, className)}
        {...props}
      />
      <FieldDescription id={controlId} helperText={helperText} error={error} />
    </div>
  );
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    FieldProps {}

export function Textarea({
  id,
  label,
  helperText,
  error,
  wrapperClassName,
  className,
  required,
  rows = 4,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", wrapperClassName)}>
      <FieldLabel htmlFor={controlId} label={label} required={required} />
      <textarea
        id={controlId}
        required={required}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(controlId, helperText, error)}
        className={cn(fieldClass, "min-h-28 resize-y", className)}
        {...props}
      />
      <FieldDescription id={controlId} helperText={helperText} error={error} />
    </div>
  );
}

export interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement>,
    FieldProps {}

export function Select({
  id,
  label,
  helperText,
  error,
  wrapperClassName,
  className,
  required,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", wrapperClassName)}>
      <FieldLabel htmlFor={controlId} label={label} required={required} />
      <select
        id={controlId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(controlId, helperText, error)}
        className={cn(fieldClass, "cursor-pointer", className)}
        {...props}
      >
        {children}
      </select>
      <FieldDescription id={controlId} helperText={helperText} error={error} />
    </div>
  );
}

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size">,
    FieldProps {
  label: ReactNode;
}

export function Checkbox({
  id,
  label,
  helperText,
  error,
  wrapperClassName,
  className,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;

  return (
    <div className={cn("space-y-2", wrapperClassName)}>
      <div className="flex items-start gap-3">
        <input
          id={controlId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(controlId, helperText, error)}
          className={cn(
            "mt-0.5 size-4 shrink-0 rounded border-border accent-primary focus-visible:ring-2 focus-visible:ring-focus-ring",
            className,
          )}
          {...props}
        />
        <label htmlFor={controlId} className="text-sm leading-6 text-foreground">
          {label}
        </label>
      </div>
      <div className="pl-7">
        <FieldDescription id={controlId} helperText={helperText} error={error} />
      </div>
    </div>
  );
}

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  id?: string;
  name?: string;
  label: ReactNode;
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  helperText?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function RadioGroup({
  id,
  name,
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  helperText,
  error,
  required,
  disabled,
  className,
}: RadioGroupProps) {
  const generatedId = useId();
  const groupId = id ?? generatedId;

  return (
    <fieldset
      className={cn(
        "space-y-3",
        error ? "rounded-xl border border-destructive p-3" : undefined,
        className,
      )}
      disabled={disabled}
      aria-describedby={describedBy(groupId, helperText, error)}
    >
      <legend className="text-sm font-semibold text-foreground">{label}</legend>
      <div className="space-y-3">
        {options.map((option, index) => {
          const optionId = `${groupId}-${index}`;
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cn(
                "flex items-start gap-3 rounded-xl border border-border p-3",
                "has-[:checked]:border-focus-ring has-[:checked]:bg-primary/10",
                "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
              )}
            >
              <input
                id={optionId}
                type="radio"
                name={name ?? groupId}
                value={option.value}
                required={required}
                disabled={disabled || option.disabled}
                checked={value === undefined ? undefined : value === option.value}
                defaultChecked={
                  value === undefined ? defaultValue === option.value : undefined
                }
                onChange={(event) => {
                  if (event.target.checked) onValueChange?.(event.target.value);
                }}
                className="mt-1 size-4 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <span className="space-y-0.5">
                <span className="block text-sm font-medium text-foreground">
                  {option.label}
                </span>
                {option.description ? (
                  <span className="block text-sm text-muted-foreground">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      <FieldDescription id={groupId} helperText={helperText} error={error} />
    </fieldset>
  );
}
