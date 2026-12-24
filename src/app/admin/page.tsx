"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  DEPARTMENTS,
  STATUSES,
  formatTimestamp,
  getSeverityBadgeClass,
  getStatusPillClass,
  type IssueDTO,
  type IssueStatus,
} from "@/types/issue";

const PASSCODE_STORAGE_KEY = "civicqueue_admin_passcode";

const SELECT_CLASS =
  "rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-800/10";

async function requestAllIssues(
  signal?: AbortSignal
): Promise<{ issues: IssueDTO[] | null; error: string | null }> {
  const response = await fetch("/api/issues?sort=severity", {
    cache: "no-store",
    signal,
  });
  const data = (await response.json()) as {
    issues?: IssueDTO[];
    error?: string;
  };
  if (!response.ok || !data.issues) {
    return { issues: null, error: data.error ?? "Failed to load issues." };
  }
  return { issues: data.issues, error: null };
}

export default function AdminDeskPage() {
  const [hydrated, setHydrated] = useState(false);
  const [passcode, setPasscode] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [issues, setIssues] = useState<IssueDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.sessionStorage.getItem(PASSCODE_STORAGE_KEY);
        if (stored) {
          setPasscode(stored);
          setLoading(true);
        }
      } catch {
        setPasscode(null);
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const reloadIssues = useCallback(async () => {
    setLoading(true);
    try {
      const result = await requestAllIssues();
      setError(result.error);
      if (result.issues) setIssues(result.issues);
    } catch {
      setError("Network error while loading issues.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!passcode) return;
    const controller = new AbortController();
    requestAllIssues(controller.signal)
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
  }, [passcode]);

  function handleUnlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError("Enter the officer passcode to continue.");
      return;
    }
    setAuthError(null);
    try {
      window.sessionStorage.setItem(PASSCODE_STORAGE_KEY, trimmed);
    } catch {
      return;
    }
    setLoading(true);
    setPasscode(trimmed);
    setPasscodeInput("");
  }

  function lockDesk(message?: string) {
    try {
      window.sessionStorage.removeItem(PASSCODE_STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    setPasscode(null);
    setConfirmDeleteId(null);
    setAuthError(message ?? null);
  }

  async function handleStatusChange(id: string, nextStatus: IssueStatus) {
    if (!passcode) return;
    setBusyId(id);
    setError(null);

    try {
      const response = await fetch(`/api/issues/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (response.status === 401) {
        lockDesk("Invalid passcode");
        return;
      }

      const data = (await response.json()) as {
        issue?: IssueDTO;
        error?: string;
      };
      if (!response.ok || !data.issue) {
        setError(data.error ?? "Failed to update status.");
        return;
      }

      const updated = data.issue;
      setIssues((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
    } catch {
      setError("Network error while updating status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!passcode) return;
    setBusyId(id);
    setError(null);

    try {
      const response = await fetch(`/api/issues/${id}`, {
        method: "DELETE",
        headers: {
          "x-admin-passcode": passcode,
        },
      });

      if (response.status === 401) {
        lockDesk("Invalid passcode");
        return;
      }

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Failed to delete issue.");
        return;
      }

      setIssues((prev) => prev.filter((item) => item._id !== id));
      setConfirmDeleteId(null);
    } catch {
      setError("Network error while deleting issue.");
    } finally {
      setBusyId(null);
    }
  }

  const metrics = useMemo(() => {
    const open = issues.filter((i) => i.status === "Open").length;
    const highSeverity = issues.filter((i) => i.severity >= 8).length;
    const resolved = issues.filter((i) => i.status === "Resolved").length;
    return {
      total: issues.length,
      open,
      highSeverity,
      resolved,
    };
  }, [issues]);

  const filteredIssues = useMemo(() => {
    return issues.filter((item) => {
      if (departmentFilter !== "All" && item.department !== departmentFilter) {
        return false;
      }
      if (statusFilter !== "All" && item.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [issues, departmentFilter, statusFilter]);

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading Officer Desk...
      </div>
    );
  }

  if (!passcode) {
    return (
      <div className="mx-auto mt-12 max-w-sm rounded-md border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center gap-2 text-zinc-900">
            <Lock className="h-4 w-4 text-zinc-600" />
            <h1 className="text-sm font-semibold">Officer Desk Access</h1>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Enter the department passcode to manage triage status and remove
            records.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-3.5 p-5">
          <div>
            <label
              htmlFor="admin-passcode"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              Officer passcode
            </label>
            <input
              id="admin-passcode"
              type="password"
              autoFocus
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Enter passcode"
              className="w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-800/10"
            />
          </div>

          {authError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            Unlock Desk
          </button>

          <p className="text-center font-mono text-[11px] text-zinc-500">
            Demo passcode: civic2026
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold text-zinc-900">
            Officer Triage Desk
          </h1>
          <p className="text-xs text-zinc-500">
            Prioritized by severity score. Updates require a valid officer
            passcode.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void reloadIssues()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => lockDesk()}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Lock Desk
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-md border border-zinc-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-zinc-500">Total Issues</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900 tabular-nums">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-zinc-500">Open</p>
          <p className="mt-1 text-2xl font-semibold text-amber-800 tabular-nums">
            {metrics.open}
          </p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-zinc-500">
            High Severity (8+)
          </p>
          <p className="mt-1 text-2xl font-semibold text-red-700 tabular-nums">
            {metrics.highSeverity}
          </p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-zinc-500">Resolved</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-800 tabular-nums">
            {metrics.resolved}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-md border border-zinc-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-zinc-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-semibold text-zinc-900">
              Operations Table
            </h2>
            <span className="text-xs text-zinc-500 tabular-nums">
              {filteredIssues.length} shown
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="admin-filter-department">
              Filter by department
            </label>
            <select
              id="admin-filter-department"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="admin-filter-status">
              Filter by status
            </label>
            <select
              id="admin-filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && issues.length === 0 ? (
          <div className="flex items-center justify-center gap-2 px-4 py-14 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading records...
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="px-4 py-14 text-center text-sm text-zinc-500">
            No issues match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-2.5">Issue &amp; AI Summary</th>
                  <th className="px-3 py-2.5">Ward / Location</th>
                  <th className="px-3 py-2.5">Department</th>
                  <th className="px-3 py-2.5 text-center">Severity</th>
                  <th className="px-3 py-2.5 text-center">Upvotes</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filteredIssues.map((issue) => {
                  const isBusy = busyId === issue._id;
                  const confirmingDelete = confirmDeleteId === issue._id;

                  return (
                    <tr
                      key={issue._id}
                      className="align-top transition-colors hover:bg-slate-50/70"
                    >
                      <td className="max-w-sm px-4 py-3">
                        <div className="font-semibold text-zinc-900">
                          {issue.title}
                        </div>
                        {issue.aiSummary && (
                          <div className="mt-0.5 text-zinc-600">
                            {issue.aiSummary}
                          </div>
                        )}
                        <div className="mt-1 text-[11px] text-zinc-400">
                          {formatTimestamp(issue.createdAt)} &middot;{" "}
                          {issue.reporterName}
                        </div>
                      </td>

                      <td className="px-3 py-3 text-zinc-700">
                        <div className="font-medium text-zinc-900">
                          {issue.ward}
                        </div>
                        <div className="mt-0.5 text-zinc-500">
                          {issue.location}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <span className="inline-flex rounded border border-zinc-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700">
                          {issue.department}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${getSeverityBadgeClass(
                            issue.severity
                          )}`}
                        >
                          {issue.severity}/10
                        </span>
                      </td>

                      <td className="px-3 py-3 text-center font-medium text-zinc-700 tabular-nums">
                        {issue.upvotes}
                      </td>

                      <td className="px-3 py-3">
                        <select
                          aria-label={`Status for ${issue.title}`}
                          value={issue.status}
                          disabled={isBusy}
                          onChange={(e) =>
                            void handleStatusChange(
                              issue._id,
                              e.target.value as IssueStatus
                            )
                          }
                          className={`rounded border px-2 py-1 text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-slate-800/10 disabled:opacity-60 ${getStatusPillClass(
                            issue.status
                          )}`}
                        >
                          {STATUSES.map((item) => (
                            <option
                              key={item}
                              value={item}
                              className="bg-white text-zinc-900"
                            >
                              {item}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3 text-right">
                        {confirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(issue._id)}
                              className="rounded border border-red-600 bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700 disabled:opacity-60"
                            >
                              {isBusy ? "Deleting..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-600 hover:bg-zinc-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(issue._id)}
                            aria-label={`Delete ${issue.title}`}
                            className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
