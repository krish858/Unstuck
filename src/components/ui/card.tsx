import * as React from "react";
import { cn } from "@/lib/utils";

/** A plain sheet of paper. Used sparingly — most lists sit directly on ruled rows. */
function Sheet({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-md border bg-sheet", className)} {...props} />;
}

export { Sheet };
