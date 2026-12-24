import mongoose, { Model, Schema } from "mongoose";

export const DEPARTMENTS = [
  "PWD",
  "Water",
  "Electricity",
  "Sanitation",
  "General",
] as const;

export const STATUSES = ["Open", "In Progress", "Resolved"] as const;

export type IssueDepartment = (typeof DEPARTMENTS)[number];
export type IssueStatus = (typeof STATUSES)[number];

export interface IIssue {
  title: string;
  description: string;
  location: string;
  ward: string;
  reporterName: string;
  department: IssueDepartment;
  severity: number;
  aiSummary: string;
  status: IssueStatus;
  upvotes: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const IssueSchema = new Schema<IIssue>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    ward: { type: String, required: true, trim: true },
    reporterName: { type: String, default: "Anonymous", trim: true },
    department: { type: String, enum: DEPARTMENTS, default: "General" },
    severity: { type: Number, min: 1, max: 10, default: 5 },
    aiSummary: { type: String, default: "" },
    status: { type: String, enum: STATUSES, default: "Open" },
    upvotes: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export const Issue: Model<IIssue> =
  (mongoose.models.Issue as Model<IIssue> | undefined) ??
  mongoose.model<IIssue>("Issue", IssueSchema);
