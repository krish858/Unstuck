import * as React from "react";
import { cn } from "@/lib/utils";

/** A textarea that looks like ruled paper; text sits on the lines. */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "ruled flex min-h-32 w-full rounded-md border border-input px-4 text-[15.5px] text-[var(--ink-body)] outline-none transition-colors placeholder:text-pencil/70",
        "[--rule-gap:28px] py-[5px] leading-[28px]",
        "focus:border-ink focus-visible:outline-none focus:shadow-[0_0_0_3px_rgb(31_47_122/0.12)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
