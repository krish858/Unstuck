import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full min-w-0 rounded-md border border-input bg-sheet px-3.5 text-[15px] text-ink-body text-[var(--ink-body)] outline-none transition-colors placeholder:text-pencil/70",
        "focus:border-ink focus-visible:outline-none focus:shadow-[0_0_0_3px_rgb(31_47_122/0.12)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Input };
