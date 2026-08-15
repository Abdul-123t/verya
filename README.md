# Veyra

Veyra helps people with ideas find collaborators, build projects together, and create a real record of what they have built.

---

## What is Veyra?

Veyra is a collaboration platform built for creators, developers, designers, researchers, and entrepreneurs. It bridges the gap between raw ideas and executed products by enabling founders to post project briefs, receive targeted applications, form teams, collaborate in private workspaces, and create verified proof-of-work project contributions.

---

## Core Product Loop

Idea
→ Discovery
→ Application
→ Team Formation
→ Private Workspace
→ Building
→ Completion
→ Project Contribution

---

## Current Features

- **Project Discovery**: Explore and filter project briefs by category, required skills, and open team roles.
- **Project Creation**: Post project briefs detailing problem statements, aims, target team sizes, and required skills.
- **Applications**: Submit role-specific applications with custom pitches and contact details.
- **Team Formation**: Review applicant profiles and accept collaborators into active project teams.
- **Private Workspaces**: Dedicated team execution hubs with Kanban task management, progress logs, and resource links.
- **Task Management**: Create, assign, and track tasks across To Do, In Progress, and Done columns.
- **Project Updates**: Post time-stamped project milestones and progress updates.
- **Project Resources**: Share and organize repository, design, and documentation links.
- **Project Completion**: Mark projects as completed with summary outcomes and contributor attribution.
- **Project Contributions**: Generate permanent proof-of-work contribution credits on public builder profiles.
- **Public Builder Profiles**: Showcase bio, skills, experience level, portfolio links, and completed project contributions.
- **Founder Console**: Private observation window (`/admin`) for platform metrics, user activity, activation funnel, and system health.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide React
- **Backend**: Node.js, Express, tsx, esbuild
- **Database**: Dual-driver persistence architecture (PostgreSQL via native `pg` client; SQLite `sql.js` for lightweight local development or fallback)
- **Authentication**: JWT (`jsonwebtoken`) with 7-day expiration, `bcryptjs` password hashing (10 salt rounds)

---

## Local Development

### Installation

```bash
npm install
```

### Database Setup

By default, Veyra runs in SQLite mode using a local file database at `data/veyra.db` (which is created automatically on start).

To connect and use **PostgreSQL** in your local environment:
1. Start your local PostgreSQL server.
2. Create a clean database:
   ```sql
   CREATE DATABASE veyra;
   ```
3. Copy `.env.example` to `.env` and set `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/veyra
   ```
4. The database schema and all necessary tables are automatically initialized on server startup! No manual migration scripts are required.

### Development Server

```bash
npm run dev
```

Starts the Express + Vite server at `http://localhost:3000`.

### Type Checking

```bash
npm run lint
```

---

## Environment Variables

Copy `.env.example` to create your local `.env` file:

```bash
cp .env.example .env
```

Set your local configuration values inside `.env`. Never commit `.env` or any production secrets to source control.

---

## Production

Build and start the application for production:

```bash
npm run build
npm start
```

### Production Requirements
- **`JWT_SECRET`**: Must be explicitly set to a strong, unique secret string. The server refuses to start in production if this variable is missing.
- **`ADMIN_EMAIL`**: (Optional) Founder email address automatically granted administrator access to `/admin`.
- **`NODE_ENV`**: Set to `production`.
- **Persistence**: Ensure write permissions exist for `./data/veyra.db` directory storage.
