import * as React from "react";
import { cn } from "@/lib/utils";

interface PageShellProps {
  title: string;
  /** Page-level controls, shown to the right of the title. */
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Page title + scrollable content region for each tab. */
export function PageShell({ title, actions, children, className }: PageShellProps) {
  return (
    <div className={cn("h-full overflow-y-auto scrollbar-thin px-4 pb-10 pt-4 sm:px-8 sm:pt-7", className)}>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex min-h-8 items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {actions}
        </div>
        {children}
      </div>
    </div>
  );
}
