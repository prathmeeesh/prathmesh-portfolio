# Prathmesh Pawar — Engineering Observatory

The production site at [prathmesh-portfolio.vercel.app](https://prathmesh-portfolio.vercel.app) serves **From Code to Experience**, version 5.1 of the Engineering Observatory, at `/`. It begins with a real developer photograph and follows an illustrative software-delivery and request/response journey into an interactive synthetic Folio catalogue.

## Current implementation (V5.1)

- Next.js 16 App Router, React 19, GSAP ScrollTrigger, Three.js through React Three Fiber, and Playwright. JavaScript/JSX; no standalone TypeScript check is configured.
- Twelve HTML chapters: studio, source, build, deploy, request, backend, database, output, experience, selected work, about and contact.
- A tracked photograph-to-editor transition, a WebGL packet hand-off and three Blender-rendered WebP image-sequence films: pipeline (288 frames), runtime (240) and library (150). These are conceptual engineering illustrations, not live infrastructure or CI telemetry.
- Every film has standard frames at 1280 × 720 (landscape) and 540 × 960 (portrait). HD frames rendered natively at 1920 × 1080 and 720 × 1280 exist for every film except the library film in portrait, where portrait screens keep its 540 × 960 frames. The film assets total 5,158 files and 138,967,051 bytes, including manifests, posters and per-frame overlay data. Visitors download only the films they reach.
- Live HTML content is positioned on the rendered surfaces using per-frame anchors exported from the Blender scenes, so the overlays stay perspective-correct at any scroll position.
- One scroll director with deterministic frame selection and forward/reverse playback. A film starts loading after a 220 ms dwell; each player keeps a bounded decoded-frame cache, smaller for HD frames, and releases decoded frames off screen.
- A living-studio loop and ambient effects. **Pause Motion** stops them and the 3D fallback while scrolling still controls the films, and a separate setting turns them off. When reduced motion is requested, neither the films nor the ambient motion play.
- Experience controls: Experience mode (Balanced, Cinematic or Quick View) and Rendering quality (Automatic, Light or High). Balanced with Automatic is the default and uses the standard frames. Cinematic with Automatic uses HD frames on capable devices when the screen needs more than the standard resolution. High uses HD frames wherever they exist; Light keeps the standard frames, and so does data-saver mode whatever the setting. A change switches films that are already playing in place, keeping the scroll position and frame, and the choice is remembered in the browser.
- Recruiter navigation, CV download, case studies under `/work/`, social/contact links, a lightweight Quick View (`/quick-view`, also at `/quick`) and a client-side catalogue using synthetic records. The live [Folio demonstration](https://prathmesh-library.runasp.net/) opens separately and is read-only.

`/code-to-experience` is a working noindex alias of the homepage with canonical `/`. `/legacy-home` preserves the previous homepage; `/observatory-v2`, `/luminous-world`, `/engineering-world`, `/illustration` and the `/experiments/` routes retain earlier work.

## Development and verification

```powershell
npm ci
npm run dev
npm run lint
npm run build
npm run test:unit
npm run test:e2e
```

Node 24 is installed in the review environment. Next.js requires Node 20.9 or later. The build uses the existing `next/font` configuration and may download Geist fonts. No application API key is required. Never commit local environment files.

Playwright starts its own production server on `127.0.0.1:3100`; build first and leave that port free. The default suite includes Chromium desktop, tablet and mobile emulation and archived-route coverage. Install the required browsers if absent:

```powershell
npx playwright install chromium firefox webkit
$env:PW_EXTRA_BROWSERS = '1'
npm run test:e2e -- tests/code-to-experience.spec.cjs
Remove-Item Env:PW_EXTRA_BROWSERS -ErrorAction SilentlyContinue
npm audit --omit=dev
npm audit
```

For manual production-mode review, use `npm run start -- --hostname 127.0.0.1 --port 3300`. Timing/capture scripts accept `CTE_URL`; set it to `http://127.0.0.1:3300/` to inspect the new homepage. Generated reports, screenshots, diagnostics and job output belong under ignored `artifacts/` or `test-results/`. Skipped checks are reported separately. Emulation does not establish real Safari or physical-device performance.

### Latest verification — V5.1, 4 December 2026

- Local browser tests: 103 passed and 14 were skipped.
- Hosted acceptance: seven checks against the production deployment passed. They covered the defaults for a first visit, an in-place switch to Cinematic while a film was playing, switching to High and Light without a resize, scroll and frame continuity, settings remembered across a reload, the library film's portrait fallback without failed requests, and the absence of console errors.
- No failures remained in the final verification.

### Known limitations

- Testing used desktop browsers and mobile emulation on Windows. Physical Safari, iPhone and Android devices have not been tested, and no 120 Hz frame rate has been measured.
- On the development laptop, HD frames produced noticeably more slow frames while scrolling than the standard frames, so Balanced with standard frames remains the default and HD is opt-in.
- Exploring every chapter downloads a substantial amount of film data, more with HD frames.

### Earlier verification (historical)

**27 November 2026, earlier cinematic homepage build:** after test-harness corrections, the complete five-browser regression finished with **333 passed, 0 failed and 12 skipped**, without retries, and lint passed. Windows WebKit traversal timing was poor despite passing functional checks; this was not a claim of complete Safari compatibility. A Firefox crash seen during later release checks did not recur in three independent reruns and was recorded as an unexplained intermittent risk. These results describe that build, not V5.1.

## Assets, evidence and publication

The existing [asset ledger](docs/CINEMATIC_ASSET_MANIFEST.md) records the photograph, original Blender scene scripts, synthetic catalogue provenance and downloaded Poly Haven CC0 materials.

Commercial C#/.NET experience, personal projects and academic work remain distinct. The MSc award is pending confirmation. The Folio case study separates the public read-only catalogue from local full-mode functionality and the original public API source. Private Research Assistant code is not published here.

The November 2026 dependency review reported zero production advisories and seven moderate findings in the development dependency tree.

## Historical V1 notes — retained for provenance

The following text describes the earlier implementation and its release state at the time. It is **not the current homepage candidate's architecture or publication status**. The current CV is preserved byte-for-byte; the CV replacement described below took place at that time.

A personal software engineering portfolio built with Next.js, React and an original interactive isometric observatory. It presents commercial C#/.NET experience, personal projects and postgraduate study as distinct evidence.

[Existing live portfolio](https://prathmesh-portfolio.vercel.app) · [Folio read-only catalogue](https://prathmesh-library.runasp.net/)

At that time, the Engineering Observatory redesign was available as a Vercel preview from a feature branch and had not yet been released to production.

## Experience

- A responsive observatory with real, keyboard-accessible links to work, skills and experience. The illustration is Canvas 2D, not a WebGL scene or live infrastructure monitor.
- Folio feature with an actual local application screenshot, expandable architecture/security/testing notes, live demo and accurately labelled original API source.
- Keyboard-operated skill tabs distinguishing commercial, project and academic experience.
- Professional timeline, separate education, CV download and direct contact links.
- Motion pause, automatic reduced-motion support, skip link and mobile navigation with Escape/focus handling.
- Social preview, canonical metadata, favicon, robots and sitemap routes.

## Architecture and performance choices

Next.js App Router server components deliver headings, descriptions, project links and native case-study disclosure. Small client components handle navigation, skill selection, motion preferences and the illustration. Native scrolling replaces the previous always-running Lenis loop; unused legacy utilities/packages remain preserved for later review.

Canvas drawing is capped at roughly 30 frames per second with device-pixel ratio capped at 1.8. Animation stops when off-screen, hidden, paused or reduced motion is requested. Pointer coordinates stay in refs, not per-frame React state. IntersectionObserver and native Web Animations animate sections without hiding the initial server content. These are implementation choices, not measured performance scores.

The screenshot is an optimised 79 KB WebP served with next/image and explicit responsive sizes. It is labelled as the local full application: the hosted Folio catalogue disables accounts, borrowing, returns and administration.

## Local development

Use Node.js 20.9+ (verified here with Node 24) and npm. See package.json/package-lock.json for exact installed versions.

```powershell
npm ci
npm run lint
npm run build
npm run dev -- --hostname 127.0.0.1 --port 3100
```

For a production-mode preview after building:

```powershell
npm run start -- --hostname 127.0.0.1 --port 3100
```

Open http://127.0.0.1:3100. The existing /Prathmesh_Pawar_CV.pdf URL remains unchanged. No environment variables or API credentials are required. next/font downloads the existing Geist fonts during an uncached build; browsers receive self-hosted fonts.

## Verification

```powershell
npx playwright install chromium
npm run build
npm run test:e2e
npm audit
```

Playwright starts and stops its own production server on 127.0.0.1:3100; stop a manually started server on that port first. Desktop Chromium and mobile Chromium emulation cover navigation, disclosures, keyboard tabs, evidence boundaries, CV bytes, reduced motion, responsive overflow, sampled axe checks and metadata routes. Mobile emulation is not physical-device Safari verification. Retries are disabled. Screenshots and JSON results are generated in ignored test-results/.

This is JavaScript/JSX; no separate TypeScript typecheck or unit coverage percentage is claimed.

## Content provenance

The owner confirms Folio is live at MonsterASP.NET as a synthetic read-only catalogue. Public library-api source remains the earlier prototype pending separate reviewed publication. The local Folio 100-backend/eight-browser results are dated 15 November 2026 and are not portfolio test counts or hosted CI results.

MSc award status is explicitly unconfirmed. BSc details come from the existing CV. Smart Research Assistant remains private academic work with no fabricated repository or demo. No employer code or private assessment materials are included.

The portfolio CV at `/Prathmesh_Pawar_CV.pdf` has been updated to the current AI Software Engineer / Applied AI Developer CV. Contact details and links should be checked against that CV. No contact form database, fake chatbot, testimonials, live telemetry or fabricated project metrics are present. See docs/CONTENT_EVIDENCE.md and docs/REDESIGN.md.

## Publication boundary

The Folio content from portfolio PR #1 (merged into `main` at 2994a5c) is preserved, including public-demo restrictions and original API-source status. The feature branch has incorporated `origin/main` and is deployed to a Vercel preview. Production remains unchanged until the reviewed feature branch is merged into `main`.
