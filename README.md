# CivicQueue

A municipal issue reporting and priority-triage portal built with Next.js (App Router), TypeScript, Tailwind CSS, MongoDB (Mongoose), and the Gemini API. Citizens can log local civic hazards and upvote existing reports, while incoming submissions are automatically routed to the right municipal department and scored by severity for the Officer Desk.

**Live Demo:** https://civic-queue-eta.vercel.app/
**Officer Desk Demo Passcode:** `civic2026`

## Key Features

### Citizen Portal (`/`)
1. **Automated AI Triage (`POST /api/issues`)**
   - Every new report is processed through `gemini-3.5-flash-lite` using structured JSON output (`responseMimeType: "application/json"`).
   - Automatically assigns a department (`PWD`, `Water`, `Electricity`, `Sanitation`, `General`), a `1-10` severity score, and a short operational summary.
2. **Live Issue Queue & Filtering**
   - Public feed with filtering by department and status (`Open`, `In Progress`, `Resolved`), plus sorting by latest, highest severity, or most upvoted.
3. **Toggleable Community Upvoting**
   - Citizens can upvote or undo an upvote on any issue to surface high-impact local problems.
   - Upvote state is tracked in `localStorage` to prevent accidental duplicate clicks, backed by atomic database increments.

### Officer Desk (`/admin`)
1. **Passcode-Gated Access**
   - Administrative actions are protected by an officer passcode stored in `sessionStorage` on the client and verified server-side on every mutation via the `x-admin-passcode` request header.
2. **Operations Dashboard**
   - Summary strip tracking Total Issues, Open, High Severity (8+), and Resolved counts.
   - Priority-sorted table where officers can update issue status (`Open`, `In Progress`, `Resolved`) or delete spam/duplicate records.

## Tech Stack
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Next.js Route Handlers (REST APIs)
- **Database:** MongoDB Atlas with Mongoose ODM
- **AI Triage:** Google GenAI SDK (`@google/genai`, `gemini-3.5-flash-lite`)
- **Deployment:** Vercel

## Database Schema (MongoDB — `issues` collection)
- `title`: String (required)
- `description`: String (required)
- `location`: String (required)
- `ward`: String (required)
- `reporterName`: String (optional, defaults to `"Anonymous"`)
- `department`: Enum (`PWD`, `Water`, `Electricity`, `Sanitation`, `General`)
- `severity`: Number (`1` to `10`)
- `aiSummary`: String
- `status`: Enum (`Open`, `In Progress`, `Resolved`, defaults to `"Open"`)
- `upvotes`: Number (defaults to `0`)
- `createdAt` / `updatedAt`: Timestamps

## API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/issues` | Public | Fetch issues with optional `department`, `status`, and `sort` query params. |
| `POST` | `/api/issues` | Public | Validate input, run Gemini triage, save to MongoDB, and return `201`. |
| `PATCH` | `/api/issues/[id]` | Public / Officer | Toggle upvotes (`action: "upvote" \| "unupvote"`) or update `status` (requires `x-admin-passcode`). |
| `DELETE` | `/api/issues/[id]` | Officer | Delete an issue by ID (requires `x-admin-passcode`). |

## Local Setup

1. **Clone and install dependencies**
   ```bash
   git clone https://github.com/pratyushkrj/civic-queue.git
   cd civic-queue
   npm install
   ```

2. **Configure environment variables**  
   Create a `.env.local` file in the root directory:
   ```env
   MONGODB_URI=your_mongodb_atlas_connection_string
   GEMINI_API_KEY=your_gemini_api_key
   ADMIN_PASSCODE=civic2026
   ```

3. **(Optional) Seed sample municipal issues**
   ```bash
   npx tsx scripts/seed.ts
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

## Reliability & Security Highlights
- **Graceful AI Fallback:** If the Gemini API times out or returns invalid JSON, `src/lib/triage.ts` falls back to `department: "General"` and `severity: 5` so citizen reports are never dropped.
- **Atomic Upvote Guard:** Upvote and un-upvote operations use MongoDB's `$inc` operator with an `{ upvotes: { $gt: 0 } }` filter on decrements so counts never go negative under concurrent requests.
- **Server-Side Admin Verification:** Status changes and deletions validate `x-admin-passcode` against `process.env.ADMIN_PASSCODE` on the server and return `401` on mismatch.
- **Connection Caching:** `src/lib/db.ts` caches the Mongoose connection across serverless invocations to prevent connection exhaustion on Vercel.
- **Secret Isolation:** `.env.local` is excluded via `.gitignore`, keeping database credentials and API keys out of version control.
