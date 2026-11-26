import { Schema, model, models, Types, type InferSchemaType, type Model } from "mongoose";

export const DOUBT_STATUSES = ["open", "claimed", "answered", "resolved", "closed"] as const;
export const TIMELINE_EVENTS = [
  "submitted",
  "claimed",
  "released",
  "answered",
  "accepted",
  "duplicate",
  "flagged",
  "unflagged",
  "published",
  "unpublished",
  "closed",
] as const;

const TimelineSchema = new Schema(
  {
    type: { type: String, enum: TIMELINE_EVENTS, required: true },
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: "User" },
    note: { type: String },
  },
  { _id: false }
);

const DoubtSchema = new Schema(
  {
    // Module 1 — submission
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, maxlength: 8000 },
    course: { type: String, required: true, uppercase: true, index: true },
    topic: { type: String, required: true, trim: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: DOUBT_STATUSES, default: "open", index: true },
    timeline: { type: [TimelineSchema], default: [] },

    // Module 2 — helper matching
    claimedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    claimExpiresAt: { type: Date, default: null },
    answerCount: { type: Number, default: 0 },
    acceptedAnswer: { type: Schema.Types.ObjectId, ref: "Answer", default: null },
    resolvedAt: { type: Date, default: null },

    // Module 3 — moderation & knowledge
    similar: {
      type: [{ doubt: { type: Schema.Types.ObjectId, ref: "Doubt" }, score: Number, _id: false }],
      default: [],
    },
    similarReviewed: { type: Boolean, default: false },
    duplicateOf: { type: Schema.Types.ObjectId, ref: "Doubt", default: null },
    flagged: { type: Boolean, default: false },
    flagReason: { type: String, default: "" },
    inKnowledgeBase: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

DoubtSchema.index({ title: "text", body: "text", topic: "text" }, { weights: { title: 5, topic: 3, body: 1 } });

export type DoubtDoc = InferSchemaType<typeof DoubtSchema> & { _id: Types.ObjectId };
export const Doubt: Model<DoubtDoc> = (models.Doubt as Model<DoubtDoc>) || model<DoubtDoc>("Doubt", DoubtSchema);
