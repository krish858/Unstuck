import { Types } from "mongoose";
import { Doubt } from "@/models/Doubt";
import { Answer } from "@/models/Answer";
import { User } from "@/models/User";
import type { Session } from "@/lib/session";

/** Role-aware overview numbers for the home screen. */
export async function getOverview(session: Session) {
  const me = new Types.ObjectId(session.id);
  if (session.role === "faculty") {
    const [pending, flagged, open, published, helpers] = await Promise.all([
      Answer.countDocuments({ moderation: "pending" }),
      Doubt.countDocuments({ flagged: true }),
      Doubt.countDocuments({ status: { $in: ["open", "claimed"] } }),
      Doubt.countDocuments({ inKnowledgeBase: true }),
      User.countDocuments({ "helper.enabled": true }),
    ]);
    return { role: "faculty", pending, flagged, open, published, helpers };
  }

  const [user, byStatus] = await Promise.all([
    User.findById(me).lean(),
    Doubt.aggregate<{ _id: string; n: number }>([{ $match: { author: me } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);
  const counts = Object.fromEntries(byStatus.map((s) => [s._id, s.n]));
  return {
    role: "student",
    waiting: (counts.open ?? 0) + (counts.claimed ?? 0),
    answered: counts.answered ?? 0,
    resolved: counts.resolved ?? 0,
    reputation: user?.reputation ?? 0,
    helped: user?.stats?.answered ?? 0,
    accepted: user?.stats?.accepted ?? 0,
    helperEnabled: !!user?.helper?.enabled,
  };
}
