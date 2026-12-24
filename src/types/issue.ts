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
export type SortOption = "latest" | "severity" | "upvotes";

export interface IssueDTO {
  _id: string;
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
  createdAt: string;
  updatedAt: string;
}

export function getStatusPillClass(status: IssueStatus): string {
  switch (status) {
    case "Open":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "In Progress":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "Resolved":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
}

export function getSeverityBadgeClass(severity: number): string {
  if (severity >= 8) {
    return "bg-red-50 text-red-700 border-red-200";
  }
  if (severity >= 5) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  return "bg-zinc-100 text-zinc-700 border-zinc-200";
}

export function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
