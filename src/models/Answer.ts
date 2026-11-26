import { Schema, model, models, Types, type InferSchemaType, type Model } from "mongoose";

export const MODERATION_STATES = ["pending", "approved", "endorsed", "rejected"] as const;

const AnswerSchema = new Schema(
  {
    doubt: { type: Schema.Types.ObjectId, ref: "Doubt", required: true, index: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, maxlength: 12000 },
    votes: { type: [Schema.Types.ObjectId], default: [] },
    accepted: { type: Boolean, default: false },
    moderation: { type: String, enum: MODERATION_STATES, default: "pending", index: true },
    moderatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    moderationNote: { type: String, default: "" },
  },
  { timestamps: true }
);

export type AnswerDoc = InferSchemaType<typeof AnswerSchema> & { _id: Types.ObjectId };
export const Answer: Model<AnswerDoc> =
  (models.Answer as Model<AnswerDoc>) || model<AnswerDoc>("Answer", AnswerSchema);
