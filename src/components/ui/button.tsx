import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { CircleNotch } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-[14.5px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[17px]",
  {
    variants: {
      variant: {
        // Ink: the one primary action on a screen
        default: "bg-ink text-white hover:bg-[#18256a] active:bg-[#121c55]",
        // Plain outline, used for secondary actions
        outline: "border border-rule-strong border-[var(--rule-strong)] bg-sheet text-ink hover:border-ink",
        // Text-only, looks like a link
        ghost: "text-ink hover:bg-accent",
        // Faculty red pen
        redpen: "border border-redpen/40 bg-sheet text-redpen hover:bg-redpen hover:text-white",
        destructive: "bg-redpen text-white hover:bg-[#a8221b]",
        link: "h-auto px-0 text-ink underline decoration-[var(--rule-strong)] underline-offset-4 hover:decoration-ink",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 text-[13.5px]",
        lg: "h-12 px-6 text-[16px]",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  children,
  disabled,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp className={cn(buttonVariants({ variant, size, className }))} disabled={disabled || loading} {...props}>
      {asChild ? (
        children
      ) : (
        <>
          {loading && <CircleNotch className="animate-spin" />}
          {children}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
