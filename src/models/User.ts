import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["student", "faculty"], default: "student" },
    // Module 2 — peer helper opt-in. A student is an eligible helper for a course
    // when helper.enabled is true and the course code is in helper.courses.
    helper: {
      enabled: { type: Boolean, default: false },
      courses: { type: [String], default: [] },
      bio: { type: String, default: "" },
    },
    reputation: { type: Number, default: 0 },
    stats: {
      asked: { type: Number, default: 0 },
      answered: { type: Number, default: 0 },
      accepted: { type: Number, default: 0 },
      endorsed: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export type UserDoc = InferSchemaType<typeof UserSchema>;
export const User: Model<UserDoc> = (models.User as Model<UserDoc>) || model<UserDoc>("User", UserSchema);
