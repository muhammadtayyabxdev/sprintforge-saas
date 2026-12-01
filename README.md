# SprintForge — Multi-Tenant B2B Project & Sprint Management SaaS

**SprintForge** is a production-hardened, multi-tenant B2B project management and sprint collaboration platform built with **TypeScript**, **MongoDB (Replica Set ACID Transactions)**, **Express**, **React 18**, and **Socket.IO**.

---

## System Architecture

```mermaid
flowchart LR
    Client["React 18 + Vite + TanStack Query<br/>Task Drawer + Kanban + Cmd+K + Dark Mode"]
    API["Express API Server<br/>Helmet + Rate Limiter + Zod + Passport"]
    Socket["Socket.IO Server<br/>Session-Bridged Workspace & User Rooms"]
    DB["MongoDB Replica Set<br/>ACID Transactions + Compound Indexes"]

    Client -- "REST (HTTP-only Session Cookie)" --> API
    Client <-- "WebSocket (workspace:<id> / user:<id>)" --> Socket
    API --> DB
    Socket --> DB
```

---

## Core Engineering Highlights

- **Multi-Tenant Workspace Isolation & RBAC:** Workspaces isolate projects, sprints, tasks, subtasks, attachments, comments, notifications, and activity logs. Every endpoint enforces membership lookup (`MemberModel`) and granular permission guards (`OWNER`, `ADMIN`, `MEMBER`).
- **Sprint Planning & Burndown Charts:** Create time-boxed sprints, start/complete iterations with automatic backlog rollover for unfinished tasks, and inspect ideal vs. actual burndown curves.
- **Task Detail Drawer (Inline Editing, Subtasks, Attachments & Real-Time Comments):** Slide-over drawer supporting inline status/priority/assignee/due-date/sprint updates, checklists, magic-byte verified file attachments (`multer`), and live Socket.IO comment threads.
- **Executive Reports & Velocity Analytics (`/reports`):** Recharts-powered Sprint Velocity and Workflow Stage charts, project completion breakdown, team workload throughput table, and CSV export.
- **Commercial Landing Page (`/`) & Password Recovery (`/forgot-password`):** Swiss-monochrome landing experience alongside dedicated Sign-In, Sign-Up, and SHA-256 token-backed password reset routes.
- **In-App Notifications & Activity Audit Log:** User-scoped WebSocket rooms (`user:<id>`) deliver live assignment, status-change, comment, and sprint notifications alongside a persistent workspace audit timeline.
- **Global `Cmd+K` / `Ctrl+K` Command Palette:** Keyboard-first quick switcher to jump between projects, sprints, reports, tasks, or toggle Light/Dark mode.
- **Idempotent Demo Workspace Seeder:** Automatically bootstraps a sample organization (`Acme Engineering`, 3 RBAC team members, 3 projects, 10 tasks across all Kanban stages, subtasks, comments, and notifications) on server start or via `pnpm run seed:demo` — without exposing an unauthenticated demo login bypass route.
- **Security Hardening:**
  - `helmet` HTTP security headers, `trust proxy`, and `50kb` JSON body limits.
  - Tiered `express-rate-limit` (`300 req / 15m` API, `30 req / 15m` auth routes).
  - Database-backed Passport session serialization (signed HTTP-only cookie with cross-origin `sameSite: "none"` + `secure: true` in production).
  - ReDoS-safe search (`escapeRegex`), strict 24-hex ObjectId Zod validation, Mongoose `CastError`/`11000` normalization, and owner protection guards.
- **Performance & Automated Testing:** Single-pass MongoDB `$facet` analytics, compound indexes, route-level `React.lazy` code-splitting with Vite `manualChunks`, and a `Vitest` + `Supertest` + `MongoMemoryReplSet` integration suite.

---

## RBAC Permission Matrix

| Capability | OWNER | ADMIN | MEMBER |
| :--- | :---: | :---: | :---: |
| Create / Edit / Delete Tasks | Yes | Yes | Create & Edit |
| Subtasks & Task Comments | Yes | Yes | Yes |
| Create / Edit / Delete Projects | Yes | Yes | View Only |
| Manage Settings & Rotate Invite Link | Yes | Yes | No |
| Change Member Roles & Remove Members | Yes | No | No |
| Delete Workspace | Yes | No | No |

---

## Demo Credentials (Evaluator / Reviewer Access)

The backend automatically seeds the `Acme Engineering` sample workspace and RBAC roles on startup (or manually via `pnpm run seed:demo`). Use any of the accounts below on the standard Sign-In screen to evaluate multi-role permissions:

| Role | Email | Password | Permissions Scope |
| :--- | :--- | :--- | :--- |
| **OWNER** | `demo@sprintforge.dev` | `DemoUser!2026` | Full workspace, billing/settings, member & invite management |
| **ADMIN** | `sarah@sprintforge.dev` | `DemoUser!2026` | Manage projects, tasks, and workspace settings |
| **MEMBER** | `omar@sprintforge.dev` | `DemoUser!2026` | View projects, create & update assigned tasks, subtasks, comments |

---

## Tech Stack

- **Backend:** Node.js, Express, TypeScript, Mongoose 8, Passport (Local + Google OAuth 2.0), Socket.IO, Zod, Helmet, `express-rate-limit`, `bcryptjs`
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Shadcn/Radix UI, TanStack Query, TanStack Table, `cmdk`, `nuqs`, `zustand`, `socket.io-client`
- **Testing & DevOps:** Vitest, Supertest, `mongodb-memory-server`, Docker, Docker Compose, GitHub Actions CI, Vercel + Render configs

---

## Local Development Setup

### 1. Backend
```bash
cd backend
pnpm install
# Configure backend/.env (see backend/.env.example)
pnpm run dev:db   # Optional: starts local single-node MongoDB Replica Set on :27017
pnpm run seed     # Seeds OWNER, ADMIN, MEMBER roles
pnpm run dev      # Starts API & Socket.IO server on http://localhost:8000
```

### 2. Frontend
```bash
cd client
pnpm install
# Configure client/.env (VITE_API_BASE_URL="http://localhost:8000/api")
pnpm run dev      # Starts Vite dev server on http://localhost:5173
```

### 3. Docker Compose (Full Stack)
```bash
docker compose up --build
```

---

## Production Deployment (Vercel + Render + MongoDB Atlas)

1. **MongoDB Atlas:** Create a free M0 Replica Set cluster, allow Render outbound IPs (`0.0.0.0/0` or Render egress IPs) in Network Access, and copy the SRV URI (`/sprintforge_db`).
2. **Render (Backend):** Connect this repository using the included [render.yaml](./render.yaml) blueprint (`rootDir: backend`, `healthCheckPath: /health`). Set `MONGO_URI`, `FRONTEND_ORIGIN` (your Vercel URL), `FRONTEND_GOOGLE_CALLBACK_URL`, and `GOOGLE_CALLBACK_URL`.
3. **Vercel (Frontend):** Import `client/` as the Root Directory (includes [client/vercel.json](./client/vercel.json) SPA rewrite), set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`, and deploy.
4. **Verify:** Visit your Vercel URL and sign in using any of the demo credentials above (or create a new account) — RBAC roles and the `Acme Engineering` sample workspace auto-initialize on backend startup.

---

## Verification & Testing

```bash
# Backend typecheck, build & Supertest integration suite
cd backend
pnpm run typecheck
pnpm run build
pnpm run test

# Frontend typecheck & production bundle
cd client
pnpm exec tsc -b --noEmit
pnpm run build
```

---

## Architecture Ownership & License Notice
- **Author & Engineering Extension:** Built and extended by **Muhammad Tayyab** ([`muhammadtayyabxdev`](https://github.com/muhammadtayyabxdev)) — including Sprint Planning & Burndown Charts, Reports & Velocity Analytics, Secure Magic-Byte Task File Attachments, Task Detail Drawer (Subtasks + Threaded Comments), Socket.IO Real-Time Collaboration, Workspace Activity Audit Trail, Security Hardening, Swiss-Monochrome UI Overhaul, Supertest Integration Suite, Docker Compose, and GitHub Actions CI.
- **Starter Baseline License:** Initial starter scaffolding is retained strictly under the personal portfolio/employment terms documented in [TECHWITHEMMA-LICENSE.md](./TECHWITHEMMA-LICENSE.md).
