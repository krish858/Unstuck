"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DoubtRow } from "@/components/doubt-row";
import { Empty, MarginNote, PageTitle, Row, SectionHeading, plural } from "@/components/notebook";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/stores/auth";
import { useDoubts } from "@/stores/doubts";
import { api } from "@/lib/api";

type StudentStats = { role: "student"; waiting: number; answered: number; resolved: number; reputation: number; helped: number; accepted: number; helperEnabled: boolean };
type FacultyStats = { role: "faculty"; pending: number; flagged: number; open: number; published: number; helpers: number };

export default function HomePage() {
  const me = useAuth((s) => s.me);
  const { mine, fetchMine, loadingMine } = useDoubts();
  const [stats, setStats] = useState<StudentStats | FacultyStats | null>(null);

  useEffect(() => {
    api<StudentStats | FacultyStats>("/api/stats").then(setStats).catch(() => {});
  }, []);
  useEffect(() => {
    if (me?.role === "student") fetchMine();
  }, [me?.role, fetchMine]);

  if (!me || !stats)
    return (
      <Row ruled={false} className="pt-16">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-4 h-5 w-96 max-w-full" />
      </Row>
    );

  if (stats.role === "faculty") {
    const todo = [
      { n: stats.pending, what: plural(stats.pending, "explanation") + " to check", tab: "answers" },
      { n: stats.flagged, what: plural(stats.flagged, "reported doubt"), tab: "flags" },
    ];
    return (
      <>
        <PageTitle title={`Hello, ${me.name}`}>
          {stats.pending + stats.flagged === 0
            ? "Nothing needs you right now."
            : "Students have been busy. Here's what's waiting for your red pen."}
        </PageTitle>
        {todo.map((t) => (
          <Row key={t.tab} margin={t.n > 0 ? <MarginNote tone="red">to do</MarginNote> : <MarginNote>done</MarginNote>} className="py-5">
            <Link href={`/moderation?tab=${t.tab}`} className="text-[18px] font-semibold text-ink hover:underline underline-offset-4">
              {t.what}
            </Link>
          </Row>
        ))}
        <SectionHeading>Across your courses</SectionHeading>
        <Row className="py-5">
          <p className="max-w-[62ch] text-[16px] leading-relaxed text-[var(--ink-body)]">
            {plural(stats.open, "doubt")} still waiting for a helper. {plural(stats.helpers, "student")} {stats.helpers === 1 ? "is" : "are"} helping
            others, and the answer library has {plural(stats.published, "checked answer")}.
          </p>
        </Row>
      </>
    );
  }

  const first = me.name.split(" ")[0];
  const parts: string[] = [];
  if (stats.answered) parts.push(`${plural(stats.answered, "doubt has", "doubts have")} an answer for you to read`);
  if (stats.waiting) parts.push(`${plural(stats.waiting, "doubt is", "doubts are")} still waiting for a helper`);
  const summary = parts.length ? parts.join(", and ") + "." : "Nothing waiting on you. Stuck on something? Ask it.";

  return (
    <>
      <PageTitle title={`Hi ${first}`}>
        {summary.charAt(0).toUpperCase() + summary.slice(1)}
      </PageTitle>

      <SectionHeading>Your recent doubts</SectionHeading>
      {loadingMine && !mine.length ? (
        <Row className="py-5"><Skeleton className="h-14" /></Row>
      ) : mine.length ? (
        <>
          {mine.slice(0, 5).map((d) => <DoubtRow key={d._id} doubt={d} />)}
          {mine.length > 5 && (
            <Row ruled={false} className="pt-4">
              <Link href="/doubts" className="text-[15px] text-ink underline underline-offset-4">See all {mine.length}</Link>
            </Row>
          )}
        </>
      ) : (
        <Empty action={<Button asChild><Link href="/doubts/new">Ask a doubt</Link></Button>}>
          No doubts yet. When something doesn&apos;t click, write it here instead of the group chat.
        </Empty>
      )}

      <SectionHeading>Helping others</SectionHeading>
      <Row margin={!stats.helperEnabled && <MarginNote tone="ink">you could help too</MarginNote>} className="py-5">
        {stats.helperEnabled ? (
          <p className="max-w-[62ch] text-[16px] leading-relaxed text-[var(--ink-body)]">
            You&apos;ve written {plural(stats.helped, "explanation")}, and {stats.accepted} {stats.accepted === 1 ? "was" : "were"} marked as the one that solved it.
            That&apos;s <span className="font-semibold text-ink">{stats.reputation} reputation</span>.{" "}
            <Link href="/help" className="text-ink underline underline-offset-4">See who needs help</Link>
          </p>
        ) : (
          <p className="max-w-[62ch] text-[16px] leading-relaxed text-[var(--ink-body)]">
            If you&apos;re comfortable with a course, switch on helping for it and you&apos;ll see doubts you can explain.{" "}
            <Link href="/help" className="font-semibold text-ink underline underline-offset-4">Choose courses</Link>
          </p>
        )}
      </Row>
    </>
  );
}
