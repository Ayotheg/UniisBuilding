# UniBuilds — Two-Way Frontend & Backend Collaboration Guide

This repository is structured so **Frontend** and **Backend** engineers can ship features independently on the same codebase with **minimal to zero merge conflicts**.

---

## 1. Directory Ownership Map

| Zone | Folders / Files | Owner | Notes |
| :--- | :--- | :--- | :--- |
| **Backend Zone** | `supabase/**`, `src/backend/**`, `src/app/api/**` | Backend | SQL migrations, seed scripts, Supabase clients, repositories, DTO mappers, validation, and API Route Handlers. |
| **Contract Bridge** | `src/lib/queries.js`, `src/lib/userProfileStore.js` | Shared (stable contract) | Thin adapters returning the exact shapes UI components expect. Automatically falls back to `src/data/*` if Supabase env vars are missing. |
| **Frontend Zone** | `src/components/**`, `src/data/**`, `src/app/globals.css`, `public/**` | Frontend | Pure UI, design system, layout, and mock fixtures. Never import Supabase directly in UI components. |

---

## 2. How Two-Way Independent Work Happens

### When Frontend builds a new feature first
1. Create a branch: `git checkout -b fe/<feature-name>`
2. Build your UI inside `src/components/**` and `src/app/**`.
3. Add mock fixtures in `src/data/**` and expose a clean function/hook in `src/lib/queries.js` (or `src/lib/userProfileStore.js`) with clear input/output shapes.
4. Merge to `main` — you do **not** need Supabase credentials or `.env.local` to run `npm run dev` or `npm run build`.

### When Backend wires up a feature (or builds ahead of Frontend)
1. Create a branch: `git checkout -b be/<feature-name>`
2. Add SQL migrations under `supabase/migrations/` and repositories/services under `src/backend/`.
3. Expose REST endpoints under `src/app/api/**` (e.g. `POST /api/products/[slug]/upvote`, `GET/PATCH /api/me`).
4. Connect the existing adapter function in `src/lib/queries.js` or `src/lib/userProfileStore.js` to call `src/backend/**` or `/api/**` **without touching `src/components/**`**.
5. Keep the exact return object shape so zero JSX breaks.

---

## 3. Golden Rules to Prevent Merge Conflicts

1. **Never import `@supabase/*` inside `src/components/**`.** Always go through `src/lib/*` or `/api/*`.
2. **Never edit `src/components/**` from a `be/*` branch** unless both developers agree on a contract change (e.g., passing a new prop).
3. **Never edit `src/backend/**`, `src/app/api/**`, or `supabase/**` from a `fe/*` branch.**
4. **Always keep mock fallback working.** If `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is absent, `src/lib/queries.js` gracefully serves `src/data/*`.
5. **Rebase / pull `main` often** before opening a PR. Because `fe/*` and `be/*` touch disjoint folders, Git merges cleanly automatically.
