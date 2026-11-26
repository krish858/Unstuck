"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { List, SignOut } from "@phosphor-icons/react";
import { Wordmark, Notebook } from "@/components/notebook";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/stores/auth";
import { cn, initials } from "@/lib/utils";
import type { Role } from "@/lib/types";

const NAV: { href: string; label: string; roles: Role[] }[] = [
  { href: "/home", label: "Home", roles: ["student", "faculty"] },
  { href: "/doubts", label: "My doubts", roles: ["student"] },
  { href: "/help", label: "Help others", roles: ["student"] },
  { href: "/moderation", label: "Check answers", roles: ["faculty"] },
  { href: "/knowledge", label: "Answer library", roles: ["student", "faculty"] },
];

function isActive(path: string, href: string) {
  if (href === "/doubts") return path === "/doubts" || (path.startsWith("/doubts/") && path !== "/doubts/new");
  return path === href || path.startsWith(href + "/");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { me, load, logout } = useAuth();
  useEffect(() => {
    load();
  }, [load]);

  const items = NAV.filter((n) => !me || n.roles.includes(me.role));
  const signOut = async () => {
    await logout();
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-sheet">
      <header className="border-b-2 border-double border-[var(--rule-strong)] bg-paper">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center gap-8 px-5 md:px-8">
          <Wordmark href="/home" />
          <nav className="hidden items-center gap-6 md:flex">
            {items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={cn("text-[15px] transition-colors", isActive(path, i.href) ? "scribble font-semibold text-ink" : "text-pencil hover:text-ink")}
              >
                {i.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {me?.role === "student" && path !== "/doubts/new" && (
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link href="/doubts/new">Ask a doubt</Link>
              </Button>
            )}
            {me && (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex size-9 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-sheet text-[13px] font-bold text-ink hover:border-ink">
                  {initials(me.name)}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel>
                    <div className="font-semibold text-ink">{me.name}</div>
                    <div className="text-[13px] text-pencil">
                      {me.role === "faculty" ? "Faculty" : `${me.reputation} reputation`}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={signOut}>
                    <SignOut /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu">
                  <List className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {me?.role === "student" && (
                  <DropdownMenuItem asChild>
                    <Link href="/doubts/new" className="font-semibold text-ink">Ask a doubt</Link>
                  </DropdownMenuItem>
                )}
                {items.map((i) => (
                  <DropdownMenuItem key={i.href} asChild>
                    <Link href={i.href}>{i.label}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <Notebook className="flex-1 pb-24">{children}</Notebook>
      </main>
    </div>
  );
}
