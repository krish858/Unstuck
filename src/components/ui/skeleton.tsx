import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("animate-pulse rounded bg-[#e6eaf1]", className)} {...props} />;
}

export { Skeleton };
