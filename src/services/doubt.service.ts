/**
 * MODULE 1 — Doubt Submission
 * Students submit course/topic doubts, see likely repeats before posting, and track status.
 */
import { Types } from "mongoose";
import { z } from "zod";
import { Doubt } from "@/models/Doubt";
import { Answer } from "@/models/Answer";
import { User } from "@/models/User";
import { Course } from "@/models/Course";
import { DEFAULT_COURSES } from "@/lib/courses";
import { HttpError } from "@/lib/http";
import { cosine, doubtTokens } from "@/lib/similarity";
import type { Session } from "@/lib/session";

export const USER_LITE = "name role reputation";

export const createDoubtSchema = z.object({
  title: z.string().trim().min(8, "Title should be at least 8 characters").max(160),
  body: z.string().trim().min(15, "Add a bit more detail (15+ characters)").max(8000),
  course: z.string().trim().min(2, "Pick a course"),
  topic: z.string().trim().min(2, "Pick or type a topic").max(60),
});

/** Repeated-question identification: $text narrows candidates, cosine scores them 0–1. */
export async function findSimilar(
  input: { title: string; body?: string; topic?: string; course?: string },
  opts: { excludeId?: Types.ObjectId | string; limit?: number; min?: number } = {}
) {
  const q = [input.title, input.topic].filter(Boolean).join(" ").trim();
  if (q.length < 3) return [];
  const filter: Record<string, unknown> = { $text: { $search: q }, duplicateOf: null };
  if (input.course) filter.course = input.course.toUpperCase();
  if (opts.excludeId) filter._id = { $ne: new Types.ObjectId(String(opts.excludeId)) };

  const candidates = await Doubt.find(filter, { score: { $meta: "textScore" } })
    .select("title body topic course status inKnowledgeBase answerCount")
    .sort({ score: { $meta: "textScore" } })
    .limit(25)
    .lean();

  const mine = doubtTokens(input);
  return candidates
    .map((c) => {
      const score = cosine(mine, doubtTokens(c));
      // Published / resolved answers are more useful to surface — tiny boost.
      const boost = c.inKnowledgeBase ? 0.05 : c.status === "resolved" ? 0.03 : 0;
      return {
        _id: String(c._id),
        title: c.title,
        course: c.course,
        topic: c.topic,
        status: c.status,
        inKnowledgeBase: c.inKnowledgeBase,
        answerCount: c.answerCount,
        score: Math.min(1, Math.round((score + boost) * 100) / 100),
      };
    })
    .filter((c) => c.score >= (opts.min ?? 0.2))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 5);
}

export async function createDoubt(session: Session, raw: unknown) {
  if (session.role !== "student") throw new HttpError(403, "Only students can submit doubts");
  const input = createDoubtSchema.parse(raw);
  await ensureCourses();
  const course = await Course.findOne({ code: input.course.toUpperCase() }).lean();
  if (!course) throw new HttpError(400, "Unknown course");

  const similar = await findSimilar(input, { limit: 3, min: 0.3 });
  const doubt = await Doubt.create({
    ...input,
    course: course.code,
    author: session.id,
    similar: similar.map((s) => ({ doubt: s._id, score: s.score })),
    timeline: [{ type: "submitted", by: session.id }],
  });
  await User.updateOne({ _id: session.id }, { $inc: { "stats.asked": 1 } });
  return doubt.toObject();
}

export async function listMyDoubts(session: Session, status?: string) {
  const filter: Record<string, unknown> = { author: session.id };
  if (status && status !== "all") filter.status = status;
  const doubts = await Doubt.find(filter)
    .sort({ updatedAt: -1 })
    .populate("claimedBy", USER_LITE)
    .populate("author", USER_LITE)
    .lean();
  return doubts.map(normalizeClaim);
}

/** A claim auto-expires; expose the effective status. */
export function normalizeClaim<T extends { status: string; claimExpiresAt?: Date | null; claimedBy?: unknown }>(d: T): T {
  if (d.status === "claimed" && d.claimExpiresAt && new Date(d.claimExpiresAt) < new Date()) {
    return { ...d, status: "open", claimedBy: null, claimExpiresAt: null };
  }
  return d;
}

export async function getDoubtDetail(session: Session, id: string) {
  const doubt = await Doubt.findById(id)
    .populate("author", USER_LITE)
    .populate("claimedBy", USER_LITE)
    .populate("duplicateOf", "title status")
    .populate("similar.doubt", "title course topic status inKnowledgeBase answerCount")
    .populate("timeline.by", "name role")
    .lean();
  if (!doubt) throw new HttpError(404, "Doubt not found");

  const answers = await Answer.find({ doubt: doubt._id })
    .populate("author", USER_LITE)
    .sort({ accepted: -1, createdAt: 1 })
    .lean();

  // Rejected answers are visible only to faculty and the person who wrote them.
  const visible = answers.filter(
    (a) =>
      a.moderation !== "rejected" ||
      session.role === "faculty" ||
      String((a.author as unknown as { _id: Types.ObjectId })._id) === session.id
  );
  const rank = { endorsed: 0, approved: 1, pending: 2, rejected: 3 } as const;
  visible.sort((a, b) =>
    a.accepted !== b.accepted
      ? Number(b.accepted) - Number(a.accepted)
      : rank[a.moderation] - rank[b.moderation] || b.votes.length - a.votes.length
  );

  return { doubt: normalizeClaim(doubt), answers: visible };
}

export async function acceptAnswer(session: Session, doubtId: string, answerId: string) {
  const doubt = await Doubt.findById(doubtId);
  if (!doubt) throw new HttpError(404, "Doubt not found");
  if (String(doubt.author) !== session.id) throw new HttpError(403, "Only the asker can accept an answer");
  if (doubt.status === "closed") throw new HttpError(400, "This doubt is closed");

  const answer = await Answer.findOne({ _id: answerId, doubt: doubt._id });
  if (!answer) throw new HttpError(404, "Answer not found");
  if (answer.moderation === "rejected") throw new HttpError(400, "This answer was rejected by faculty");

  if (doubt.acceptedAnswer && String(doubt.acceptedAnswer) !== answerId) {
    const prev = await Answer.findByIdAndUpdate(doubt.acceptedAnswer, { accepted: false });
    if (prev) await User.updateOne({ _id: prev.author }, { $inc: { reputation: -15, "stats.accepted": -1 } });
  }
  if (!answer.accepted) {
    answer.accepted = true;
    await answer.save();
    await User.updateOne({ _id: answer.author }, { $inc: { reputation: 15, "stats.accepted": 1 } });
  }
  doubt.acceptedAnswer = answer._id;
  doubt.status = "resolved";
  doubt.resolvedAt = new Date();
  doubt.claimedBy = null;
  doubt.claimExpiresAt = null;
  doubt.timeline.push({ type: "accepted", by: new Types.ObjectId(session.id), at: new Date() });
  await doubt.save();
  return doubt.toObject();
}

export async function flagDoubt(session: Session, doubtId: string, reason: string) {
  const doubt = await Doubt.findById(doubtId);
  if (!doubt) throw new HttpError(404, "Doubt not found");
  doubt.flagged = true;
  doubt.flagReason = reason.slice(0, 280) || "Reported";
  doubt.timeline.push({ type: "flagged", by: new Types.ObjectId(session.id), at: new Date(), note: doubt.flagReason });
  await doubt.save();
  return { ok: true };
}

/** A fresh database has no courses: create the default catalogue once, so the app works before seeding. */
async function ensureCourses() {
  if ((await Course.estimatedDocumentCount()) > 0) return;
  try {
    await Course.insertMany(DEFAULT_COURSES, { ordered: false });
  } catch {
    /* another request created them at the same moment: unique codes keep one copy */
  }
}

export async function listCourses() {
  await ensureCourses();
  return Course.find().sort({ code: 1 }).lean();
}
