import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Issue, STATUSES, type IssueStatus } from "@/models/Issue";

function isAuthorized(provided: unknown): boolean {
  const expected = process.env.ADMIN_PASSCODE;
  return Boolean(expected) && typeof provided === "string" && provided === expected;
}

function isValidStatus(value: unknown): value is IssueStatus {
  return (
    typeof value === "string" && (STATUSES as readonly string[]).includes(value)
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid issue ID" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    await connectDB();

    if (body.action === "upvote") {
      const issue = await Issue.findByIdAndUpdate(
        id,
        { $inc: { upvotes: 1 } },
        { returnDocument: "after" }
      ).lean();

      if (!issue) {
        return NextResponse.json({ error: "Issue not found" }, { status: 404 });
      }
      return NextResponse.json({ issue });
    }

    if (body.action === "unupvote") {
      const issue = await Issue.findOneAndUpdate(
        { _id: id, upvotes: { $gt: 0 } },
        { $inc: { upvotes: -1 } },
        { returnDocument: "after" }
      ).lean();

      if (issue) {
        return NextResponse.json({ issue });
      }

      const existing = await Issue.findById(id).lean();
      if (!existing) {
        return NextResponse.json({ error: "Issue not found" }, { status: 404 });
      }
      return NextResponse.json({ issue: existing });
    }

    if (body.status !== undefined) {
      const passcode =
        body.adminPasscode ?? request.headers.get("x-admin-passcode");

      if (!isAuthorized(passcode)) {
        return NextResponse.json(
          { error: "Invalid admin passcode" },
          { status: 401 }
        );
      }

      if (!isValidStatus(body.status)) {
        return NextResponse.json(
          { error: `status must be one of: ${STATUSES.join(", ")}` },
          { status: 400 }
        );
      }

      const issue = await Issue.findByIdAndUpdate(
        id,
        { $set: { status: body.status } },
        { returnDocument: "after", runValidators: true }
      ).lean();

      if (!issue) {
        return NextResponse.json({ error: "Issue not found" }, { status: 404 });
      }
      return NextResponse.json({ issue });
    }

    return NextResponse.json(
      { error: "Provide action: 'upvote', 'unupvote', or a valid status" },
      { status: 400 }
    );
  } catch (error) {
    console.error("PATCH /api/issues/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update issue" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid issue ID" }, { status: 400 });
  }

  const passcode = request.headers.get("x-admin-passcode");
  if (!isAuthorized(passcode)) {
    return NextResponse.json(
      { error: "Invalid admin passcode" },
      { status: 401 }
    );
  }

  try {
    await connectDB();
    const issue = await Issue.findByIdAndDelete(id).lean();
    if (!issue) {
      return NextResponse.json({ error: "Issue not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/issues/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete issue" },
      { status: 500 }
    );
  }
}
