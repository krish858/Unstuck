"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Markdown } from "@/components/markdown";
import { Course, Empty, MarginNote, PageTitle, RedCross, RedTick, Row, plural } from "@/components/notebook";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useModeration, type PendingAnswer } from "@/stores/moderation";
import type { Doubt } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

export default function ModerationPage() {
  return (
    <Suspense>
      <Moderation />
    </Suspense>
  );
}

const tabLabel = (label: string, n: number) => (n ? `${label} (${n})` : label);

function Moderation() {
  const initialTab = useSearchParams().get("tab") ?? "answers";
  const { queue, loading, fetchQueue } = useModeration();
  useEffect(() => {
    fetchQueue().catch((e) => toast.error(e.message));
  }, [fetchQueue]);

  return (
    <>
      <PageTitle
        title="Check answers"
        actions={queue && <Button asChild variant="outline"><Link href="/knowledge">Answer library ({queue.counts.published})</Link></Button>}
      >
        Students answer each other quickly. Your job is to make sure what they learn is right, and to keep the good answers.
      </PageTitle>
      {loading || !queue ? (
        <Row className="py-5"><Skeleton className="h-24" /></Row>
      ) : (
        <Tabs defaultValue={initialTab}>
          <Row ruled={false}>
            <TabsList>
              <TabsTrigger value="answers">{tabLabel("Explanations", queue.counts.pending)}</TabsTrigger>
              <TabsTrigger value="repeats">{tabLabel("Asked before?", queue.counts.repeats)}</TabsTrigger>
              <TabsTrigger value="flags">{tabLabel("Reports", queue.counts.flagged)}</TabsTrigger>
              <TabsTrigger value="publish">{tabLabel("Ready for the library", queue.counts.publishable)}</TabsTrigger>
            </TabsList>
          </Row>

          <TabsContent value="answers">
            {queue.pendingAnswers.length ? (
              queue.pendingAnswers.map((a) => <ReviewRow key={a._id} answer={a} />)
            ) : (
              <Empty>Nothing to check. New explanations will show up here.</Empty>
            )}
          </TabsContent>
          <TabsContent value="repeats">
            {queue.repeats.length ? (
              queue.repeats.map((d) => <RepeatRow key={d._id} doubt={d} />)
            ) : (
              <Empty>No likely repeats. Questions that closely match an earlier one show up here.</Empty>
            )}
          </TabsContent>
          <TabsContent value="flags">
            {queue.flagged.length ? queue.flagged.map((d) => <FlagRow key={d._id} doubt={d} />) : <Empty>No reports.</Empty>}
          </TabsContent>
          <TabsContent value="publish">
            {queue.publishable.length ? (
              queue.publishable.map((d) => <PublishRow key={d._id} doubt={d} />)
            ) : (
              <Empty>Nothing new. Solved doubts with a checked answer can be added to the library.</Empty>
            )}
          </TabsContent>
        </Tabs>
      )}
    </>
  );
}

function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<void>, msg: string) => {
    setBusy(key);
    try {
      await fn();
      toast(msg);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

function DoubtTitle({ d }: { d: { _id: string; title: string; course: string; topic: string } }) {
  return (
    <>
      <Course code={d.course} topic={d.topic} />
      <Link href={`/doubts/${d._id}`} className="mt-1 block text-[17px] font-semibold text-[var(--ink-body)] hover:text-ink hover:underline underline-offset-4">
        {d.title}
      </Link>
    </>
  );
}

function ReviewRow({ answer }: { answer: PendingAnswer }) {
  const moderate = useModeration((s) => s.moderateAnswer);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const { busy, run } = useAction();
  return (
    <Row margin={<MarginNote>{timeAgo(answer.createdAt)}</MarginNote>} className="py-7">
      <DoubtTitle d={answer.doubt} />
      <div className="mt-4 max-w-[720px] border-l-2 border-[var(--rule-strong)] pl-5">
        <p className="text-[14px] text-pencil">
          <span className="font-semibold text-ink">{answer.author.name}</span> ({answer.author.reputation ?? 0} reputation) explained:
        </p>
        <div className={cn("relative mt-2 overflow-hidden", !open && "max-h-44")}>
          <Markdown className="text-[15px]">{answer.body}</Markdown>
          {!open && <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-transparent" />}
        </div>
        <button onClick={() => setOpen(!open)} className="mt-1 text-[14px] text-ink underline underline-offset-4">
          {open ? "Show less" : "Read all of it"}
        </button>
      </div>
      <div className="mt-5 max-w-[720px] space-y-3">
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the student (optional)" className="hand h-11 text-[17px] text-redpen placeholder:font-sans placeholder:text-[15px]" />
        <div className="flex flex-wrap gap-2">
          <Button variant="redpen" size="sm" loading={busy === "approve"} onClick={() => run("approve", () => moderate(answer._id, "approve", note), "Ticked.")}>
            <RedTick className="h-4 w-5 text-current" /> Tick it
          </Button>
          <Button variant="redpen" size="sm" loading={busy === "endorse"} onClick={() => run("endorse", () => moderate(answer._id, "endorse", note), "Marked very good.")}>
            <RedTick double className="h-4 w-7 text-current" /> Very good
          </Button>
          <Button variant="ghost" size="sm" className="text-redpen" loading={busy === "reject"} onClick={() => run("reject", () => moderate(answer._id, "reject", note), "Crossed out.")}>
            <RedCross className="size-4 text-current" /> Cross it out
          </Button>
        </div>
      </div>
    </Row>
  );
}

function RepeatRow({ doubt }: { doubt: Doubt }) {
  const moderate = useModeration((s) => s.moderateDoubt);
  const { busy, run } = useAction();
  return (
    <Row margin={<MarginNote tone="red">asked before?</MarginNote>} className="py-7">
      <DoubtTitle d={doubt} />
      <p className="mt-1 text-[14px] text-pencil">{doubt.author.name} asked {timeAgo(doubt.createdAt)}. It looks a lot like:</p>
      <ul className="mt-3 max-w-[720px] space-y-2">
        {doubt.similar.filter((s) => s.doubt).map((s) => (
          <li key={s.doubt._id} className="flex flex-col gap-2 rounded-md border border-rule p-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <Link href={`/doubts/${s.doubt._id}`} className="font-semibold text-ink hover:underline underline-offset-4">{s.doubt.title}</Link>
              <p className="text-[13.5px] text-pencil">
                {Math.round(s.score * 100)}% the same wording{s.doubt.inKnowledgeBase ? ", already in the library" : ""}
              </p>
            </div>
            <Button
              size="sm"
              variant="redpen"
              loading={busy === s.doubt._id}
              onClick={() => run(s.doubt._id, () => moderate(doubt._id, { action: "duplicate", originalId: s.doubt._id }), "Merged. The student is pointed to the original.")}
            >
              Merge into this one
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="link" className="mt-3" disabled={busy === "keep"} onClick={() => run("keep", () => moderate(doubt._id, { action: "dismiss-repeat" }), "Kept as its own doubt.")}>
        It&apos;s a different question, keep it
      </Button>
    </Row>
  );
}

function FlagRow({ doubt }: { doubt: Doubt }) {
  const moderate = useModeration((s) => s.moderateDoubt);
  const { busy, run } = useAction();
  return (
    <Row margin={<MarginNote tone="red">reported</MarginNote>} className="py-7">
      <DoubtTitle d={doubt} />
      <p className="hand mt-2 text-[18px] text-redpen">“{doubt.flagReason || "No reason given"}”</p>
      <p className="mt-2 line-clamp-3 max-w-[68ch] text-[15px] text-[var(--ink-body)]">{doubt.body}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="destructive" loading={busy === "close"} onClick={() => run("close", () => moderate(doubt._id, { action: "close", note: doubt.flagReason }), "Doubt closed.")}>
          Close the doubt
        </Button>
        <Button size="sm" variant="outline" loading={busy === "dismiss"} onClick={() => run("dismiss", () => moderate(doubt._id, { action: "dismiss-flag" }), "Report dismissed.")}>
          It&apos;s fine, dismiss the report
        </Button>
      </div>
    </Row>
  );
}

function PublishRow({ doubt }: { doubt: Doubt }) {
  const moderate = useModeration((s) => s.moderateDoubt);
  const { busy, run } = useAction();
  return (
    <Row margin={<MarginNote tone="ink"><span className="highlight">solved</span></MarginNote>} className="py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="min-w-0 flex-1">
          <DoubtTitle d={doubt} />
          <p className="mt-1 text-[14px] text-pencil">{plural(doubt.answerCount, "answer")}, solved {timeAgo(doubt.updatedAt)}</p>
        </div>
        <Button size="sm" loading={busy === "p"} onClick={() => run("p", () => moderate(doubt._id, { action: "publish" }), "Added to the library.")}>
          Add to the library
        </Button>
      </div>
    </Row>
  );
}
