"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Chip, MarginNote, PageTitle, Row } from "@/components/notebook";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/stores/auth";
import { useDraft } from "@/stores/draft";
import { useDoubts } from "@/stores/doubts";
import { api, qs } from "@/lib/api";
import type { SimilarDoubt } from "@/lib/types";

export default function AskPage() {
  const router = useRouter();
  const courses = useAuth((s) => s.courses);
  const draft = useDraft();
  const create = useDoubts((s) => s.create);
  const [similar, setSimilar] = useState<SimilarDoubt[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    useDraft.persist.rehydrate();
  }, []);

  const course = courses.find((c) => c.code === draft.course);

  // Has this been asked before? Checked quietly as the student types.
  useEffect(() => {
    if (draft.title.trim().length < 6) {
      setSimilar([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        setSimilar(
          await api<SimilarDoubt[]>(
            `/api/doubts/similar${qs({ title: draft.title, topic: draft.topic, body: draft.body.slice(0, 400), course: draft.course })}`
          )
        );
      } catch {
        /* the check is a nice-to-have; never block posting */
      }
    }, 450);
    return () => clearTimeout(t);
  }, [draft.title, draft.topic, draft.course, draft.body]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const d = await create({ title: draft.title, body: draft.body, course: draft.course, topic: draft.topic });
      draft.reset();
      toast("Posted. Helpers for " + d.course + " can see it now.");
      router.push(`/doubts/${d._id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <PageTitle title="Ask a doubt">
        Say exactly where you got stuck and what you already tried. The more specific it is, the faster someone can help.
      </PageTitle>

      <Row margin={<MarginNote>which subject?</MarginNote>} className="py-6">
        <div className="grid max-w-[640px] gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Course</Label>
            <Select value={draft.course} onValueChange={(v) => { draft.set("course", v); draft.set("topic", ""); }}>
              <SelectTrigger><SelectValue placeholder="Choose a course" /></SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.code} {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="topic">Topic</Label>
            <Input id="topic" value={draft.topic} onChange={(e) => draft.set("topic", e.target.value)} placeholder="e.g. Recursion" />
          </div>
        </div>
        {course && (
          <div className="mt-3 flex max-w-[640px] flex-wrap gap-1.5">
            {course.topics.map((t) => (
              <Chip key={t} active={draft.topic === t} onClick={() => draft.set("topic", t)}>{t}</Chip>
            ))}
          </div>
        )}
      </Row>

      <Row margin={<MarginNote>what&apos;s the question?</MarginNote>} className="py-6">
        <div className="max-w-[640px] space-y-1.5">
          <Label htmlFor="title">Question</Label>
          <Input
            id="title"
            value={draft.title}
            onChange={(e) => draft.set("title", e.target.value)}
            placeholder="Why does my height() return one less than expected?"
            className="h-12 text-[16.5px]"
            maxLength={160}
          />
          {similar.length > 0 && (
            <div className="mt-4 rounded-md border border-dashed border-[var(--rule-strong)] bg-[#fbfcfe] p-4">
              <p className="hand text-[18px] text-ink">wait, someone may have asked this already</p>
              <ul className="mt-2 space-y-2">
                {similar.map((s) => (
                  <li key={s._id} className="text-[15px]">
                    <Link href={`/doubts/${s._id}`} target="_blank" className="font-semibold text-ink underline decoration-[var(--rule-strong)] underline-offset-4 hover:decoration-ink">
                      {s.title}
                    </Link>
                    <span className="ml-2 text-[13.5px] text-pencil">
                      {s.inKnowledgeBase ? "checked answer in the library" : s.status === "resolved" ? "solved" : s.answerCount ? "has answers" : "not answered yet"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13.5px] text-pencil">If none of these is quite it, go ahead and post yours.</p>
            </div>
          )}
        </div>
      </Row>

      <Row margin={<MarginNote>what did you try?</MarginNote>} className="py-6">
        <div className="max-w-[640px] space-y-1.5">
          <Label htmlFor="body">Details</Label>
          <Textarea
            id="body"
            value={draft.body}
            onChange={(e) => draft.set("body", e.target.value)}
            placeholder="Show your working, or paste the code. Say what you expected and what you got instead."
            className="min-h-[230px]"
          />
          <p className="text-[13.5px] text-pencil">
            You can use Markdown and code blocks. Please don&apos;t ask for graded assignment answers.
          </p>
        </div>
      </Row>

      <Row ruled={false} className="pt-8">
        <div className="flex max-w-[640px] flex-wrap items-center gap-4">
          <Button type="submit" size="lg" loading={busy} disabled={!draft.course || draft.topic.length < 2 || draft.title.length < 8 || draft.body.length < 15}>
            Post doubt
          </Button>
          <span className="text-[14px] text-pencil">Your draft is kept on this device until you post it.</span>
        </div>
      </Row>
    </form>
  );
}
