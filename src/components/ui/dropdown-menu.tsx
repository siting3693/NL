"use client";

import { ChevronDown } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface DropdownMenuItem {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  icon?: ReactNode;
}

export function DropdownMenu({
  label,
  items,
  className,
}: {
  label: string;
  items: DropdownMenuItem[];
  className?: string;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  return (
    <details
      ref={detailsRef}
      onKeyDown={(event) => {
        if (event.key === "Escape" && detailsRef.current?.open) {
          detailsRef.current.open = false;
          detailsRef.current.querySelector("summary")?.focus();
        }
      }}
      className={cn("group relative inline-block", className)}
    >
      <summary
        className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-light-grey focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring [&::-webkit-details-marker]:hidden"
      >
        {label}
        <ChevronDown
          aria-hidden="true"
          className="size-4 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="absolute right-0 z-30 mt-2 min-w-48 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
        {items.map((item) => (
          <button
            type="button"
            key={item.label}
            disabled={item.disabled}
            onClick={() => {
              item.onSelect();
              if (detailsRef.current) {
                detailsRef.current.open = false;
                detailsRef.current.querySelector("summary")?.focus();
              }
            }}
            className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-light-grey focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
    </details>
  );
}
