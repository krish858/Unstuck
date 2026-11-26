import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const CourseSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true },
    topics: { type: [String], default: [] },
  },
  { timestamps: true }
);

export type CourseDoc = InferSchemaType<typeof CourseSchema>;
export const Course: Model<CourseDoc> =
  (models.Course as Model<CourseDoc>) || model<CourseDoc>("Course", CourseSchema);
