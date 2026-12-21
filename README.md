# LENS Admin

Staff dashboard for **LENS Coffee**, served at **`admin.lenscoffee.et`**. Staff use it to handle orders, manage the coffee catalogue and stock, edit and publish the website homepage, answer bulk (café / office) requests and update shop details.

It is a static single-page app. All data and auth live in the [LENS API](https://github.com/lenscofe/backend) (`/v1/admin/*`, staff session cookie).

| Repo                                           | Role                                          |
| ---------------------------------------------- | --------------------------------------------- |
| [backend](https://github.com/lenscofe/backend) | API, database, auth, orders, content, uploads |
| [web](https://github.com/lenscofe/web)         | Public website                                |
| **admin** (this repo)                          | Staff dashboard                               |
| [miniapp](https://github.com/lenscofe/miniapp) | Telegram Mini App                             |

## Features

- **Orders**: today's figures, an open-order list that refreshes every 20 seconds, status filters, and a one-tap "next step" button per order (Confirm → Packing → Send out / Ready → Completed). The order page shows customer, items, totals and history. Cancelling asks for confirmation first and returns stock.
- **Products**: show or hide a coffee instantly, create and edit coffees, set sizes, prices (in ETB) and stock, and upload a product photo.
- **Website**: homepage sections as drafts. Staff can reorder, show or hide, add, edit and delete sections, then **Publish** or **Discard** all changes at once.
- **Bulk requests**: café and office enquiries, with call and status buttons.
- **Shop info**: whether online orders are open, the announcement bar, contact details, hours and delivery fees. Changes go live as soon as they're saved.
- Built for phones as well as desktops: a sidebar on desktop, a bottom tab bar on mobile, large tap targets and plain-language messages. Staff are asked before leaving a page with unsaved edits.

## Tech stack

|            |                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Build      | [Vite 8](https://vite.dev), TypeScript (strict)                                                                                       |
| UI         | React 19, Tailwind CSS 4 (`@tailwindcss/vite`), Inter (self-hosted)                                                                   |
| Routing    | React Router 8 (data router, lazy route modules)                                                                                      |
| Data       | TanStack Query 5                                                                                                                      |
| API client | [`openapi-fetch`](https://openapi-ts.dev/openapi-fetch/) with types generated from the API's OpenAPI contract by `openapi-typescript` |
| Tooling    | ESLint 10 (flat config, typescript-eslint, react-hooks), Prettier                                                                     |
| Production | Multi-stage Docker build → `caddy:2-alpine` serving `dist/` on `:80`                                                                  |

## Getting started

Requirements: Node.js 24 (see `.nvmrc`; at least 22.22) and a running [LENS API](https://github.com/lenscofe/backend) on `http://localhost:4000`.

```bash
npm ci
cp .env.example .env   # defaults point at the local API and website
npm run dev            # http://localhost:5174
```

Sign in with a staff account. For local development, use the seed owner from the backend's `.env` (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`). New staff accounts are created on the backend with `npm run staff`. Public sign-up is disabled.

> The dev server is pinned to **port 5174** (`strictPort`). The API accepts browser requests only from origins it lists (`ADMIN_URL=http://localhost:5174` in development), and the auth cookie is checked against the same origin.

## Scripts

| Script                            | What it does                                           |
| --------------------------------- | ------------------------------------------------------ |
| `npm run dev`                     | Vite dev server on http://localhost:5174               |
| `npm run build`                   | Type-check (`tsc -b`) and build to `dist/`             |
| `npm run preview`                 | Serve the production build locally on port 5174        |
| `npm run typecheck`               | TypeScript project build, no emit                      |
| `npm run lint`                    | ESLint                                                 |
| `npm run format` / `format:check` | Prettier write / check                                 |
| `npm run check`                   | `typecheck` + `lint` + `format:check` (what CI runs)   |
| `npm run api:types`               | Regenerate `src/api/schema.d.ts` from the API contract |

## Environment

Vite inlines these at **build time**. They are validated when the app starts (`src/env.ts`), so a missing or malformed value fails with a clear message.

| Variable       | Example                     | Purpose                                                     |
| -------------- | --------------------------- | ----------------------------------------------------------- |
| `VITE_API_URL` | `https://api.lenscoffee.et` | LENS API base URL, no trailing slash                        |
| `VITE_WEB_URL` | `https://lenscoffee.et`     | Public website: "View live site" links and the live preview |

`.env` is git-ignored. Only `.env.example` is committed.

## Project structure

```
src/
  main.tsx                 entry: QueryClient (401 → /login), toasts, router
  router.tsx               routes (lazy-loaded pages)
  env.ts                   validated build-time env
  index.css                Tailwind + LENS design tokens
  api/
    schema.d.ts            GENERATED from the OpenAPI contract (do not edit)
    types.ts               friendly aliases for schema types
    client.ts              openapi-fetch client (credentials: include) + unwrap()
    errors.ts              ApiError, friendly messages, field errors
    auth.ts                sign-in / sign-out (Better Auth endpoints)
    upload.ts              presigned POST image upload
    query-client.ts        TanStack Query defaults and the global 401 handler
    keys.ts                query keys, live refresh interval
    hooks/                 queries and mutations per area (orders, products, content, settings, session)
  pages/                   one file per route, plus the signed-in layout and error boundary
  components/
    ui/                    Button, Field/Input/Select/Textarea, Spinner, Toast
    admin/                 nav, order actions, forms, section list/editor, image upload, shared bits
    brand/                 LENS glyph
  lib/                     money (santim ↔ ETB), dates (Addis Ababa time), order status labels,
                           section field descriptors, unsaved-changes prompt, utils
```

## How it talks to the API

- **Contract-first types.** `src/api/schema.d.ts` is generated from the backend's `openapi.json` and committed. After the API changes, regenerate it and fix any type errors:
  ```bash
  npm run api:types                                         # reads ../backend/openapi.json
  OPENAPI_URL=http://localhost:4000/openapi.json npm run api:types   # or from a running API
  ```
- **Session.** Sign-in is `POST /api/auth/sign-in/email`. The API sets an HttpOnly session cookie, and every request is sent with `credentials: "include"`. The app checks the session with `GET /v1/admin/me` before showing any page. **Any 401** from any request sends staff to `/login?next=…`, and they come back to the same page after signing in.
- **Errors.** The API returns `{ error: { code, message, fields? } }`. Forms show `fields` next to the matching inputs (422 validation, 409 slug conflict). Other failures show the API's message, or a friendly fallback for network and server errors.
- **Money** is integer santim (1 ETB = 100 santim). Staff type ETB, and the app converts with `parseEtbToCents` before sending.
- **Times** are always shown in Africa/Addis_Ababa.
- **Images.** `POST /v1/admin/uploads` returns a presigned POST. The browser uploads the file straight to object storage (form fields first, file last) and saves the returned storage **key** in the product or section. Section editors get previews from the `previews` map (key → URL).

## Deployment

### Docker

```bash
docker build -t lens-admin \
  --build-arg VITE_API_URL=https://api.lenscoffee.et \
  --build-arg VITE_WEB_URL=https://lenscoffee.et \
  .
docker run -p 8080:80 lens-admin
```

The image builds the app with Node and serves `dist/` with Caddy on **port 80** (plain HTTP). Put it behind a TLS-terminating proxy. In the LENS stack, that's the edge Caddy in [`backend/deploy`](https://github.com/lenscofe/backend/tree/main/deploy), which builds this repo as the `admin` service and proxies `admin.${DOMAIN}` to `admin:80`.

The container's `Caddyfile`:

- **SPA fallback**: unknown paths serve `index.html` (`try_files {path} /index.html`). A missing `/assets/*` file returns 404, so a stale chunk after a deploy fails clearly; the app then offers a reload.
- **Caching**: `/assets/*` (hashed) gets `public, max-age=31536000, immutable`. `index.html` and the other files get `no-cache`.
- **Security headers**: a strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, HSTS and `X-Robots-Tag: noindex, nofollow` (`robots.txt` disallows everything too).
- **Health check**: `GET /healthz` returns `ok`. It's used by the image's `HEALTHCHECK`.

CSP `connect-src`, `img-src` and `frame-src` come from environment variables. Defaults are baked in at build time and can be overridden when the container runs:

| Variable         | Default                                                 | Used for                                                                                                                                         |
| ---------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `API_ORIGIN`     | the `VITE_API_URL` build arg                            | API calls                                                                                                                                        |
| `STORAGE_ORIGIN` | `https://s3.aletcloud.com` (build arg `STORAGE_ORIGIN`) | presigned uploads and product/site images. Separate several origins with spaces                                                                  |
| `WEB_ORIGIN`     | the `VITE_WEB_URL` build arg                            | the live preview: the website's `/preview` page, framed in the section editor. The website must allow this admin (`NEXT_PUBLIC_ADMIN_URL` there) |

```bash
docker run -p 8080:80 -e STORAGE_ORIGIN="https://s3.example.com https://cdn.example.com" lens-admin
```

### Checklist for a new environment

1. **API**: `ADMIN_URL` must be exactly this app's origin (e.g. `https://admin.lenscoffee.et`). It controls both CORS and the auth cookie's trusted origin. Admin and API must share a registrable domain (`*.lenscoffee.et`) so the `SameSite=Lax` session cookie is sent.
2. **Object storage**: the bucket needs a CORS rule that allows `POST` (and `GET`) from the admin origin, otherwise image uploads fail in the browser:
   ```json
   [
     {
       "AllowedOrigins": ["https://admin.lenscoffee.et"],
       "AllowedMethods": ["POST", "GET"],
       "AllowedHeaders": ["*"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
3. **CSP**: if storage isn't on `s3.aletcloud.com`, set `STORAGE_ORIGIN` (build arg or runtime env).

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests:

1. `npm ci` → `npm run check` → `npm run build`
2. Docker image build (with GitHub Actions cache), then a smoke test: health check, SPA deep link, security headers and the asset 404.

## Troubleshooting

| Symptom                                           | Likely cause                                                                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Every page sends you back to sign-in              | The API's `ADMIN_URL` doesn't match the origin you're using, or admin and API are on different sites, so the cookie isn't sent |
| "Can't reach the server"                          | `VITE_API_URL` is wrong for this build, the API is down, or CSP `API_ORIGIN` doesn't match                                     |
| "Upload failed. Check your connection…" on images | The bucket CORS rule is missing the admin origin, or `STORAGE_ORIGIN` is missing from the CSP                                  |
| "A new version is ready" after a deploy           | Expected. The tab was open during the deploy, and reloading loads the new build                                                |

### Without Docker (`npm start`)

Hosts that build with buildpacks (AletCloud app hosting) run `npm run build` then `npm start`. `npm start` runs `server.mjs`, a dependency-free Node server with the same behaviour as the Caddyfile: it listens on `$PORT`, falls back to `index.html` for client routes, caches `/assets/*` for a year, and sends the same security headers. The `VITE_*` variables must be set when the app is built, and also at runtime, where the server uses `VITE_API_URL` in the Content-Security-Policy.
