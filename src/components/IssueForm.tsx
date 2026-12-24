"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { IssueDTO } from "@/types/issue";

interface IssueFormProps {
  onCreated: (issue: IssueDTO) => void;
}

const INPUT_CLASS =
  "w-full rounded border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-800/10 disabled:bg-zinc-50 disabled:text-zinc-500";

export function IssueForm({ onCreated }: IssueFormProps) {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [ward, setWard] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastLogged, setLastLogged] = useState<IssueDTO | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLastLogged(null);

    if (!title.trim() || !location.trim() || !ward.trim() || !description.trim()) {
      setError("Title, location, ward, and description are required.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          location: location.trim(),
          ward: ward.trim(),
          reporterName: reporterName.trim() || undefined,
          description: description.trim(),
        }),
      });

      const data = (await response.json()) as { issue?: IssueDTO; error?: string };
      if (!response.ok || !data.issue) {
        setError(data.error ?? "Unable to log issue. Please try again.");
        return;
      }

      onCreated(data.issue);
      setLastLogged(data.issue);
      setTitle("");
      setLocation("");
      setWard("");
      setReporterName("");
      setDescription("");
    } catch {
      setError("Network error while submitting report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-md border border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-zinc-900">Report an Issue</h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Submissions are automatically classified by department and severity.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 p-4" noValidate>
        <div>
          <label
            htmlFor="issue-title"
            className="mb-1 block text-xs font-medium text-zinc-700"
          >
            Issue title <span className="text-red-600">*</span>
          </label>
          <input
            id="issue-title"
            type="text"
            required
            disabled={submitting}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Burst water main near bus stop"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div>
            <label
              htmlFor="issue-location"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              Location <span className="text-red-600">*</span>
            </label>
            <input
              id="issue-location"
              type="text"
              required
              disabled={submitting}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Street or landmark"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="issue-ward"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              Ward <span className="text-red-600">*</span>
            </label>
            <input
              id="issue-ward"
              type="text"
              required
              disabled={submitting}
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              placeholder="e.g. Ward 12"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="issue-reporter"
            className="mb-1 block text-xs font-medium text-zinc-700"
          >
            Reporter name{" "}
            <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <input
            id="issue-reporter"
            type="text"
            disabled={submitting}
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
            placeholder="Anonymous"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="issue-description"
            className="mb-1 block text-xs font-medium text-zinc-700"
          >
            Description <span className="text-red-600">*</span>
          </label>
          <textarea
            id="issue-description"
            required
            rows={4}
            disabled={submitting}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the hazard, scope, and impact on residents or traffic."
            className={`${INPUT_CLASS} resize-y`}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {lastLogged && (
          <div className="flex items-start gap-2 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Logged to <strong>{lastLogged.department}</strong> &middot;
              Severity <strong className="tabular-nums">{lastLogged.severity}/10</strong>
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-zinc-500"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Triaging & logging..." : "Submit Report"}
        </button>
      </form>
    </section>
  );
}
