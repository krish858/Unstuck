/**
 * MODULE 2 — Peer Helper Service
 * Willing students opt in per course, get a ranked feed of matching doubts,
 * claim one (soft lock), and post explanations.
 */
import { Types } from "mongoose";
import { z } from "zod";
import { Doubt } from "@/models/Doubt";
import { Answer } from "@/models/Answer";
import { User } from "@/models/User";
import { Course } from "@/models/Course";
import { HttpError } from "@/lib/http";
import type { Session } from "@/lib/session";
import { USER_LITE, normalizeClaim } from "./doubt.service";

export const CLAIM_MINUTES = 30;

export const helperProfileSchema = z.object({
  enabled: z.boolean(),
  courses: z.array(z.string().trim().toUpperCase()).max(12),
  bio: z.string().trim().max(200).optional().default(""),
});

export const answerSchema = z.object({
  body: z.string().trim().min(20, "Explanations should be at least 20 characters").max(12000),
});

export async function updateHelperProfile(session: Session, raw: unknown) {
  if (session.role !== "student") throw new HttpError(403, "Faculty don't need a helper profile");
  const input = helperProfileSchema.parse(raw);
  const known = await Course.find({ code: { $in: input.courses } }).distinct("code");
  if (input.enabled && known.length === 0) throw new HttpError(400, "Pick at least one course you can help with");
  const user = await User.findByIdAndUpdate(
    session.id,
    { helper: { enabled: input.enabled, courses: known, bio: input.bio } },
    { new: true }
  ).lean();
  return user;
}

async function loadHelper(session: Session) {
  const user = await User.findById(session.id).lean();
  if (!user) throw new HttpError(401, "Please sign in");
  return user;
}

function assertEligible(user: Awaited<ReturnType<typeof loadHelper>>, course: string) {
  if (user.role === "faculty") return;
  if (!user.helper?.enabled) throw new HttpError(403, "Turn on helper mode to answer doubts");
  if (!user.helper.courses.includes(course))
    throw new HttpError(403, `Add ${course} to your helper courses to answer this`);
}

/**
 * Helper matching. Score (0–100) combines:
 *  - course match (required)          base 40
 *  - topic familiarity (past answers) +25
 *  - waiting time (urgency)           up to +25
 *  - no answers yet                   +10
 */
export async function getHelperFeed(session: Session, opts: { course?: string; q?: string } = {}) {
  const user = await loadHelper(session);
  if (!user.helper?.enabled || !user.helper.courses.length) return { enabled: false, items: [] };

  const now = new Date();
  const courses = opts.course && user.helper.courses.includes(opts.course) ? [opts.course] : user.helper.courses;
  const filter: Record<string, unknown> = {
    course: { $in: courses },
    author: { $ne: new Types.ObjectId(session.id) },
    duplicateOf: null,
    flagged: false,
    $or: [
      { status: "open" },
      { status: "answered" },
      { status: "claimed", claimExpiresAt: { $lt: now } },
      { status: "claimed", claimedBy: new Types.ObjectId(session.id) },
      { status: "claimed" }, // shown as "being answered" so helpers don't double up
    ],
  };
  if (opts.q) filter.$text = { $search: opts.q };

  const [doubts, myAnswers] = await Promise.all([
    Doubt.find(filter).populate("author", USER_LITE).populate("claimedBy", USER_LITE).sort({ createdAt: -1 }).limit(60).lean(),
    Answer.find({ author: session.id }).select("doubt").lean(),
  ]);

  const answeredDoubtIds = new Set(myAnswers.map((a) => String(a.doubt)));
  const pastTopics = new Set(
    (await Doubt.find({ _id: { $in: myAnswers.map((a) => a.doubt) } }).distinct("topic")).map((t) => t.toLowerCase())
  );

  const items = doubts
    .map(normalizeClaim)
    .filter((d) => !answeredDoubtIds.has(String(d._id)))
    .map((d) => {
      const reasons: string[] = [`You help with ${d.course}`];
      let match = 40;
      if (pastTopics.has(d.topic.toLowerCase())) {
        match += 25;
        reasons.push(`You've explained ${d.topic} before`);
      }
      const hours = (now.getTime() - new Date(d.createdAt).getTime()) / 36e5;
      match += Math.min(25, Math.round(hours * 4));
      if (hours >= 2 && d.answerCount === 0) reasons.push(`Waiting ${Math.floor(hours)} hours`);
      if (d.answerCount === 0) {
        match += 10;
        reasons.push("No answers yet");
      }
      const claimedByOther =
        d.status === "claimed" && d.claimedBy && String((d.claimedBy as { _id: unknown })._id) !== session.id;
      if (claimedByOther) match -= 30;
      const mine = d.status === "claimed" && !claimedByOther;
      return { ...d, match: Math.max(0, Math.min(100, match)), reasons, mine };
    })
    .sort((a, b) => Number(b.mine) - Number(a.mine) || b.match - a.match);

  return { enabled: true, items };
}

export async function claimDoubt(session: Session, doubtId: string) {
  const user = await loadHelper(session);
  const doubt = await Doubt.findById(doubtId);
  if (!doubt) throw new HttpError(404, "Doubt not found");
  if (String(doubt.author) === session.id) throw new HttpError(400, "You can't claim your own doubt");
  assertEligible(user, doubt.course);

  const now = new Date();
  const lockedByOther =
    doubt.status === "claimed" &&
    doubt.claimExpiresAt &&
    doubt.claimExpiresAt > now &&
    String(doubt.claimedBy) !== session.id;
  if (lockedByOther) throw new HttpError(409, "Someone else is already explaining this one");
  if (!["open", "claimed", "answered"].includes(doubt.status)) throw new HttpError(400, "This doubt is no longer open");

  // Atomic guard against two helpers claiming at the same moment.
  const updated = await Doubt.findOneAndUpdate(
    {
      _id: doubt._id,
      $or: [
        { status: { $in: ["open", "answered"] } },
        { status: "claimed", claimExpiresAt: { $lt: now } },
        { status: "claimed", claimedBy: new Types.ObjectId(session.id) },
      ],
    },
    {
      $set: {
        status: "claimed",
        claimedBy: session.id,
        claimExpiresAt: new Date(now.getTime() + CLAIM_MINUTES * 60_000),
      },
      $push: { timeline: { type: "claimed", by: session.id, at: now } },
    },
    { new: true }
  ).lean();
  if (!updated) throw new HttpError(409, "Someone else just claimed this");
  return updated;
}

export async function releaseClaim(session: Session, doubtId: string) {
  const doubt = await Doubt.findOne({ _id: doubtId, claimedBy: session.id, status: "claimed" });
  if (!doubt) throw new HttpError(404, "You don't hold a claim on this doubt");
  doubt.status = doubt.answerCount > 0 ? "answered" : "open";
  doubt.claimedBy = null;
  doubt.claimExpiresAt = null;
  doubt.timeline.push({ type: "released", by: new Types.ObjectId(session.id), at: new Date() });
  await doubt.save();
  return doubt.toObject();
}

export async function postAnswer(session: Session, doubtId: string, raw: unknown) {
  const { body } = answerSchema.parse(raw);
  const user = await loadHelper(session);
  const doubt = await Doubt.findById(doubtId);
  if (!doubt) throw new HttpError(404, "Doubt not found");
  if (String(doubt.author) === session.id) throw new HttpError(400, "You can't answer your own doubt");
  if (doubt.status === "closed") throw new HttpError(400, "This doubt is closed");
  assertEligible(user, doubt.course);

  const now = new Date();
  if (
    doubt.status === "claimed" &&
    doubt.claimExpiresAt &&
    doubt.claimExpiresAt > now &&
    String(doubt.claimedBy) !== session.id &&
    user.role !== "faculty"
  )
    throw new HttpError(409, "Another helper is explaining this right now — try again shortly");

  const answer = await Answer.create({
    doubt: doubt._id,
    author: session.id,
    body,
    // Faculty answers skip the moderation queue.
    moderation: user.role === "faculty" ? "endorsed" : "pending",
    moderatedBy: user.role === "faculty" ? session.id : null,
  });

  doubt.answerCount += 1;
  if (doubt.status !== "resolved") doubt.status = "answered";
  doubt.claimedBy = null;
  doubt.claimExpiresAt = null;
  doubt.timeline.push({ type: "answered", by: new Types.ObjectId(session.id), at: now });
  await doubt.save();
  await User.updateOne({ _id: session.id }, { $inc: { "stats.answered": 1 } });

  return Answer.findById(answer._id).populate("author", USER_LITE).lean();
}

export async function toggleVote(session: Session, answerId: string) {
  const answer = await Answer.findById(answerId);
  if (!answer) throw new HttpError(404, "Answer not found");
  if (String(answer.author) === session.id) throw new HttpError(400, "You can't vote on your own answer");
  const me = new Types.ObjectId(session.id);
  const has = answer.votes.some((v) => v.equals(me));
  await Answer.updateOne({ _id: answer._id }, has ? { $pull: { votes: me } } : { $addToSet: { votes: me } });
  await User.updateOne({ _id: answer.author }, { $inc: { reputation: has ? -2 : 2 } });
  return { voted: !has, votes: answer.votes.length + (has ? -1 : 1) };
}
