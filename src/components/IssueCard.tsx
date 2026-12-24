"use client";

import { ArrowUp, Clock, MapPin } from "lucide-react";
import {
  formatTimestamp,
  getSeverityBadgeClass,
  getStatusPillClass,
  type IssueDTO,
} from "@/types/issue";

interface IssueCardProps {
  issue: IssueDTO;
  hasUpvoted: boolean;
  upvoting: boolean;
  onUpvote: (id: string) => void;
}

export function IssueCard({
  issue,
  hasUpvoted,
  upvoting,
  onUpvote,
}: IssueCardProps) {
  return (
    <article className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80 sm:gap-4 sm:px-5">
      <div className="shrink-0 pt-0.5">
        <button
          type="button"
          onClick={() => onUpvote(issue._id)}
          disabled={upvoting}
          aria-pressed={hasUpvoted}
          title={hasUpvoted ? "Click to remove upvote" : "Upvote this issue"}
          aria-label={
            hasUpvoted
              ? `Remove upvote (${issue.upvotes})`
              : `Upvote issue (${issue.upvotes})`
          }
          className={`flex w-12 flex-col items-center justify-center rounded border px-1.5 py-1.5 text-xs font-medium tabular-nums transition-colors disabled:opacity-60 ${
            hasUpvoted
              ? "border-zinc-900 bg-zinc-900 text-white hover:border-slate-800 hover:bg-slate-800"
              : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
          }`}
        >
          <ArrowUp className="h-3.5 w-3.5" />
          <span className="mt-0.5 leading-none">{issue.upvotes}</span>
        </button>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <h3 className="text-sm font-semibold leading-snug text-zinc-900">
            {issue.title}
          </h3>
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium tabular-nums ${getSeverityBadgeClass(
                issue.severity
              )}`}
            >
              Severity {issue.severity}/10
            </span>
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${getStatusPillClass(
                issue.status
              )}`}
            >
              {issue.status}
            </span>
          </div>
        </div>

        {issue.aiSummary && (
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
            {issue.aiSummary}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-zinc-500">
          <span className="inline-flex items-center rounded border border-zinc-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700">
            {issue.department}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 shrink-0 text-zinc-400" />
            <span className="truncate">
              {issue.location} &middot; {issue.ward}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3 w-3 shrink-0 text-zinc-400" />
            {formatTimestamp(issue.createdAt)}
          </span>
          {issue.reporterName && issue.reporterName !== "Anonymous" && (
            <span className="text-zinc-400">by {issue.reporterName}</span>
          )}
        </div>
      </div>
    </article>
  );
}
