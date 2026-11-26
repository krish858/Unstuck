import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
      <div className="font-mono text-[13px] text-muted-foreground">404</div>
      <h1 className="text-[32px] font-semibold tracking-[-0.03em]">This page got stuck too.</h1>
      <Button asChild><Link href="/">Go home</Link></Button>
    </div>
  );
}
