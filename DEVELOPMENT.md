# Veyra Development Setup

## 1. Requirements
* Node.js v18 or v20+
* npm or bun
* PostgreSQL database (local or cloud-hosted like Supabase/Neon)
* Supabase project (for Google OAuth and authentication mapping)

## 2. Installation
```bash
# Clone the repository
npm install
```

## 3. Environment Variables
Create a `.env` file in the root directory based on `.env.example`:

* `DATABASE_URL` (Required in production, PostgreSQL connection string)
* `VITE_SUPABASE_URL` (Required for authentication)
* `VITE_SUPABASE_ANON_KEY` (Required for authentication)
* `JWT_SECRET` (Required for securing Veyra JWTs)
* `ADMIN_EMAIL` (Optional, for Founder Console access)
* `NODE_ENV` (development/production)
* `APP_URL` (Optional)
* `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME` (Optional)
* `AUTH_REQUIRE_EMAIL_VERIFICATION` (Optional)

## 4. Database Setup
The database schema is initialized automatically when the server starts via `src/server/db.ts` (`initSchema`). In development, if `DATABASE_URL` is omitted, the server seamlessly falls back to a local SQLite database (`data/veyra.db`) for rapid prototyping. In production (`NODE_ENV=production`), `DATABASE_URL` is strictly required and falls back to SQLite is explicitly forbidden to prevent silent data loss.

## 5. Supabase Setup
Create a Supabase project and obtain the Project URL and Anon Key. Add them to `.env`.

## 6. Google OAuth Configuration
1. Enable the Google provider in your Supabase Auth dashboard.
2. Obtain OAuth Client ID and Secret from Google Cloud Console.
3. Configure Google Cloud Console Authorized JavaScript Origins to match your deployment domain (e.g., `https://your-domain.com` or `http://localhost:3000`).
4. Configure Authorized Redirect URIs in Google Cloud to match your Supabase callback (e.g., `https://<your-project>.supabase.co/auth/v1/callback`).
5. In Supabase Dashboard, set the Site URL to your application origin and add the necessary Redirect URLs.

## 7. Development Command
```bash
npm run dev
```
This boots the full-stack application using `tsx server.ts`. The Express server runs on port 3000 and serves Vite middleware for the frontend in `development` mode.

## 8. Build Command
```bash
npm run build
```
This compiles the frontend using Vite into `dist/` and bundles the backend using `esbuild` into `dist/server.cjs`.

To run the production build locally:
```bash
npm run start
```

## 9. Type Checking
```bash
npm run lint
```
(Executes `tsc --noEmit`).

## 10. Important Architecture Notes
* **Frontend**: React 19, Vite, Tailwind CSS v4.
* **Backend**: Express routing mounted under `/api/*`.
* **State**: Centralized via `AuthContext.tsx`.
* **Identity Integrity**: Database constraints explicitly enforce `users(LOWER(email))` and `users(LOWER(username))` uniqueness.

## 11. Authentication Flow
Veyra utilizes a hybrid authentication architecture:
1. Google OAuth is initiated via `@supabase/supabase-js`.
2. Supabase handles the provider exchange and returns a session to the client.
3. `AuthContext.tsx` detects the session and triggers a sync request to `/api/auth/google-sync`.
4. The Express backend securely provisions a Veyra database record, handles username assignments, and issues a custom HMAC-SHA256 Veyra JWT using the `JWT_SECRET` environment variable.
5. The Veyra JWT (`veyra_token`) is stored in `localStorage` and used to authorize subsequent REST API requests.

## 12. Database Architecture
* Veyra relies on a standard relational model with tables like `users`, `profiles`, `projects`, `project_applications`, and `project_tasks`.
* Database initialization happens automatically during backend startup (`server.ts` calls `initSchema()` from `db.ts`).
* The schema is identical whether using the fallback SQLite development database or the production PostgreSQL database.

## 13. Security and RLS Architecture
* **Supabase API blocked:** PostgreSQL Row Level Security (RLS) is explicitly enabled on all public application tables via a default-deny policy. This safely prevents the Supabase Data API (`anon`/`authenticated` roles) from accessing or manipulating data.
* **Express Gatekeeper:** The Node.js/Express backend connects to the database as a privileged service role (table owner). This allows the backend to bypass RLS, ensuring that all database interactions go through custom `/api/*` endpoints. 
* **Express Authorization:** Every sensitive API endpoint extracts the user's identity from the Veyra JWT (`req.userId`) and explicitly enforces ownership constraints (e.g., verifying `owner_id = req.userId`) before querying or modifying database records.

## 14. Express and Frontend Communication
* The React frontend is built using Vite and interacts with the Node backend purely via REST API calls starting with `/api/`.
* In development (`npm run dev`), the Express backend serves Vite as middleware, allowing hot-module reloading while seamlessly routing API calls to itself.
* In production (`npm run build`), Vite emits static files into `dist/`. The Express backend serves these static files and automatically falls back to `index.html` to support React client-side routing.

## 15. Deployment Notes
* **Container/Node Environments (Render, Railway, Heroku)**: The bundled `dist/server.cjs` and static files in `dist/` can be executed directly using `npm run start`.
* **Vercel**: The current repository contains a `vercel.json` rewrite file, but lacks an `api/index.ts` serverless handler file. To deploy to Vercel as serverless functions, `server.ts` must be refactored to export the Express app rather than calling `app.listen()`, or wrapped in an `api/index.ts` endpoint.

## 16. Known Current Issues
* Mobile and Tablet responsiveness have not been completely fine-tuned in this milestone.
* Minor UI elements in the Founder Console and Dashboard may require refinement.
* Feedback and notification systems are structurally present but may lack complete end-to-end integration.
