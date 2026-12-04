# thecreazy.template.photographers

> **This repo is Luke Ketz's site.** It started from `thecreazy.template.photographers` and is detached from it.
> Below: what is specific to Luke. The sections after it come from the template; where they mention
> "projects" or the "blog", read **series** and **Diary** (the template's projects and posts were reshaped).

## Luke Ketz: the site

The admin is English and the site is Italian. Design: dark only (no light theme, by decision), fonts Nothing You Could
Do / Martian Mono / Hedvig Letters Serif via `next/font`. All design code is in `src/site/`; the routes in
`src/app/(frontend)` stay thin.

**Every page of the site is a document in admin → Pages**, and the texts of a page are fields of that page (the
Italian defaults are in `src/site/copy.ts`; an empty field shows the default). Nothing visible is written in the code
except the 404 and error pages. Home, Chi è, Ritratti, Diario, Dicono di me and Galleria privata always exist: they cannot be
deleted, renamed or turned into another kind; the others are plain text pages (Privacy, Cookies, a contacts page...)
that can be added freely. A page with a **Menu label** is in the menu (ordered by **Menu order**); text pages without
one are listed in the footer.

| Page                   | Route                       | Where the texts and content are edited                                                                                       |
| ---------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Home, "Campo di volti" | `/`                         | Pages → **Home** (words around the faces); faces: **Portraits** ticked **Show in the home field**                            |
| Portraits              | `/ritratti`                 | Pages → **Ritratti** (title, filters, buttons, portrait page labels); **Portraits**, **Series**                              |
| A portrait             | `/ritratti/<slug>`          | **Portraits**: question, a line from Luke, name/initials, series, year                                                       |
| Chi è                  | `/chi-e`                    | Pages → **Chi è** (title, texts, steps, exhibitions, contact link, portrait)                                                 |
| Diary                  | `/diario`, `/diario/<slug>` | Pages → **Diario** (title, labels, topic names); **Diary**: each article picks one of 4 layouts                              |
| Dicono di me           | `/dicono-di-me`             | Pages → **Dicono di me** (labels, standard question); **Testimonials**: photo, name, role, question, answer, social profiles |
| Private galleries      | `/galleries/<slug>`         | **Private galleries** (password, expiry, counter); Pages → **Galleria privata** (the password screen)                        |
| Legal and other pages  | `/<slug>`                   | Pages (Privacy, Cookies: drafts to review and publish)                                                                       |

### The home

A **field of faces on a computer** (hover, or move the pointer: the faces near it come into focus and the question
changes) and a **list you scroll on a phone**: the face nearest the middle of the screen is in focus, its question shows
in the panel at the bottom with an "open" button, scrolling settles gently on a face and one tap opens it. The phone
list shows the faces ticked **Show in the home field** (up to 24) plus the photographer; the computer frame has 13
slots. Layout and numbers: `src/app/(frontend)/page.tsx` (slots), `HomeField.tsx`, the end of `src/site/site.css`.

### Adding content

- **Portraits**: admin → **Upload photos** → Destination "Photos (public portraits)" → "Create portraits in" a series
  or "Single portraits". It creates **draft** portraits in the order selected: write each question, tick the home
  field ones and publish. The "N°" on the site is the position by **Order**. The upload leaves the **alt text** empty
  on purpose (a file name is not a description): the site then says "Ritratto N° 12" (editable in Pages → Ritratti);
  write a real description in the Media library when you can.
- **Diary layouts** (field **Layout** of the article): **A · Campo** (text, big quote, portrait), **B · Fotoracconto**
  (photos through the day), **C · Domande e risposte**, **D · Dietro lo scatto** (one photo, timeline, contact sheet).
  Only the fields of the chosen layout are shown.
- **Dicono di me**: one entry per person in **Testimonials** (models, make-up artists, photographers): photo,
  name or nickname, role, their own question (empty: the standard one of Pages → Dicono di me), what they say, optional social profiles (a handle such as `@name`, or a full link; a website needs
  the full link; only http(s) links are ever shown) and **Order**. They are saved as drafts like the portraits. The
  page stays out of the menu, the sitemap and search engines until the first answer is published.
- **Sponsor** (any article, any layout): the group **Sponsor** of the article has name, logo, optional link and a
  "light logo" tick. It is shown at the end of the article, on a light plate unless the logo is light, and the link is
  `rel="sponsored"`. Add the logo with "Create new" in the field: Upload photos turns images into JPEG and loses the
  transparency of a PNG. The label ("In collaborazione con") is a text of Pages → Diario.
- **Private galleries**: a photo opens full screen (arrows, keyboard, swipe) with a "download" button for the
  full-size file (signed link, 1 hour). Texts of the viewer: Pages → Galleria privata.
- **Exhibitions, steps and the portrait of Luke** are fields of Pages → Chi è.

Events, tickets and bookings are **not built** (decided out for now). A contacts page can be added as a plain text
page in Pages; the email and Instagram of Site settings appear on Chi è (the "Scrivimi" link only shows when the
email is set) and in the footer.

### Design details worth knowing

- **Motion** (`src/site/site.css`, "Motion"): a photo flies from its tile to the portrait page (View Transitions, in
  React's `<ViewTransition>`), the home faces settle in and the question racks focus, photos and frames come into view
  while scrolling and an article shows a reading bar (CSS scroll-driven animations). All of it is decoration: it is off
  for reduced motion and where the browser lacks the feature. There is no gyroscope (removed on purpose).
- **Signature**: "fatto a mano da thecreazy" (link to the maker's site) in the footer and on the home. It lives in
  `src/site/maker.ts` / `Credit.tsx`, not in the admin.
- **Accessibility**: "Vai al contenuto" link, one `main` per page, 2px focus ring, 24-44px touch targets, the home's
  DOM order is logo, menu, then the faces. Checked with axe-core (0 issues on every page type) and Lighthouse
  (accessibility 100).
- **Social preview**: `/og` generates a 1200x630 image (site name, home question, a few portraits) used by every page
  that has no image of its own (priority: page SEO image, article cover, "Default social image" in Site settings,
  `/og`). It reads `src/site/fonts/NothingYouCouldDo-Regular.ttf` (OFL). The favicon and the iPhone icon are a focus
  frame (`icon.svg`, `apple-icon.tsx`).

### SEO

Main pages use their **SEO** fields (Pages → SEO) and fall back to Italian defaults (`DEFAULT_SEO` in
`src/site/copy.ts`). Portraits fall back to their note, else "{question} Ritratto N° {n} di {site}". Structured data:
Person and WebSite (home), ProfilePage (Chi è), ImageGallery (Ritratti), ImageObject + BreadcrumbList (a portrait),
BlogPosting + BreadcrumbList (an article). `/sitemap.xml` lists the photos of portraits and article covers and the
last edit of every page. Site settings hold the job title and the **Google Search Console / Bing** verification codes
(paste only the code).

### Development

In this repo **development points at Neon and the real Spaces bucket** (the `.env`). The old Docker values are in
`.env.local.docker`: rename it to `.env.local` to use them, with `docker compose up -d`. Consequences:

- Editing content in `pnpm dev` edits the live content; the public pages refresh after the next deploy or after an
  edit made on the live admin (they are cached).
- The schema is **never** synced automatically (`push` is off). After a change to a collection or global: create the
  migration (`pnpm payload migrate:create <name>`), review it, apply it with
  `NODE_ENV=production pnpm payload migrate` (the production flag skips interactive questions), then restart `pnpm dev`.
- **Migrations are additive only**: the site is live, so an applied migration is never edited or deleted, and a
  rename is a new migration. Vercel applies the pending ones in `vercel-build`.
- To open the dev server from a phone on the same Wi-Fi, put the Mac's address in `allowedDevOrigins`
  (`next.config.mjs`) and visit `http://<address>:3000`. Do not run `pnpm test:e2e` while `pnpm dev` is running: it
  rebuilds `.next`.

---

## The template

Template for photographer websites: public site + management portal in the **same Next.js project**,
a single deploy on Vercel.

- **Next.js 16** + **Payload CMS 3** (admin at `/admin`)
- **Postgres** (Neon): one database per client
- **DigitalOcean Spaces** (S3-compatible): one public + one private bucket per client
- Minimal frontend in `src/app/(frontend)`: replace it for each client (this is where the design lives, Three.js included)

## New client

```bash
pnpm new-client mario-rossi          # creates ../mario-rossi, independent from the template
```

Copies the template (without `node_modules`, `.git`, `.env`), renames the package, generates a `.env` with a
fresh `PAYLOAD_SECRET`, runs `git init` plus a first commit and removes the clone script. After the copy there
is no link to the template: fixes do not propagate on their own.

## Local development (template default)

For this site see **Development** above (it points at Neon). The template's default, on Docker:

```bash
docker compose up -d     # Postgres (port 5433) + MinIO (S3 on 9100, console on 9101), buckets already created
cp .env.example .env     # then uncomment the "Local development" block and generate PAYLOAD_SECRET
pnpm dev                 # /admin -> create the first user
```

## Setting up a client

1. **Neon**: create the database → `DATABASE_URL`.
2. **Spaces**: create two buckets in the same region.
   - public (`S3_PUBLIC_BUCKET`): enable the CDN and set `S3_PUBLIC_URL`. Objects are uploaded `public-read`.
   - private (`S3_PRIVATE_BUCKET`): no public access, URLs are signed by the site.
3. **Upstash**: create a free Redis database → `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (attempt limits, see
   [Security](#security-and-seo)). Skip it locally.
4. Fill in `.env` (see `.env.example`), then `pnpm install && pnpm dev`.
5. Open `/admin`: the first visit creates the user (username + password).
6. Deploy: Vercel project with the same environment variables. **Hobby is not allowed for commercial use: you need Pro.**
7. Production: schema `push` is disabled and `vercel-build` runs `payload migrate` before `next build`, so the
   database must be reachable at build time (Neon is).

## Database migrations

In development the template syncs the schema automatically (`push`); **this repo turned that off** (see **Development**).
Whenever you change a collection or global, create a migration before deploying:

```bash
pnpm payload migrate:create <name>   # review the generated file in src/migrations, then commit it
pnpm payload migrate                 # apply (production does this in vercel-build)
```

## Caching and drafts

The public site is cached with Next.js Cache Components (`cacheComponents: true`): all reads go through
`src/lib/data.ts` (`'use cache'`, one tag per document/list). The database is only hit after an edit: the Payload
hooks in `src/lib/revalidate.ts` invalidate exactly the tags a change touches, and the first visit afterwards
gets fresh content. Saving a draft of an already published document changes nothing public.

- Pages, Projects and Posts use Payload drafts/versions (no "published" checkbox): publish, unpublish, restore an
  older version from the admin. Reads filter on `_status: published`.
- Add a new collection → add its readers to `data.ts` with `cacheTag`, and `revalidateOnChange` hooks to it.
- The footer year makes pages revalidate once a day; that is expected.
- The build reads the database (migrations run first in `vercel-build`). With an empty one, dynamic routes prerender a
  `/_` placeholder (`src/lib/static-params.ts`), because Cache Components needs at least one static param.
- First visit to a URL that does not exist is served as `200` with `noindex` (Next serves the app shell first);
  from the second visit it is a real `404`.
- In `pnpm dev`, Next shows a red "Issue" badge on admin pages (`new Date()` while prerendering, read by Payload's
  layout). It is a dev-only validation: the production build and runtime are not affected.
- Use Neon's **pooled** connection string (`-pooler` host) as `DATABASE_URL`; the pool is capped at 5 connections
  per instance (`src/payload.config.ts`).

## Quality checks

`pnpm check` runs ESLint, Prettier and the typecheck; CI (`.github/workflows/ci.yml`) runs them plus a build against
an empty Postgres service, and a second job runs the smoke tests below (dummy values for the rest). Environment variables are validated at startup (`src/lib/env.ts`): a missing or
malformed one fails immediately with a readable list instead of a cryptic error later.

### Smoke tests

`pnpm test:e2e` (needs Docker and Chrome) starts Postgres + MinIO from `docker-compose.yml`, creates an empty `e2e`
database, builds the site and runs Playwright against it (`e2e/smoke.spec.ts`, about 20 seconds): first admin and login,
photo upload, a published portrait showing on the site and a draft not, the in-use delete guard, the page texts and
menu edited from the admin, an article in each layout, "Dicono di me" (answers, safe links, menu, sitemap), the sponsor in every layout, a private gallery (wrong/right password, viewer and download,
access counter, expiry), SEO (descriptions, structured data, image sitemap), social images and icons, the signature,
keyboard skip link and landmarks, the phone home (scroll, focus, one tap), the transition between pages, and security
headers. CI runs the same job. Run it before copying changes from the template to existing clients (not while
`pnpm dev` is running). The attempt limits are not covered (they need Upstash).

Uploads accept JPEG, PNG, WebP and AVIF only (no SVG, which can carry scripts) and are capped at 4 MB
(`src/lib/upload.ts`).

## What is included

| Area                                    | Where                                                                              |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| Portraits, series (photos, SEO)         | `src/collections/Portraits.ts`, `Projects.ts` (series)                             |
| Pages: every page and its texts         | `src/collections/Pages.ts`, defaults in `src/site/copy.ts`, seed `src/lib/seed.ts` |
| Diary (4 article layouts)               | `src/collections/Posts.ts`, `src/site/articles.tsx`                                |
| Password-protected galleries            | `PrivateGalleries.ts`, `PrivateMedia.ts`, `src/app/(frontend)/galleries/[slug]`    |
| Site settings (name, contacts, SEO, OG) | `src/globals/SiteSettings.ts`                                                      |
| Photo upload                            | admin → **Upload photos** (`src/components/admin/`)                                |

### Photo upload and images

In the browser, before uploading: EXIF is read from the original (camera, lens, focal length, aperture, shutter, ISO,
date; GPS is never stored), the photo is resized (long edge 2500px, JPEG 0.86) and a blur placeholder plus an average
colour are computed. The upload is one ~1-2 MB request per photo, so Vercel's body limit is never hit.

On the server, Payload derives two WebP variants from that file (`sm` 640px, `md` 1280px, see `IMAGE_SIZES` in
`src/lib/upload.ts`). `<Photo>` renders a plain `<img>` with a `srcset` of the three files straight from the
bucket/CDN: `next/image` and Vercel's image optimiser are not used (no per-image billing). Originals are not kept.
Private galleries use the same variants, each signed separately.

Known quirk: EXIF dates carry no timezone, so `takenAt` is stored as the browser's local time converted to UTC.

### Private galleries

Passwords are stored as scrypt hashes. After a successful check the site sets an HttpOnly cookie tied to the hash
(changing the password invalidates existing cookies) and serves photos through 1-hour signed URLs.
Attempts are limited to 5 per 10 minutes per address and gallery (Upstash, see [Security](#security-and-seo)).
Link to share: `/galleries/<slug>`.

- **Expiry**: the optional "Expires on" date closes the gallery at the end of that day, also for visitors who already
  entered the password. They see "no longer available" and the photos stay in the library. Clear the date to reopen.
- **Access counter**: "Times opened" and "Last opened" (admin sidebar) increase on each successful password entry,
  not on every page view, and store no visitor data.

### Admin login

Payload `users` collection, username + password, no email. The first visit to `/admin` on an empty database creates
the first user. The session is a JWT in an HttpOnly cookie (2 hours). After 5 failed attempts the account is locked
for 10 minutes; on top of that `src/proxy.ts` allows 10 login requests per 10 minutes per address (Upstash). There is no "forgot password": reset it from the admin.

### Security and SEO

- **Attempt limits** (`src/lib/ratelimit.ts`, `src/proxy.ts`): admin login 10 per 10 minutes per address, gallery
  password 5 per 10 minutes per address and gallery. They need the two `UPSTASH_*` variables; without them the
  limits are off (a warning is logged in production). If Upstash is unreachable the check lets the request through,
  so an outage never locks the client out.
- **Headers** (`next.config.mjs`): `nosniff`, `Referrer-Policy`, HSTS, `Permissions-Policy`, `X-Frame-Options` on
  every route. A Content-Security-Policy is added on the **public site only** (not `/admin` or `/api`). It has no
  nonces because those would make every page dynamic and defeat the cache, so inline scripts are allowed
  (`'unsafe-inline'`) and the rest is closed: images only from the site and the storage, no framing, no plugins.
  **If a client's design loads something from another origin (fonts, video, analytics), add it in `next.config.mjs`**,
  otherwise the browser blocks it.
- **SEO**: see the **SEO** section above. `/robots.txt` blocks `/admin`, `/api/` and `/galleries/`; private galleries
  are `noindex` and never in the sitemap.
- `not-found.tsx` and `error.tsx` give the public site its 404 and error pages (the only texts not in the admin).

### Visit counter

The public site counts its visits in its own database (no cookies, no third-party service). Each page sends its
address to `POST /hit` (`src/site/Hits.tsx`, `src/app/(frontend)/hit/route.ts`); `src/lib/stats.ts` records it in
four plain SQL tables (`stats_days`, `stats_pages`, `stats_visitors`, `stats_seen`, created by the `stats`
migration). A visitor is a hash of address + browser + day, so it changes every day and nothing personal is kept.
A reload of the same page within 30 minutes is not counted again; robots, "Do Not Track" and logged-in admins are
left out, and a failing counter never touches the site. Luke reads the numbers in **admin → Statistics**
(`/admin/stats`, `src/components/admin/StatsView.tsx`): today, 7 and 30 days, a daily chart and the top pages. The
privacy policy should say that anonymous visit statistics are kept.

### Legal pages

On a brand new site the first start also creates **Privacy policy** and **Cookie policy** as drafts, so they are not
public and not in the menu (on Luke's site they were replaced by Italian texts and published; the owner's address,
VAT number and email in the Privacy policy are still in brackets). They are starting points, not legal advice: fill
in the bracketed parts, have them reviewed and publish them. They assume no analytics, no contact form and only the technical gallery cookie: if a
client's design adds a third-party service, update them and add a consent banner. A page deleted later is not
recreated.

### Design and effects: `src/site/`

The client's design (components, styles, WebGL/shader effects) lives in `src/site/`, so the rest of the template does
not change from one client to the next. `useEnhance` runs an effect only when the visitor has not asked for reduced
motion and WebGL is available, and the page keeps working with a plain `<Photo>` otherwise. See `src/site/README.md`.

### Backups

- **Database (Neon)**: point-in-time restore is the safety net. Check the retention window of the client's plan
  (shorter on Free, up to 7 days or more on paid plans) and restore into a new branch, then switch `DATABASE_URL`.
  Also run `pg_dump "$DATABASE_URL" > backup.sql` before risky changes.
- **Photos (Spaces)**: there is no versioning or recycle bin, and the originals are not kept (the 2500px file is the
  original). A deleted object is gone. The admin refuses to delete photos that are still in use, but emptying a
  bucket by hand or a script cannot be undone. Keep a copy of each client's photos on your side (e.g.
  `rclone sync` of both buckets to local storage, now and then), and use a separate Spaces key per client with access
  only to that client's buckets.
- **Secrets**: keep each client's `.env` values (and `PAYLOAD_SECRET`) in your password manager. Changing
  `PAYLOAD_SECRET` logs everyone out and closes open private galleries.

## Not included (on purpose)

Payments (e.g. workshops → Stripe Checkout + webhook), contact form, multi-language, analytics, user roles,
original-file storage.
