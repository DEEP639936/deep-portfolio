# Deep Butani — AI/ML Developer Portfolio

A production-ready personal portfolio for **Deep Butani**, an AI/ML and Python Developer based in Mumbai, styled in a calm **Sage (`#9CAF88`) & Off-White (`#F7F5EF`)** editorial palette with a cinematic 3D Grand Entry intro, real-time Three.js neural observatory, interactive SVG skill constellation, case study modals, PDF resume download, and a Resend-backed contact form.

## Features

- **Cinematic Grand Entry Intro (~5.8s)**: Three.js particle field that swirls and converges into **DEEP BUTANI**, paired with a terminal typing indicator, progress meter, **Skip Intro** (`Escape` supported), reduced-motion fallback, and **Replay Intro** trigger in the footer (shown once per session via `sessionStorage`).
- **Real-Time 3D Neural Observatory**: Lazy-loaded Three.js scene with gyroscope rings, neural constellation nodes, traveling synaptic pulses, mouse parallax, scroll-driven camera drift, WebGL context recovery, and full GPU resource disposal on unmount.
- **Interactive Skills Constellation**: Filterable SVG node graph (`All`, `Programming`, `AI / ML`, `Data`, `Databases`, `Cloud`, `Tools`) with connected-node highlighting, signal pulse animation, node inspector, and technical matrix.
- **Flagship AI Case Studies**: Interactive previews for **HazardLensAI** (road hazard computer vision) and **AttendX AI** (biometric attendance & RAG assistant), each with a click-to-open deep-dive modal.
- **Reliable Resume Download**: Serves `/Deep_Resume.pdf` with strict PDF header verification and a bundled inline PDF fallback.
- **Server-Side Contact Form (Resend)**: Input validation, honeypot spam filtering, HTML escaping, rate limiting, and `mailto:` fallback via Express locally (`server.ts`) and Vercel Serverless Functions in production (`api/contact.ts`).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4
- **3D & Motion**: Three.js, Framer Motion, GSAP + ScrollTrigger, Lenis smooth scroll
- **Icons & Fonts**: Lucide React, Space Grotesk, Plus Jakarta Sans, JetBrains Mono
- **Backend / Email**: Express (local dev), Vercel Serverless Functions (`api/`), Resend REST API

## Screenshots

> Replace these placeholders after deployment:
> - `docs/screenshot-intro.png` — Grand Entry 3D Intro
> - `docs/screenshot-hero.png` — Hero & 3D Neural Observatory
> - `docs/screenshot-projects.png` — Flagship AI Case Studies

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env and add your real RESEND_API_KEY

# 3. Start local dev server (Frontend + /api/contact)
npm run dev
```

Open `http://localhost:3000`.

### Useful Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Runs Vite + Express API server on port 3000 |
| `npm run build` | Builds optimized production bundle into `dist/` |
| `npm run preview` | Previews the built `dist/` bundle locally |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm test` | Runs Node unit tests (`src/utils/portfolioLogic.test.ts`) |

## Environment Variables

Configure these in `.env` locally and in **Vercel → Project Settings → Environment Variables** for production. **Never prefix `RESEND_API_KEY` with `VITE_`**, and never commit `.env`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `RESEND_API_KEY` | For live email | Server-side Resend API key used by `api/contact.ts` and `server.ts` |
| `CONTACT_TO_EMAIL` | Optional | Recipient inbox (defaults to `deepbutani18@gmail.com`) |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address in Resend (defaults to `Deep Butani Portfolio <onboarding@resend.dev>`) |

## Deploying to Vercel (via GitHub)

1. Push this repository to GitHub (see `.gitignore` — secrets and `dist/` are excluded).
2. In **Vercel**, click **Add New → Project** and import your GitHub repository.
3. Confirm settings (auto-detected via `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Install Command**: `npm install`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `RESEND_FROM_EMAIL` under **Environment Variables**.
5. Click **Deploy**. Future pushes to `main` automatically redeploy.

## License

MIT License — © 2026 Deep Butani.
