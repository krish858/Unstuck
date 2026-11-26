import Link from "next/link";
import { Course, Row, StatusNote, plural } from "@/components/notebook";
import type { Doubt } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

/** One doubt written on a line of the notebook. */
export function DoubtRow({ doubt, margin, right, meta }: { doubt: Doubt; margin?: React.ReactNode; right?: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <Row margin={margin ?? <StatusNote status={doubt.status} />} className="py-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="min-w-0 flex-1">
          <Course code={doubt.course} topic={doubt.topic} />
          <Link
            href={`/doubts/${doubt._id}`}
            className="mt-1 block text-[17px] leading-snug font-semibold text-[var(--ink-body)] decoration-[var(--rule-strong)] underline-offset-4 hover:text-ink hover:underline"
          >
            {doubt.title}
          </Link>
          <p className="mt-1.5 text-[14px] text-pencil">
            {meta ?? (
              <>
                Asked {timeAgo(doubt.createdAt)}, {plural(doubt.answerCount, "answer")}
                {doubt.inKnowledgeBase && <>, saved to the library</>}
              </>
            )}
          </p>
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </Row>
  );
}
