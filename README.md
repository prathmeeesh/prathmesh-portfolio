# Prathmesh Pawar — Engineering Observatory

**Local release assessment — EO-PROD-04, 28 November 2026:** approved cinematic case-study copy is applied; lint and build passed. Following a preserved Firefox crash, the original test passed three independent runs and the scoped five-browser check passed **30/0/0**, without retries or application changes. The crash remains an unexplained intermittent risk. The candidate is accepted for the authorised isolated preview; production requires accepted preview and real-device results. The earlier 333/0/12 full-suite result belongs to the previous build. See [release readiness](docs/RELEASE_READINESS.md) for evidence and the separate copy-test correction.

The current local release candidate promotes the approved **From Code to Experience** cinematic portfolio to `/`. It begins with a real developer photograph and follows an illustrative software-delivery and request/response journey into an interactive synthetic Folio catalogue.

**Release status, 26 November 2026:** the cinematic experience is public at [/code-to-experience](https://prathmesh-portfolio.vercel.app/code-to-experience), while the production root still shows the previous nine-chapter homepage. The homepage promotion is uncommitted and not deployed. See [current state](docs/CURRENT_STATE.md) and [release gates](docs/RELEASE_READINESS.md) for current evidence rather than the historical notes below.

## Current implementation

- Next.js App Router, React, GSAP ScrollTrigger and Playwright. JavaScript/JSX; no standalone TypeScript check is configured.
- Twelve HTML chapters: studio, source, build, deploy, request, backend, database, output, experience, selected work, about and contact.
- A tracked photograph-to-editor transition, WebGL packet hand-off and three Blender-rendered WebP sequences. These are conceptual engineering illustrations, not live infrastructure or CI telemetry.
- Desktop/mobile variants: 288 pipeline, 240 runtime and 150 library frames per variant. The checked asset inventory is 1,374 files / 51,791,440 bytes including manifests and posters. A visitor need not download every sequence to reach the portfolio.
- One scroll director, deterministic frame selection, forward/reverse playback, WebGL pause, reduced-motion presentation and quality controls. The Pause 3D control pauses the WebGL layer; the films remain scroll-controlled. Film activation uses a 220 ms dwell; the player bounds each decoded-image cache to ten frames and releases decoded frames off screen.
- Recruiter navigation, CV download, case studies, social/contact links and a client-side catalogue using synthetic records. The live [Folio demonstration](https://prathmesh-library.runasp.net/) opens separately and is read-only.

The primary route and alias share the same cinematic implementation. `/code-to-experience` stays a working noindex alias with canonical `/` in this candidate. `/legacy-home` preserves the previous homepage; `/observatory-v2`, `/luminous-world`, `/engineering-world`, `/illustration` and the `/experiments/` routes retain earlier work. `/work/folio` and `/work/observatory` provide case studies.

## Development and verification

```powershell
npm ci
npm run dev
npm run lint
npm run build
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

**Local QA, 27 November 2026:** the corrected complete five-browser regression finished with **333 passed, 0 failed and 12 skipped**, without retries. Lint passed. See the [EO-PROD-03 verification report](docs/EO_PROD_03_VERIFICATION.md) for the original failures, justified harness corrections and measured performance limitations. Windows WebKit traversal timing remains poor despite passing functional checks; this is not a claim of complete Safari compatibility or publication approval.

The final release assessment recommends an isolated, separately approved preview for real-device testing. **Production promotion remains on hold.** Exact skip reasons, proposed commit contents, backup status and approval gates are in that report. EO-LIVING-01 ambient animation remains future work.

## Assets, evidence and publication

The existing [asset ledger](docs/CINEMATIC_ASSET_MANIFEST.md) records the photograph, original Blender scene scripts, synthetic catalogue provenance and downloaded Poly Haven CC0 materials. No approved films or CV bytes were changed during homepage recovery.

Commercial C#/.NET experience, personal projects and academic work remain distinct. The MSc award is pending confirmation. The Folio case study separates the public read-only catalogue from local full-mode functionality and the original public API source. Private Research Assistant code is not published here.

Fresh verification and approval requirements are in [RELEASE_READINESS.md](docs/RELEASE_READINESS.md). The dependency review currently reports zero production advisories and seven moderate development-tree findings; details and limitations are recorded there. No automatic dependency fixes, commit, push or deployment are part of this local review.

## Historical V1 notes — retained for provenance

The following text describes the earlier implementation and its release state at the time. It is **not the current homepage candidate's architecture or publication status**. The current CV is preserved byte-for-byte; the historical description of its replacement below is not a change made by this task.

A personal software engineering portfolio built with Next.js, React and an original interactive isometric observatory. It presents commercial C#/.NET experience, personal projects and postgraduate study as distinct evidence.

[Existing live portfolio](https://prathmesh-portfolio.vercel.app) · [Folio read-only catalogue](https://prathmesh-library.runasp.net/)

The Engineering Observatory redesign is published on the `codex/portfolio-observatory` feature branch and available as a Vercel preview. It has not yet been released to production; the live portfolio continues to use `main`.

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

This is JavaScript/JSX; no separate TypeScript typecheck or unit coverage percentage is claimed. Read docs/VERIFICATION.md for executed results and limitations.

## Content provenance

The owner confirms Folio is live at MonsterASP.NET as a synthetic read-only catalogue. Public library-api source remains the earlier prototype pending separate reviewed publication. The local Folio 100-backend/eight-browser results are dated 15 November 2026 and are not portfolio test counts or hosted CI results.

MSc award status is explicitly unconfirmed. BSc details come from the existing CV. Smart Research Assistant remains private academic work with no fabricated repository or demo. No employer code or private assessment materials are included.

The portfolio CV at `/Prathmesh_Pawar_CV.pdf` has been updated to the current AI Software Engineer / Applied AI Developer CV. Contact details and links should be checked against that CV. No contact form database, fake chatbot, testimonials, live telemetry or fabricated project metrics are present. See docs/CONTENT_EVIDENCE.md and docs/REDESIGN.md.

## Publication boundary

The Folio content from portfolio PR #1 (merged into `main` at 2994a5c) is preserved, including public-demo restrictions and original API-source status. The feature branch has incorporated `origin/main` and is deployed to a Vercel preview. Production remains unchanged until the reviewed feature branch is merged into `main`.
