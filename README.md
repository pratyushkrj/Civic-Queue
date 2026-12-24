# CivicQueue

CivicQueue is a municipal civic issue reporting and priority-triage application built with Next.js App Router, MongoDB, and the Gemini API. Residents submit infrastructure and sanitation reports through a public feed, each report is automatically classified by department and severity, and municipal officers manage resolution workflows through a passcode-gated desk.

## Key Features

- **AI-assisted triage with safe fallback:** New submissions are classified into `PWD`, `Water`, `Electricity`, `Sanitation`, or `General` with a 1–10 severity score and a concise operational summary (max 15 words) using `@google/genai` (`gemini-3.5-flash-lite`). If `GEMINI_API_KEY` is missing or the API call fails, triage falls back to `{ department: "General", severity: 5, aiSummary: title }`.
- **Atomic upvoting:** Citizens can endorse existing issues via `PATCH /api/issues/[id]` using MongoDB `$inc`, with client-side deduplication stored in `localStorage`.
- **Passcode-gated Officer Desk:** `/admin` requires the officer passcode (kept in `sessionStorage`), surfaces summary metrics, sorts by severity, and supports status updates and record deletion with `401` lockout handling.

## Tech Stack

- **Framework:** Next.js 16 (App Router) with React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4, `lucide-react`
- **Database:** MongoDB Atlas / Mongoose 9
- **AI SDK:** `@google/genai` (`gemini-3.5-flash-lite`)

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/issues` | Public | List issues. Supports query params `department`, `status`, and `sort` (`latest`, `severity`, `upvotes`). Returns `{ issues }`. |
| `POST` | `/api/issues` | Public | Validate `title`, `description`, `location`, and `ward` (optional `reporterName`), run Gemini triage, persist the issue, and return `201` with `{ issue }`. |
| `PATCH` | `/api/issues/[id]` | Public for upvote / Officer passcode for status | `{ action: "upvote" }` atomically increments `upvotes`. `{ status }` updates status (`Open`, `In Progress`, `Resolved`) after validating `adminPasscode` in body or `x-admin-passcode` header. |
| `DELETE` | `/api/issues/[id]` | Officer passcode | Validates `x-admin-passcode` header against `ADMIN_PASSCODE` and deletes the issue by ID. |

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.local.example` and configure:

   ```env
   MONGODB_URI=your_mongodb_connection_string
   GEMINI_API_KEY=your_gemini_api_key
   ADMIN_PASSCODE=your_admin_passcode
   ```

3. (Optional) Seed sample issues into MongoDB:

   ```bash
   npx tsx scripts/seed.ts
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` for the Public Feed and `http://localhost:3000/admin` for the Officer Desk.
