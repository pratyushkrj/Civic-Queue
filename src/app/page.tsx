"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { IssueCard } from "@/components/IssueCard";
import { IssueForm } from "@/components/IssueForm";
import {
  DEPARTMENTS,
  STATUSES,
  type IssueDTO,
  type SortOption,
} from "@/types/issue";

const UPVOTED_STORAGE_KEY = "civicqueue_upvoted";

const SELECT_CLASS =
  "rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-800/10";

function loadUpvotedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(UPVOTED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? new Set(parsed.filter((item): item is string => typeof item === "string"))
      : new Set();
  } catch {
    return new Set();
  }
}

function saveUpvotedIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(UPVOTED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    return;
  }
}

async function requestIssues(
  department: string,
  status: string,
  sort: SortOption,
  signal?: AbortSignal
): Promise<{ issues: IssueDTO[] | null; error: string | null }> {
  const params = new URLSearchParams();
  if (department !== "All") params.set("department", department);
  if (status !== "All") params.set("status", status);
  params.set("sort", sort);

  const response = await fetch(`/api/issues?${params.toString()}`, {
    cache: "no-store",
    signal,
  });
  const data = (await response.json()) as {
    issues?: IssueDTO[];
    error?: string;
  };
  if (!response.ok || !data.issues) {
    return { issues: null, error: data.error ?? "Failed to load issue queue." };
  }
  return { issues: data.issues, error: null };
}

export default function PublicFeedPage() {
  const [issues, setIssues] = useState<IssueDTO[]>([]);
  const [department, setDepartment] = useState("All");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState<SortOption>("latest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upvotedIds, setUpvotedIds] = useState<Set<string>>(() => new Set());
  const [upvotingIds, setUpvotingIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const stored = loadUpvotedIds();
    const timer = window.setTimeout(() => {
      setUpvotedIds(stored);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const reloadIssues = useCallback(async () => {
    setLoading(true);
    try {
      const result = await requestIssues(department, status, sort);
      setError(result.error);
      if (result.issues) setIssues(result.issues);
    } catch {
      setError("Network error while loading issues.");
    } finally {
      setLoading(false);
    }
  }, [department, status, sort]);

  useEffect(() => {
    const controller = new AbortController();
    requestIssues(department, status, sort, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setError(result.error);
        if (result.issues) setIssues(result.issues);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("Network error while loading issues.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [department, status, sort]);

  function handleCreated(newIssue: IssueDTO) {
    setIssues((prev) => [
      newIssue,
      ...prev.filter((item) => item._id !== newIssue._id),
    ]);
  }

  async function handleUpvote(id: string) {
    if (upvotingIds.has(id)) return;

    const alreadyUpvoted = upvotedIds.has(id);
    const action = alreadyUpvoted ? "unupvote" : "upvote";
    const previousUpvoted = new Set(upvotedIds);
    const nextUpvoted = new Set(upvotedIds);
    const previousIssue = issues.find((item) => item._id === id);

    if (alreadyUpvoted) {
      nextUpvoted.delete(id);
    } else {
      nextUpvoted.add(id);
    }

    setUpvotedIds(nextUpvoted);
    setUpvotingIds((prev) => new Set(prev).add(id));
    setIssues((prev) =>
      prev.map((item) =>
        item._id === id
          ? {
              ...item,
              upvotes: alreadyUpvoted
                ? Math.max(0, item.upvotes - 1)
                : item.upvotes + 1,
            }
          : item
      )
    );
    saveUpvotedIds(nextUpvoted);

    try {
      const response = await fetch(`/api/issues/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const data = (await response.json()) as { issue?: IssueDTO };
      if (!response.ok || !data.issue) {
        throw new Error("Upvote toggle failed");
      }

      const updated = data.issue;
      setIssues((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
    } catch {
      setUpvotedIds(previousUpvoted);
      saveUpvotedIds(previousUpvoted);
      if (previousIssue) {
        setIssues((prev) =>
          prev.map((item) => (item._id === id ? previousIssue : item))
        );
      }
    } finally {
      setUpvotingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="lg:sticky lg:top-20 lg:col-span-4">
        <IssueForm onCreated={handleCreated} />
      </div>

      <section className="overflow-hidden rounded-md border border-zinc-200 bg-white lg:col-span-8">
        <div className="flex flex-col gap-3 border-b border-zinc-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-baseline gap-2">
            <h1 className="text-sm font-semibold text-zinc-900">
              Live Issue Queue
            </h1>
            <span className="text-xs text-zinc-500 tabular-nums">
              {loading ? "Loading..." : `${issues.length} ${issues.length === 1 ? "issue" : "issues"}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="filter-department">
              Filter by department
            </label>
            <select
              id="filter-department"
              value={department}
              onChange={(e) => {
                setLoading(true);
                setDepartment(e.target.value);
              }}
              className={SELECT_CLASS}
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="filter-status">
              Filter by status
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(e) => {
                setLoading(true);
                setStatus(e.target.value);
              }}
              className={SELECT_CLASS}
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="filter-sort">
              Sort issues
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => {
                setLoading(true);
                setSort(e.target.value as SortOption);
              }}
              className={SELECT_CLASS}
            >
              <option value="latest">Latest</option>
              <option value="severity">Highest Severity</option>
              <option value="upvotes">Most Upvoted</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 sm:px-5">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={() => void reloadIssues()}
              className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-16 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading issue registry...
          </div>
        ) : issues.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <p className="text-sm font-medium text-zinc-800">
              No matching issues found
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {department !== "All" || status !== "All"
                ? "Try clearing the department or status filters."
                : "Submit the first report using the form."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {issues.map((issue) => (
              <IssueCard
                key={issue._id}
                issue={issue}
                hasUpvoted={upvotedIds.has(issue._id)}
                upvoting={upvotingIds.has(issue._id)}
                onUpvote={handleUpvote}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
