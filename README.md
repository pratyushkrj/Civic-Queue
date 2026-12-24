# CivicQueue

A municipal issue reporting and priority-triage portal built with Next.js (App Router), TypeScript, Tailwind CSS, MongoDB (Mongoose), and the Gemini API. Citizens can log local civic hazards and upvote existing reports, while incoming submissions are automatically routed to the right municipal department and scored by severity for the Officer Desk.

**Live Demo:** `https://<your-vercel-url>.vercel.app`  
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
   git clone [https://github.com/](https://github.com/)<your-username>/civic-queue.git
   cd civic-queue
   npm install
