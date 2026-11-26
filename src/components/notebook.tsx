/**
 * The notebook vocabulary used across the app.
 *  - Rows sit on ruled lines, with a left margin for handwritten notes.
 *  - Blue ink = students, red pen = faculty, highlighter = solved.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { DoubtStatus, Moderation } from "@/lib/types";

export function Wordmark({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 text-[19px] font-extrabold tracking-[-0.02em] text-ink", className)}>
      <svg viewBox="0 0 28 20" className="h-[18px] w-[25px]" aria-hidden>
        <path
          d="M2 16c4-8 7-12.5 9.5-12.5 2.2 0 .8 6-.8 10.2C13.5 9 16.8 5.4 19 5.4c1.6 0 1.2 3.3.2 6.4 1.4-2.2 3.4-4 6-4.3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Unstuck
    </Link>
  );
}

/** Container with the red margin line. Rows inside align their margin column to it. */
export function Notebook({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("margin-line mx-auto min-h-full w-full max-w-[1100px] px-5 md:px-8 md:[--margin-x:160px] max-md:before:hidden", className)}>
      {children}
    </div>
  );
}

/** A line in the notebook: margin note on the left, content on the right. */
export function Row({
  margin,
  children,
  className,
  ruled = true,
}: {
  margin?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  ruled?: boolean;
}) {
  return (
    <div className={cn("grid gap-x-12 md:grid-cols-[104px_1fr]", ruled && "border-b border-rule", className)}>
      <div className="pt-[2px] md:text-right">{margin}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function PageTitle({ title, children, actions }: { title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <Row ruled={false} className="pt-12 pb-8 md:pt-16">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[60ch]">
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.025em] text-ink sm:text-[40px]">{title}</h1>
          {children && <p className="mt-3 text-[16.5px] leading-relaxed text-pencil">{children}</p>}
        </div>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </div>
    </Row>
  );
}

export function SectionHeading({ children, margin }: { children: React.ReactNode; margin?: React.ReactNode }) {
  return (
    <Row margin={margin} className="pt-10 pb-3">
      <h2 className="text-[19px] font-bold tracking-[-0.01em] text-ink">{children}</h2>
    </Row>
  );
}

type Tone = "ink" | "pencil" | "red";
export function MarginNote({ children, tone = "pencil", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return (
    <span
      className={cn(
        "hand inline-block -rotate-[1.5deg] text-[17px] leading-tight",
        tone === "ink" && "text-ink",
        tone === "pencil" && "text-pencil",
        tone === "red" && "text-redpen",
        className
      )}
    >
      {children}
    </span>
  );
}

/** Handwritten status — how a student would annotate their own question. */
export function StatusNote({ status, className }: { status: DoubtStatus; className?: string }) {
  switch (status) {
    case "open":
      return <MarginNote className={className}>waiting</MarginNote>;
    case "claimed":
      return <MarginNote tone="ink" className={className}>someone&apos;s on it</MarginNote>;
    case "answered":
      return <MarginNote tone="ink" className={className}>answered</MarginNote>;
    case "resolved":
      return (
        <MarginNote tone="ink" className={className}>
          <span className="highlight">solved</span>
        </MarginNote>
      );
    case "closed":
      return <MarginNote tone="red" className={className}>closed</MarginNote>;
  }
}

export function RedTick({ className, double }: { className?: string; double?: boolean }) {
  return (
    <svg viewBox={double ? "0 0 46 28" : "0 0 30 28"} className={cn("text-redpen", double ? "h-6 w-10" : "h-6 w-[26px]", className)} aria-hidden>
      <path d="M2.5 15.5c2.6 2.4 4.8 5.1 6.6 9C12.6 15 18 7 27.5 2" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {double && (
        <path d="M18.5 15.5c2.6 2.4 4.8 5.1 6.6 9C28.6 15 34 7 43.5 2" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function RedCross({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" className={cn("h-5 w-5 text-redpen", className)} aria-hidden>
      <path d="M4 4.5c6 5.5 11.5 11 18 17.5M21.5 3.5C15 9.5 9.5 15.5 4.5 22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Faculty verdict on an explanation, drawn in red pen. */
export function FacultyMark({ state, by }: { state: Moderation; by?: string }) {
  if (state === "pending") return <MarginNote>not checked yet</MarginNote>;
  if (state === "rejected")
    return (
      <span className="inline-flex items-center gap-1.5">
        <RedCross />
        <MarginNote tone="red">needs another look</MarginNote>
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1">
      <RedTick double={state === "endorsed"} />
      <MarginNote tone="red">{state === "endorsed" ? "very good" : "checked"}{by ? ` — ${by}` : ""}</MarginNote>
    </span>
  );
}

export function Course({ code, topic, className }: { code: string; topic?: string; className?: string }) {
  return (
    <span className={cn("text-[13.5px] text-pencil", className)}>
      <span className="font-semibold text-ink">{code}</span>
      {topic && <span className="ml-2">{topic}</span>}
    </span>
  );
}

export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Row ruled={false} className="py-10">
      <p className="hand text-[20px] text-pencil">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </Row>
  );
}

export function Chip({
  active,
  children,
  onClick,
  className,
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded border px-2.5 py-1 text-[14px] transition-colors",
        active ? "border-ink bg-ink text-white" : "border-[var(--rule-strong)] bg-sheet text-pencil hover:border-ink hover:text-ink",
        className
      )}
    >
      {children}
    </button>
  );
}

export function plural(n: number, one: string, many = one + "s") {
  return `${n} ${n === 1 ? one : many}`;
}
