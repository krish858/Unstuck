// Shapes returned by the API (serialised JSON).
export type Role = "student" | "faculty";
export type DoubtStatus = "open" | "claimed" | "answered" | "resolved" | "closed";
export type Moderation = "pending" | "approved" | "endorsed" | "rejected";

export type UserLite = { _id: string; name: string; role?: Role; reputation?: number };

export type Me = {
  _id: string;
  name: string;
  email: string;
  role: Role;
  reputation: number;
  helper: { enabled: boolean; courses: string[]; bio: string };
  stats: { asked: number; answered: number; accepted: number; endorsed: number };
};

export type Course = { _id: string; code: string; name: string; topics: string[] };

export type TimelineEvent = { type: string; at: string; by?: UserLite | string; note?: string };

export type Doubt = {
  _id: string;
  title: string;
  body: string;
  course: string;
  topic: string;
  author: UserLite;
  status: DoubtStatus;
  timeline: TimelineEvent[];
  claimedBy: UserLite | null;
  claimExpiresAt: string | null;
  answerCount: number;
  acceptedAnswer: string | null;
  duplicateOf: { _id: string; title: string; status: DoubtStatus } | null;
  similar: { doubt: SimilarDoubt; score: number }[];
  flagged: boolean;
  flagReason: string;
  inKnowledgeBase: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SimilarDoubt = {
  _id: string;
  title: string;
  course: string;
  topic: string;
  status: DoubtStatus;
  inKnowledgeBase: boolean;
  answerCount: number;
  score?: number;
};

export type Answer = {
  _id: string;
  doubt: string;
  author: UserLite;
  body: string;
  votes: string[];
  accepted: boolean;
  moderation: Moderation;
  moderationNote: string;
  createdAt: string;
};

export type FeedItem = Doubt & { match: number; reasons: string[]; mine: boolean };

export type KnowledgeItem = {
  _id: string;
  title: string;
  course: string;
  topic: string;
  body: string;
  publishedAt: string;
  answerCount: number;
  best: { body: string; author: UserLite; moderation: Moderation; accepted: boolean; votes: number } | null;
};
