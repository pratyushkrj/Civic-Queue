import { NextRequest, NextResponse } from "next/server";
import type { SortOrder } from "mongoose";
import { connectDB } from "@/lib/db";
import { triageIssue } from "@/lib/triage";
import { Issue } from "@/models/Issue";

const SORT_OPTIONS: Record<string, Record<string, SortOrder>> = {
  severity: { severity: -1, createdAt: -1 },
  upvotes: { upvotes: -1, createdAt: -1 },
  latest: { createdAt: -1 },
};

function readRequiredString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = request.nextUrl;
    const department = searchParams.get("department")?.trim();
    const status = searchParams.get("status")?.trim();
    const sortParam = searchParams.get("sort")?.trim() ?? "latest";

    const filter: Record<string, string> = {};
    if (department) filter.department = department;
    if (status) filter.status = status;

    const sort = SORT_OPTIONS[sortParam] ?? SORT_OPTIONS.latest;
    const issues = await Issue.find(filter).sort(sort).lean();

    return NextResponse.json({ issues });
  } catch (error) {
    console.error("GET /api/issues failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch issues" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const title = readRequiredString(body.title);
  const description = readRequiredString(body.description);
  const location = readRequiredString(body.location);
  const ward = readRequiredString(body.ward);

  if (!title || !description || !location || !ward) {
    return NextResponse.json(
      { error: "title, description, location, and ward are required" },
      { status: 400 }
    );
  }

  const reporterName =
    typeof body.reporterName === "string" && body.reporterName.trim()
      ? body.reporterName.trim()
      : undefined;

  try {
    const triage = await triageIssue(title, description, location);
    await connectDB();

    const issue = await Issue.create({
      title,
      description,
      location,
      ward,
      ...(reporterName ? { reporterName } : {}),
      department: triage.department,
      severity: triage.severity,
      aiSummary: triage.aiSummary,
    });

    return NextResponse.json({ issue }, { status: 201 });
  } catch (error) {
    console.error("POST /api/issues failed:", error);
    return NextResponse.json(
      { error: "Failed to create issue" },
      { status: 500 }
    );
  }
}
