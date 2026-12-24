import { GoogleGenAI } from "@google/genai";
import { DEPARTMENTS, type IssueDepartment } from "@/models/Issue";

export interface TriageResult {
  department: IssueDepartment;
  severity: number;
  aiSummary: string;
}

function isValidDepartment(value: unknown): value is IssueDepartment {
  return (
    typeof value === "string" &&
    (DEPARTMENTS as readonly string[]).includes(value)
  );
}

function truncateWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, maxWords).join(" ");
}

export async function triageIssue(
  title: string,
  description: string,
  location: string
): Promise<TriageResult> {
  const fallback: TriageResult = {
    department: "General",
    severity: 5,
    aiSummary: title,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fallback;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      "Triage this municipal civic issue and respond with JSON only.",
      'Return keys: "department", "severity", "aiSummary".',
      `"department" must be one of: ${DEPARTMENTS.join(", ")}.`,
      '"severity" must be an integer from 1 (minor) to 10 (critical safety hazard).',
      '"aiSummary" must be a concise operational summary of at most 15 words.',
      `Title: ${title}`,
      `Description: ${description}`,
      `Location: ${location}`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const raw = response.text;
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const department = isValidDepartment(parsed.department)
      ? parsed.department
      : "General";

    const numericSeverity = Number(parsed.severity);
    const severity = Number.isFinite(numericSeverity)
      ? Math.min(10, Math.max(1, Math.round(numericSeverity)))
      : 5;

    const aiSummary =
      typeof parsed.aiSummary === "string" && parsed.aiSummary.trim()
        ? truncateWords(parsed.aiSummary, 15)
        : title;

    return { department, severity, aiSummary };
  } catch {
    return fallback;
  }
}
