# ApplyFlow

**Manage your job search in one place.**

ApplyFlow is a full-stack job application tracking and management application built with **MongoDB, Express.js, React.js, and Node.js (MERN)**. It replaces scattered spreadsheets, bookmarks, and notes with a focused SaaS workspace featuring secure authentication, a live analytics dashboard, a drag-and-drop Kanban pipeline, follow-up reminders, and filtered CSV exports.

> **Documentation**: [Architecture](./docs/architecture.md) · [API Reference](./docs/api.md) · [Testing Report](./docs/testing.md) · [Code0 Experience](./docs/code0-experience.md) · [Interview Guide](./docs/interview-guide.md) · [Demo Script](./docs/demo-script.md)

---

## Overview

Active job seekers apply to dozens of roles across job boards, referrals, and company portals. Tracking statuses, interview stages, job URLs, compensation notes, and follow-up dates manually becomes error-prone.

ApplyFlow solves this with:

- **Centralized persistence** in MongoDB through a versioned Express REST API (`/api/v1`).
- **Secure multi-user isolation** using bcrypt password hashing and HTTP-only JWT cookies.
- **Visual pipeline management** via an accessible drag-and-drop Kanban board with optimistic updates and automatic rollback on failure.
- **Actionable insights** powered by MongoDB aggregation pipelines and responsive Recharts visualizations.

---

## Features

### Core (P0)
- **Authentication**: Register, login, logout, persistent sessions, protected routes, bcrypt hashing, HTTP-only `SameSite=Lax` JWT cookies.
- **Dashboard**: Real-time summary stats (`Total`, `Wishlist`, `Applied`, `Interview`, `Offer`, `Rejected`), response rate, weekly application activity bar chart, status distribution donut chart, recent applications, and upcoming follow-ups.
- **Application Management**: Create, view, edit (shared reusable modal form), delete with confirmation dialog, inline status updates, debounced search (company & position), status/work-mode filters, sorting, and backend pagination.
- **Responsive Design**: Desktop sidebar, mobile slide-over navigation, responsive table-to-card view on small screens, skeleton loaders, intentional empty states, and toast notifications.

### High-Value (P1)
- **Kanban Board**: Five status columns (`Wishlist`, `Applied`, `Interview`, `Offer`, `Rejected`) powered by `dnd-kit`, optimistic TanStack Query cache updates with rollback on API errors, and a keyboard-accessible stage `<select>` on every card.
- **Follow-up Management**: Categorized into `Overdue`, `Today`, and `Upcoming` using a documented UTC calendar-date policy, with **Done** (clears reminder and records completion timestamp) and **Reschedule** actions.
- **CSV Export**: Downloads all matching applications across pages as an RFC-4180 escaped CSV protected against spreadsheet formula injection.

---

## Technologies Used

- **Frontend**: React 18, Vite 6, JavaScript (ESM + JSX), Tailwind CSS 3, React Router 6, TanStack Query 5, Axios, React Hook Form 7, Zod 3, `@hookform/resolvers`, Lucide React, Recharts, `dnd-kit`, Sonner.
- **Backend**: Node.js, Express.js 4, JavaScript (ESM), MongoDB, Mongoose 8, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, Zod 3, `dotenv`, Helmet, `express-rate-limit`, CORS.
- **Testing & Tooling**: Vitest, Supertest, React Testing Library, `@testing-library/jest-dom`, `mongodb-memory-server`, ESLint 9, Prettier, GitHub Actions.

---

## Architecture

```mermaid
flowchart LR
  React["React SPA (Vite + Tailwind)"]
  TQ["TanStack Query"]
  Axios["Axios Client"]
  API["Express REST API (/api/v1)"]
  MW["Helmet / CORS / CSRF Origin / Auth / Zod"]
  Services["Controllers & Services"]
  Mongoose["Mongoose Models"]
  Mongo[("MongoDB")]

  React --> TQ --> Axios --> API --> MW --> Services --> Mongoose --> Mongo
```

See [docs/architecture.md](./docs/architecture.md) for the request lifecycle, calendar-date policy, index justifications, and security design.

### Database Design

```mermaid
erDiagram
  USER ||--o{ APPLICATION : owns
  USER {
    ObjectId _id PK
    string name
    string email UK
    string passwordHash
    Date createdAt
    Date updatedAt
  }
  APPLICATION {
    ObjectId _id PK
    ObjectId userId FK
    string company
    string position
    string status
    string location
    string workMode
    string jobType
    string jobUrl
    string salary
    string appliedAt
    string followUpAt
    Date lastFollowUpCompletedAt
    string notes
    Date createdAt
    Date updatedAt
  }
```

---

## Project Structure

```text
ApplyFlow/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Reusable UI & layout components
│   │   ├── features/        # Auth, applications, and dashboard modules
│   │   ├── hooks/           # Shared hooks (e.g. useDebounce)
│   │   ├── lib/             # Axios instance & QueryClient
│   │   ├── pages/           # Route-level pages
│   │   ├── routes/          # Protected/Public routes & AppRoutes
│   │   ├── styles/          # Tailwind & global styles
│   │   ├── tests/           # React Testing Library tests
│   │   └── utils/           # Formatting & download helpers
│   ├── .env.example
│   └── vite.config.js
├── server/                  # Express + Mongoose backend
│   ├── src/
│   │   ├── config/          # Environment validation & MongoDB connection
│   │   ├── controllers/     # Thin HTTP handlers
│   │   ├── middleware/      # Auth, Zod validate, CSRF origin, errors
│   │   ├── models/          # User & Application schemas + indexes
│   │   ├── routes/          # Versioned API routes (/api/v1)
│   │   ├── services/        # Business logic & MongoDB queries
│   │   ├── utils/           # JWT, CSV export, regex escape
│   │   ├── validators/      # Zod schemas & ObjectId validator
│   │   ├── app.js           # Express app factory
│   │   └── server.js        # Server entrypoint
│   ├── tests/               # Vitest + Supertest integration tests
│   └── .env.example
├── shared/                  # Shared constants, date helpers & Zod schemas
├── docs/                    # Architecture, API, testing, Code0 & interview docs
├── .github/workflows/ci.yml # GitHub Actions CI pipeline
├── eslint.config.js
├── .prettierrc
└── package.json             # npm workspaces root scripts
```

---

## Getting Started

### Prerequisites

- Node.js `>= 20.0.0` (tested locally on Node `v24.16.0`)
- npm `>= 10`
- MongoDB 6+ running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### Installation

```bash
git clone <your-repo-url>
cd ApplyFlow
npm install
```

### Environment Variables

Copy the example files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

`server/.env`:

| Variable | Example | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `5000` | Express server port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/applyflow` | MongoDB connection string |
| `JWT_SECRET` | _(random 48-byte hex)_ | Minimum 32 characters, validated at startup |
| `JWT_EXPIRES_IN` | `1d` | JWT expiration and cookie maxAge |
| `CLIENT_URL` | `http://localhost:3000` | Comma-separated allowed origins |

`client/.env`:

| Variable | Example | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api/v1` | API base URL (proxied in Vite dev server) |

### Run Development Server

```bash
npm run dev
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`
- API Health: `http://localhost:5000/api/v1/health`

### Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

When `client/dist` exists, Express serves the compiled React frontend and falls back to `index.html` for React Router routes while preserving JSON `404` responses under `/api`.

---

## API Overview

Full details and examples are in [docs/api.md](./docs/api.md).

- `GET /api/v1/health`
- `POST /api/v1/auth/register` · `POST /api/v1/auth/login` · `POST /api/v1/auth/logout` · `GET /api/v1/auth/me`
- `POST /api/v1/applications` · `GET /api/v1/applications` · `GET /api/v1/applications/:id`
- `PATCH /api/v1/applications/:id` · `PATCH /api/v1/applications/:id/status` · `DELETE /api/v1/applications/:id`
- `GET /api/v1/applications/board` · `GET /api/v1/applications/follow-ups` · `GET /api/v1/applications/export`
- `GET /api/v1/dashboard/summary`

---

## Testing & Code Quality

```bash
npm test              # Run backend integration tests + frontend component tests
npm run test:server   # Backend Vitest + Supertest suite
npm run test:client   # Frontend React Testing Library suite
npm run test:coverage # Run tests with V8 coverage reports
npm run lint          # ESLint across shared, server, and client
npm run format:check  # Prettier formatting check
npm run build         # Production Vite build
```

See [docs/testing.md](./docs/testing.md) for actual test execution results and manual E2E verification checklists.

---

## AI Development Experience (Code0)

Five genuine review and debugging checkpoints are prepared for the required **Code0 VS Code Extension (`frigga.code0`)** in [docs/code0-experience.md](./docs/code0-experience.md):

1. Database schema review (`User` & `Application`)
2. Search, filtering, and pagination audit
3. Reusable React application form (`React Hook Form` + `Zod`)
4. Kanban drag-and-drop optimistic update & rollback review
5. Integration testing and user-isolation audit

None of these checkpoints are marked completed until actually executed inside VS Code with Code0.

---

## Technical Decisions

- **Why MERN?** Explicitly required stack; Express + Mongoose provide transparent, interview-friendly REST and aggregation layers.
- **Why npm workspaces + `shared/`?** Prevents enum and Zod validation drift between client forms and server APIs without publishing separate packages.
- **Why HTTP-only cookies?** Protects JWTs from XSS access while `SameSite=Lax` and `csrfOriginCheck` defend state-changing routes against CSRF.
- **Why TanStack Query?** Models server state cleanly (caching, invalidation, optimistic updates, rollback) without Redux boilerplate.
- **Why UTC `YYYY-MM-DD` strings for calendar dates?** Prevents timezone shifts on `appliedAt` and `followUpAt`.

---

## Screenshots

Screenshots should be captured after starting the app and saved under `docs/screenshots/`:

- `login.png`
- `dashboard.png`
- `applications.png`
- `kanban-board.png`
- `application-form.png`
- `follow-ups.png`
- `mobile-view.png`

---

## Deployment (Render + MongoDB Atlas)

1. Push this repository to GitHub (verify `.env` is ignored and no secrets are tracked).
2. Create a **MongoDB Atlas** cluster, database user, and network allowlist entry.
3. Create a **Render Web Service** connected to your GitHub repo:
   - **Build command**: `npm ci && npm run build`
   - **Start command**: `npm start`
   - **Environment variables**: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `CLIENT_URL=https://<your-render-url>`
4. Verify registration, login, persistence after refresh, direct route navigation (`/board`), Kanban updates, CSV export, and HTTPS cookie behavior on the deployed URL.

---

## Known Limitations

- Calendar dates (`appliedAt`, `followUpAt`) use UTC rather than per-user timezone preferences.
- Follow-up reminders are in-app only (no automated email/push notification delivery).
- No password reset / forgot-password email workflow.
- No resume/cover-letter file uploads.
- Code0 extension interactions must be executed manually inside VS Code and recorded in `docs/code0-experience.md`.
- Live deployment link and public GitHub repository URL are not yet provisioned.

---

## Future Improvements

- Optional dark mode and user profile settings page.
- Per-user timezone setting for follow-up bucketing.
- Resume/attachment storage via S3-compatible object storage.
- Playwright end-to-end suite running in CI against the built app.
- Optional interview calendar view and email reminders.
