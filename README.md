# SERVFPV

React + React Router marketing website with original FPV concept imagery, a Three.js drone explorer and a server-side SMTP contact form.

## Run locally

Requires Node.js 20.19+ (Node 22.12+ recommended).

```sh
npm install
cp .env.example .env
npm run dev
```

On PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed. Open http://localhost:5173. Vite proxies `/api` to the Express server on port 3001.

## Configure email and community

Edit `.env` privately. Supply `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `CONTACT_TO` using your mail provider's settings. Port 465 generally uses `SMTP_SECURE=true`; port 587 uses `false` with STARTTLS. The sender must be authorized by your provider. The visitor's email is used only as Reply-To, never as From or To.

Set `SITE_ORIGIN` to the exact public origin (scheme + hostname + optional port, no trailing slash). Locally it is `http://localhost:5173`. Optional `VITE_CONTACT_EMAIL` and `VITE_WHATSAPP_URL` enable the public email and WhatsApp links. WhatsApp supports `https://chat.whatsapp.com/...` or `https://wa.me/...`. Rebuild after changing public VITE variables. Never prefix SMTP credentials with VITE.

The missing SMTP configuration intentionally returns an unavailable response rather than claiming that a message was sent. No live email has been tested without credentials. The supplied WhatsApp group link is enabled in the contact area, community buttons and footer, and can be overridden with `VITE_WHATSAPP_URL`. The public contact email stays hidden until configured.

## Production

```sh
npm run build
npm start
```

Express serves `dist`, React Router fallback routes and `/api/contact` on port 3001 (override `PORT` if required). Deploy to a Node hosting service, configure the environment and HTTPS. This cannot send mail on static-only hosting without deploying the Node backend separately. Configure Express `trust proxy` explicitly for your actual reverse proxy topology if needed; do not enable it indiscriminately. The in-memory limiter is intended for a single server instance; use a shared limiter store when scaling horizontally.

## Vercel deployment

The included `vercel.json` serves the Vite frontend and routes `/api` requests to the Express contact handler in `api/contact.js`. Import this repository into Vercel with the Vite preset, or run `npx vercel --prod` after signing in. Set the SMTP environment variables in the Vercel project before using email delivery. `SITE_ORIGIN` should match the production website origin; when omitted, the production Vercel hostname is used. Set it explicitly if you connect a custom domain. The in-memory rate limiter is per function instance; use a shared store for stronger cross-instance abuse protection.

## Checks

```sh
npm test
npm run build
npm run test:e2e
```

Browser tests use locally installed Microsoft Edge. Change `channel` in `playwright.config.js` or install Playwright Chromium for another environment.

## Content

- Routes: `/`, `/drones`, `/custom-build`, `/about`, `/contact`, `/privacy`, plus a 404 page.
- Store links go to `https://servfpv.store`; checkout and live inventory belong to that store.
- Original provided emblem is kept intact. The website uses the requested spelling **SERVFPV**, although the supplied logo contains “SARV FPV”.
- Generated drone/workbench visuals and the procedural 3D model are illustrative concepts, not verified product listings. No invented product prices or company statistics.
- Self-hosted fonts, responsive layouts, reduced-motion support and a WebGL fallback.
- SMTP form includes server validation, consent, a honeypot, request size limits, origin checks, rate limiting and genuine success/failure feedback. No contact data is persisted to a database.
- Confirm the privacy copy matches your final hosting and email providers before launch.
