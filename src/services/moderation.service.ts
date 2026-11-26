/**
 * MODULE 3 — Doubt Moderation & Knowledge
 * Faculty review answers, handle reports, merge repeated questions, and publish
 * resolved doubts into a searchable knowledge repository.
 */
import { Types } from "mongoose";
import { z } from "zod";
import { Doubt } from "@/models/Doubt";
import { Answer } from "@/models/Answer";
import { User } from "@/models/User";
import { HttpError } from "@/lib/http";
import { REPEAT_THRESHOLD } from "@/lib/similarity";
import type { Session } from "@/lib/session";
import { USER_LITE, findSimilar } from "./doubt.service";

const REP = { approved: 10, endorsed: 25, rejected: 0, pending: 0 } as const;

export const moderateAnswerSchema = z.object({
  action: z.enum(["approve", "endorse", "reject"]),
  note: z.string().trim().max(400).optional().default(""),
});

export const moderateDoubtSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("duplicate"), originalId: z.string().min(1) }),
  z.object({ action: z.literal("dismiss-repeat") }),
  z.object({ action: z.literal("dismiss-flag") }),
  z.object({ action: z.literal("close"), note: z.string().max(280).optional() }),
  z.object({ action: z.literal("publish") }),
  z.object({ action: z.literal("unpublish") }),
]);

export async function getModerationQueue() {
  const [pendingAnswers, flagged, repeatCandidates, publishable, published] = await Promise.all([
    Answer.find({ moderation: "pending" })
      .populate("author", USER_LITE)
      .populate("doubt", "title course topic status")
      .sort({ createdAt: 1 })
      .limit(50)
      .lean(),
    Doubt.find({ flagged: true }).populate("author", USER_LITE).sort({ updatedAt: -1 }).lean(),
    Doubt.find({
      similarReviewed: false,
      duplicateOf: null,
      status: { $ne: "closed" },
      "similar.0.score": { $gte: REPEAT_THRESHOLD },
    })
      .populate("author", USER_LITE)
      .populate("similar.doubt", "title course topic status inKnowledgeBase answerCount")
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
    Doubt.find({ status: "resolved", inKnowledgeBase: false, duplicateOf: null })
      .populate("author", USER_LITE)
      .sort({ resolvedAt: -1 })
      .limit(30)
      .lean(),
    Doubt.countDocuments({ inKnowledgeBase: true }),
  ]);

  return {
    pendingAnswers,
    flagged,
    repeats: repeatCandidates,
    publishable,
    counts: {
      pending: pendingAnswers.length,
      flagged: flagged.length,
      repeats: repeatCandidates.length,
      publishable: publishable.length,
      published,
    },
  };
}

export async function moderateAnswer(session: Session, answerId: string, raw: unknown) {
  const { action, note } = moderateAnswerSchema.parse(raw);
  const answer = await Answer.findById(answerId);
  if (!answer) throw new HttpError(404, "Answer not found");

  const next = action === "approve" ? "approved" : action === "endorse" ? "endorsed" : "rejected";
  const delta = REP[next] - REP[answer.moderation];
  answer.moderation = next;
  answer.moderatedBy = new Types.ObjectId(session.id);
  answer.moderationNote = note;
  await answer.save();

  const inc: Record<string, number> = { reputation: delta };
  if (next === "endorsed") inc["stats.endorsed"] = 1;
  if (delta !== 0 || next === "endorsed") await User.updateOne({ _id: answer.author }, { $inc: inc });

  // A rejected accepted answer re-opens the doubt.
  if (next === "rejected" && answer.accepted) {
    answer.accepted = false;
    await answer.save();
    await Doubt.updateOne(
      { _id: answer.doubt },
      { $set: { status: "answered", acceptedAnswer: null, inKnowledgeBase: false } }
    );
  }
  return answer.toObject();
}

export async function moderateDoubt(session: Session, doubtId: string, raw: unknown) {
  const input = moderateDoubtSchema.parse(raw);
  const doubt = await Doubt.findById(doubtId);
  if (!doubt) throw new HttpError(404, "Doubt not found");
  const by = new Types.ObjectId(session.id);
  const at = new Date();

  switch (input.action) {
    case "duplicate": {
      if (input.originalId === doubtId) throw new HttpError(400, "A doubt can't duplicate itself");
      const original = await Doubt.findById(input.originalId);
      if (!original) throw new HttpError(404, "Original doubt not found");
      doubt.duplicateOf = original._id;
      doubt.status = "closed";
      doubt.similarReviewed = true;
      doubt.claimedBy = null;
      doubt.claimExpiresAt = null;
      doubt.timeline.push({ type: "duplicate", by, at, note: original.title });
      break;
    }
    case "dismiss-repeat":
      doubt.similarReviewed = true;
      break;
    case "dismiss-flag":
      doubt.flagged = false;
      doubt.flagReason = "";
      doubt.timeline.push({ type: "unflagged", by, at });
      break;
    case "close":
      doubt.status = "closed";
      doubt.flagged = false;
      doubt.timeline.push({ type: "closed", by, at, note: input.note });
      break;
    case "publish": {
      const usable = await Answer.countDocuments({
        doubt: doubt._id,
        $or: [{ moderation: { $in: ["approved", "endorsed"] } }, { accepted: true, moderation: { $ne: "rejected" } }],
      });
      if (!usable) throw new HttpError(400, "Approve or endorse an answer before publishing");
      doubt.inKnowledgeBase = true;
      doubt.publishedAt = at;
      doubt.timeline.push({ type: "published", by, at });
      break;
    }
    case "unpublish":
      doubt.inKnowledgeBase = false;
      doubt.timeline.push({ type: "unpublished", by, at });
      break;
  }
  await doubt.save();
  return doubt.toObject();
}

/** Knowledge repository search — published doubts with their best explanation. */
export async function searchKnowledge(opts: { q?: string; course?: string }) {
  const filter: Record<string, unknown> = { inKnowledgeBase: true };
  if (opts.course) filter.course = opts.course.toUpperCase();
  if (opts.q?.trim()) filter.$text = { $search: opts.q.trim() };

  const docs = await Doubt.find(filter, opts.q ? { score: { $meta: "textScore" } } : {})
    .sort(opts.q ? { score: { $meta: "textScore" } } : { publishedAt: -1 })
    .limit(40)
    .lean();

  const answers = await Answer.find({ doubt: { $in: docs.map((d) => d._id) }, moderation: { $ne: "rejected" } })
    .populate("author", USER_LITE)
    .lean();
  const rank = { endorsed: 0, approved: 1, pending: 2, rejected: 3 } as const;
  const best = new Map<string, (typeof answers)[number]>();
  for (const a of answers) {
    const k = String(a.doubt);
    const cur = best.get(k);
    const better =
      !cur ||
      rank[a.moderation] < rank[cur.moderation] ||
      (rank[a.moderation] === rank[cur.moderation] && Number(a.accepted) > Number(cur.accepted)) ||
      (rank[a.moderation] === rank[cur.moderation] && a.accepted === cur.accepted && a.votes.length > cur.votes.length);
    if (better) best.set(k, a);
  }

  return docs.map((d) => {
    const b = best.get(String(d._id));
    return {
      _id: d._id,
      title: d.title,
      course: d.course,
      topic: d.topic,
      body: d.body,
      publishedAt: d.publishedAt,
      answerCount: d.answerCount,
      best: b
        ? { body: b.body, author: b.author, moderation: b.moderation, accepted: b.accepted, votes: b.votes.length }
        : null,
    };
  });
}

/** For the moderation UI: re-run similarity against the current corpus for one doubt. */
export async function similarFor(doubtId: string) {
  const d = await Doubt.findById(doubtId).lean();
  if (!d) throw new HttpError(404, "Doubt not found");
  return findSimilar(d, { excludeId: d._id, limit: 5, min: 0.25 });
}
