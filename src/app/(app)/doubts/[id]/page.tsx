"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Flag, ThumbsUp } from "@phosphor-icons/react";
import { Markdown } from "@/components/markdown";
import {
  Course,
  FacultyMark,
  MarginNote,
  Row,
  SectionHeading,
  StatusNote,
  plural,
} from "@/components/notebook";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth, courseName } from "@/stores/auth";
import { useDoubts } from "@/stores/doubts";
import type { Answer, Doubt, Me, UserLite } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

const EVENT: Record<string, string> = {
  submitted: "asked the question",
  claimed: "started writing an explanation",
  released: "stepped back so someone else can answer",
  answered: "posted an explanation",
  accepted: "marked it as solved",
  duplicate: "merged it with an earlier question",
  flagged: "reported it",
  unflagged: "dismissed the report",
  published: "added it to the answer library",
  unpublished: "took it out of the library",
  closed: "closed it",
};

// Things only faculty do are written in red pen.
const FACULTY_EVENTS = new Set(["duplicate", "closed", "published", "unpublished", "unflagged"]);

const minutesLeft = (iso: string | null) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 60000)) : 0);
const nameOf = (by: TimelineBy, me: Me) => (typeof by === "object" && by ? (by._id === me._id ? "You" : by.name) : "Someone");
type TimelineBy = UserLite | string | undefined;

/** One sentence telling this reader where things stand and what to do next. */
function whereThingsStand(doubt: Doubt, answers: Answer[], me: Me, isAuthor: boolean) {
  if (doubt.duplicateOf) return "This was asked before, so it's been merged. The original has the answers.";
  if (doubt.status === "closed") return "Faculty closed this doubt.";
  if (doubt.status === "resolved") return isAuthor ? "You marked this as solved. Nice." : "Solved. The answer that worked is at the top.";
  if (isAuthor) {
    if (doubt.status === "claimed") return `${doubt.claimedBy?.name ?? "A helper"} is writing an explanation for you right now.`;
    if (answers.length) return `You have ${plural(answers.length, "explanation")}. If one makes it click, mark it as the one that solved it.`;
    return "Helpers for this course can see it. You'll find their explanations here.";
  }
  if (me.role === "faculty") return answers.some((a) => a.moderation === "pending") ? "There's an explanation here you haven't checked yet." : "";
  return "";
}

export default function DoubtPage() {
  const { id } = useParams<{ id: string }>();
  const me = useAuth((s) => s.me);
  const courses = useAuth((s) => s.courses);
  const { detail, loadingDetail, fetchDetail } = useDoubts();

  useEffect(() => {
    fetchDetail(id).catch((e) => toast.error(e.message));
  }, [id, fetchDetail]);

  if (!detail || detail.doubt._id !== id || !me) {
    return (
      <Row ruled={false} className="pt-16">
        {loadingDetail ? (
          <>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-4 h-10 w-3/4" />
            <Skeleton className="mt-6 h-32" />
          </>
        ) : (
          <p className="hand text-[20px] text-pencil">Couldn&apos;t find this doubt. It may have been removed.</p>
        )}
      </Row>
    );
  }

  const { doubt, answers } = detail;
  const isAuthor = doubt.author._id === me._id;
  const canAnswer =
    !isAuthor && doubt.status !== "closed" && (me.role === "faculty" || (me.helper.enabled && me.helper.courses.includes(doubt.course)));
  const status = whereThingsStand(doubt, answers, me, isAuthor);
  const similar = (doubt.similar ?? []).filter((s) => s.doubt);

  return (
    <>
      <Row ruled={false} className="pt-8">
        <Link
          href={isAuthor ? "/doubts" : me.role === "faculty" ? "/moderation" : "/help"}
          className="inline-flex items-center gap-1.5 text-[14px] text-pencil hover:text-ink"
        >
          <ArrowLeft className="size-4" /> {isAuthor ? "My doubts" : me.role === "faculty" ? "Check answers" : "Help others"}
        </Link>
      </Row>

      {/* The question */}
      <Row margin={<StatusNote status={doubt.status} className="text-[20px]" />} ruled={false} className="pt-6">
        <Course code={doubt.course} topic={`${courseName(courses, doubt.course)}, ${doubt.topic}`} />
        <h1 className="mt-2 max-w-[30ch] text-[30px] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink sm:text-[36px]">{doubt.title}</h1>
        <p className="mt-3 text-[14.5px] text-pencil">
          {isAuthor ? "You" : doubt.author.name} asked this {timeAgo(doubt.createdAt)}
        </p>
      </Row>
      <Row className="pt-6 pb-8">
        <Markdown>{doubt.body}</Markdown>
        {status && (
          <p className="mt-6 max-w-[62ch] border-l-2 border-ink pl-4 text-[15.5px] text-ink">{status}</p>
        )}
        {doubt.duplicateOf && (
          <Link href={`/doubts/${doubt.duplicateOf._id}`} className="mt-3 inline-block text-[15.5px] font-semibold text-ink underline underline-offset-4">
            Go to “{doubt.duplicateOf.title}”
          </Link>
        )}
      </Row>

      <HelperLine doubt={doubt} me={me} isAuthor={isAuthor} />

      {/* Explanations */}
      <SectionHeading>{answers.length ? plural(answers.length, "explanation") : "No explanations yet"}</SectionHeading>
      {answers.map((a) => (
        <AnswerRow key={a._id} answer={a} doubt={doubt} me={me} isAuthor={isAuthor} />
      ))}

      {canAnswer && <Composer doubtId={doubt._id} />}

      {similar.length > 0 && (
        <>
          <SectionHeading>Similar questions</SectionHeading>
          {similar.map((s) => (
            <Row key={s.doubt._id} margin={<MarginNote>{Math.round(s.score * 100)}% alike</MarginNote>} className="py-4">
              <Link href={`/doubts/${s.doubt._id}`} className="text-[16px] font-semibold text-[var(--ink-body)] hover:text-ink hover:underline underline-offset-4">
                {s.doubt.title}
              </Link>
            </Row>
          ))}
        </>
      )}

      {/* Status tracking */}
      <SectionHeading>History</SectionHeading>
      {doubt.timeline.map((e, i) => (
        <Row key={i} margin={<span className="text-[13.5px] text-pencil">{timeAgo(e.at)}</span>} className="py-3">
          <p className={cn("text-[15px]", FACULTY_EVENTS.has(e.type) ? "text-redpen" : "text-[var(--ink-body)]")}>
            <span className="font-semibold">{nameOf(e.by, me)}</span> {EVENT[e.type] ?? e.type}
            {e.note && <span className="text-pencil">: “{e.note}”</span>}
          </p>
        </Row>
      ))}

      {!isAuthor && me.role === "student" && (
        <Row ruled={false} className="pt-8">
          {doubt.flagged ? (
            <p className="text-[14px] text-redpen">This doubt has been reported and faculty will look at it.</p>
          ) : (
            <ReportDialog doubtId={doubt._id} />
          )}
        </Row>
      )}
    </>
  );
}

function HelperLine({ doubt, me, isAuthor }: { doubt: Doubt; me: Me; isAuthor: boolean }) {
  const { claim, release } = useDoubts();
  const [busy, setBusy] = useState(false);
  if (isAuthor || me.role !== "student" || ["resolved", "closed"].includes(doubt.status)) return null;

  const eligible = me.helper.enabled && me.helper.courses.includes(doubt.course);
  const mine = doubt.status === "claimed" && doubt.claimedBy?._id === me._id;
  const someoneElse = doubt.status === "claimed" && !mine;

  const run = async (fn: () => Promise<void>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      toast(msg);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  let note: React.ReactNode;
  let body: React.ReactNode;
  if (!eligible) {
    note = <MarginNote>know this?</MarginNote>;
    body = (
      <p className="text-[15.5px] text-[var(--ink-body)]">
        Turn on helping for {doubt.course} and you can explain it.{" "}
        <Link href="/help" className="font-semibold text-ink underline underline-offset-4">Choose courses</Link>
      </p>
    );
  } else if (mine) {
    note = <MarginNote tone="ink">it&apos;s yours</MarginNote>;
    body = (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <p className="text-[15.5px] text-[var(--ink-body)]">
          Nobody else can claim this for the next {minutesLeft(doubt.claimExpiresAt)} minutes. Write your explanation below.
        </p>
        <Button variant="link" disabled={busy} onClick={() => run(() => release(doubt._id), "Let go. Others can claim it now.")}>
          Let someone else take it
        </Button>
      </div>
    );
  } else if (someoneElse) {
    note = <MarginNote tone="ink">taken</MarginNote>;
    body = (
      <p className="text-[15.5px] text-[var(--ink-body)]">
        {doubt.claimedBy?.name} is writing an explanation. If they haven&apos;t posted in {minutesLeft(doubt.claimExpiresAt)} minutes, it opens up again.
      </p>
    );
  } else {
    note = <MarginNote tone="ink">can you help?</MarginNote>;
    body = (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button loading={busy} onClick={() => run(() => claim(doubt._id), "Claimed. It's yours for 30 minutes.")}>Claim it</Button>
        <p className="text-[14.5px] text-pencil">Claiming holds it for 30 minutes so two people don&apos;t write the same answer.</p>
      </div>
    );
  }
  return (
    <Row margin={note} className="py-5">
      {body}
    </Row>
  );
}

function AnswerRow({ answer, doubt, me, isAuthor }: { answer: Answer; doubt: Doubt; me: Me; isAuthor: boolean }) {
  const { vote, accept } = useDoubts();
  const [busy, setBusy] = useState(false);
  const voted = answer.votes.includes(me._id);
  const mine = answer.author._id === me._id;
  const who = answer.author.role === "faculty" ? "faculty" : `${answer.author.reputation ?? 0} reputation`;

  return (
    <Row
      margin={answer.accepted ? <MarginNote tone="ink" className="text-[19px]"><span className="highlight">this one solved it</span></MarginNote> : null}
      className={cn("py-6", answer.moderation === "rejected" && "opacity-70")}
    >
      <p className="text-[14.5px] text-pencil">
        <span className="font-semibold text-ink">{mine ? "You" : answer.author.name}</span> ({who}) explained, {timeAgo(answer.createdAt)}
      </p>
      <div className={cn("mt-3", answer.moderation === "rejected" && "crossed-out")}>
        <Markdown>{answer.body}</Markdown>
      </div>

      <div className="mt-4">
        <FacultyMark state={answer.moderation} />
        {answer.moderationNote && <p className="hand mt-1 max-w-[60ch] text-[17px] leading-snug text-redpen">“{answer.moderationNote}”</p>}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          variant={voted ? "default" : "outline"}
          disabled={mine}
          aria-pressed={voted}
          onClick={() => vote(answer._id, me._id).catch((e) => toast.error(e.message))}
        >
          <ThumbsUp weight={voted ? "fill" : "regular"} /> Helpful{answer.votes.length ? ` (${answer.votes.length})` : ""}
        </Button>
        {isAuthor && !answer.accepted && answer.moderation !== "rejected" && doubt.status !== "closed" && (
          <Button
            size="sm"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await accept(doubt._id, answer._id);
                toast("Marked as solved.");
              } catch (e) {
                toast.error((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            This solved it
          </Button>
        )}
      </div>
    </Row>
  );
}

function Composer({ doubtId }: { doubtId: string }) {
  const answer = useDoubts((s) => s.answer);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Row margin={<MarginNote tone="ink">your turn</MarginNote>} className="py-6">
      <form
        className="max-w-[680px] space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await answer(doubtId, body);
            setBody("");
            toast("Explanation posted. A teacher will check it.");
          } catch (err) {
            toast.error((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label htmlFor="explain" className="block text-[15px] font-semibold text-ink">Write an explanation</label>
        <Textarea
          id="explain"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Explain the idea, not just the final answer. Show the step where it usually goes wrong."
          className="min-h-[200px]"
        />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" loading={busy} disabled={body.trim().length < 20}>Post explanation</Button>
          <span className="text-[13.5px] text-pencil">Markdown, tables and code blocks work.</span>
        </div>
      </form>
    </Row>
  );
}

function ReportDialog({ doubtId }: { doubtId: string }) {
  const flag = useDoubts((s) => s.flag);
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-1.5 text-[14px] text-pencil hover:text-redpen">
        <Flag className="size-4" /> Report this doubt
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this doubt</DialogTitle>
          <DialogDescription>Faculty will see your reason. Use this for things like graded assignment answers, spam, or something off-topic.</DialogDescription>
        </DialogHeader>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What's wrong with it?" className="min-h-[112px]" />
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={async () => {
              try {
                await flag(doubtId, reason);
                toast("Reported. Faculty will take a look.");
                setOpen(false);
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          >
            Report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
