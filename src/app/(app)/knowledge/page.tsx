"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { Markdown } from "@/components/markdown";
import { Chip, Course, Empty, FacultyMark, MarginNote, PageTitle, Row } from "@/components/notebook";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/stores/auth";
import { api, qs } from "@/lib/api";
import type { KnowledgeItem } from "@/lib/types";

export default function LibraryPage() {
  const courses = useAuth((s) => s.courses);
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("");
  const [items, setItems] = useState<KnowledgeItem[] | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      api<KnowledgeItem[]>(`/api/knowledge${qs({ q, course })}`).then(setItems).catch(() => setItems([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, course]);

  return (
    <>
      <PageTitle title="Answer library">
        Questions people in your batch already got stuck on, with answers a teacher has checked. Search here before you ask.
      </PageTitle>
      <Row ruled={false} className="pb-6">
        <div className="max-w-[680px]">
          <div className="relative">
            <MagnifyingGlass className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-pencil" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Try “tree height” or “2NF vs 3NF”"
              aria-label="Search the library"
              className="h-12 pl-11 text-[16.5px]"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[{ code: "", name: "All courses" }, ...courses].map((c) => (
              <Chip key={c.code || "all"} active={course === c.code} onClick={() => setCourse(c.code)}>
                {c.code || c.name}
              </Chip>
            ))}
          </div>
        </div>
      </Row>

      <div className="border-t border-rule" />
      {items === null ? (
        <Row className="py-6"><Skeleton className="h-32" /></Row>
      ) : items.length ? (
        items.map((k) => (
          <Row key={k._id} margin={k.best?.accepted ? <MarginNote tone="ink"><span className="highlight">solved</span></MarginNote> : null} className="py-8">
            <Course code={k.course} topic={k.topic} />
            <Link href={`/doubts/${k._id}`} className="mt-1 block max-w-[40ch] text-[21px] leading-snug font-bold text-ink hover:underline underline-offset-4">
              {k.title}
            </Link>
            {k.best && (
              <div className="mt-4">
                <p className="text-[14px] text-pencil">
                  <span className="font-semibold text-ink">{k.best.author.name}</span> explained
                  {k.best.votes > 0 && <>, {k.best.votes} found it helpful</>}
                </p>
                <div className="mt-2">
                  <Markdown className="text-[15.5px]">{k.best.body}</Markdown>
                </div>
                <div className="mt-3">
                  <FacultyMark state={k.best.moderation} />
                </div>
              </div>
            )}
          </Row>
        ))
      ) : (
        <Empty>Nothing in the library for that yet. If you&apos;re stuck on it, ask it as a new doubt.</Empty>
      )}
    </>
  );
}
