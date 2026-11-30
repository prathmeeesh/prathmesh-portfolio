# EO-PROD-03 — WebKit investigation and portfolio verification

**Subsequent release checkpoint:** EO-PROD-04 approval was granted on 27 November 2026. Approved copy was applied and rebuilt. The initial 29/1/0 targeted result and a reproduced isolated Firefox crash are preserved. On 28 November, the unchanged acceptance test passed three independent runs and scoped five-browser verification passed 30/0/0. The intermittent cause remains unknown. See RELEASE_READINESS.md for preview acceptance and the separate copy-test correction. This document preserves EO-PROD-03 results for their original build; it is not a new full regression of the later build.

27 November 2026. Local candidate only; no publication approval. Branch `feature/scroll-code-cinema`, base `879950e75ebb9a9ad4e7481792cf7c26891b2ef9`, production build `V9EcwH1IrjqjJXJNDBI7N`.

## Scope and preservation

The approved photograph, cinematic assets, twelve-chapter story, current camera/director, professional content and CV remain unchanged. This milestone verifies the existing homepage promotion and chapter-history fix. EO-LIVING-01, ambient animation, Quick View and a global motion controller are future proposals, not part of this implementation. Folio is not modified. The owner confirms its remediation is complete within identified environments; that confirmation is recorded in PROJECT_REGISTER.md.

Evidence is generated locally under ignored `artifacts/eo-prod-03-2026-11-27/`. Previous results remain under `artifacts/eo-prod-01-2026-11-26/`. These are executed local measurements, not hosted CI or real-user metrics. Browser emulation does not replace physical iPhone/Safari verification.

## Failure investigation

The initial five-browser final-build run recorded **325 passed, 8 failed, 12 skipped / 345 total**. All eight failures were WebKit mobile. The entire original `test-results` directory was copied to `baseline-test-results` before rerunning anything.

| Finding | Evidence | Correction / status | Acceptance |
| --- | --- | --- | --- |
| Mobile navigation test selected desktop UI | `portfolio.spec.cjs` checked the literal project name `mobile`, excluding `webkit-mobile` | Select the navigation path from the visible menu button; keep Escape, focus, destination and disclosure assertions | Same assertions pass in both mobile engines and desktop/tablet |
| Full-page screenshot exceeded WebKit bitmap limit | Explicit error: dimension greater than 32767 pixels on DPR 3 phone | Capture the complete page at CSS pixel scale; no layout/axe checks removed | Full page saved and all original accessibility/layout assertions pass |
| Exact decimal regex rejected valid scroll quantisation | Requested 0.25; actual telemetry 0.2499 | Numerical tolerance is one CSS scroll pixel plus half the four-decimal telemetry step | Forward progress within derived tolerance; rewind camera still exactly equal and canvas identity unchanged |
| Archived storyboard measured before interactive layout | CodeCinema server motion fallback has a different layout; EngineeringWorld also starts with static SSR | Explicitly wait for `data-static=false` / the client canvas before measuring | Navigation/rewind tests pass with existing assertion timeouts |
| Film scrub timeout | Original 120s timeout in two-rAF wait; isolated rerun passed in about 90s | Cause not established. Keep original timeout and all film checks; measure repeat runs rather than call it a memory leak | Original check passes in full suite; repeat telemetry has no blank visible canvas or runtime error |
| Other intermittent WebKit failures | Chapter announcer, reduced-motion fallback and skill tab failures did not recur in first isolation run | Preserve tests and inspect full-suite/repeat evidence; no browser skip added | Full regression passes, with intermittent observations retained |
| Browser context closed during axe | One of two harness repeats failed in axe `finishRun` when opening its analysis page | Record separately from screenshot correction; browser diagnostics requested | Fresh full accessibility check succeeds; do not label a failed analysis as zero violations |

The first isolated five-test run recorded **4 passed / 1 failed / 0 skipped**; the archived engineering-world interaction stopped at the wrong chapter. An instrumented independent interaction subsequently reached the correct chapter with no page errors. The first harness-repeat run recorded **7 passed / 1 failed / 0 skipped**; its failure was the axe context closure. Those runs are not clean release gates.

Memory pressure is a hypothesis, not an established root cause. A sampled approximately 0.7 GB available on a 7.7 GB Windows machine does not prove a browser leak. No unrelated process was terminated. Heavy browser/build jobs run sequentially.

The full diagnostic WebKit run (`webkit-debug.json`) recorded **65 passed / 2 failed / 2 skipped**. All original eight failure cases passed in that run. Its failures were the archived CodeCinema measurement before the readiness correction was loaded, and `browserContext.newPage` before the illustration test navigated to any application page. Browser-process logs show orderly worker teardown after failures, not proof of an operating-system OOM kill. A separate blank-page control passed **25 shared-browser and 25 fresh-browser iterations**; it did not reproduce the page-creation failure and cannot establish its cause.

After the explicit layout-readiness changes, three repeats of both affected archive tests recorded **6 passed / 0 failed / 0 skipped** (`hydration-check.json`). Lint subsequently exited 0. The final complete regression is separate from these diagnostic runs.

## Verification results

The corrected five-browser run completed with **333 passed, 0 failed, 12 skipped / 345 total**, exit **0**, in **905.155 seconds (15.1 minutes)**. It used one worker, zero retries and the existing production build. JSON records zero unexpected or flaky tests. No application-source or test-source hash changed during the run. Full evidence: `regression-final.log`, `regression-final.json`, `regression-summary.json` and `final-test-results/`.

| Project | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Chromium desktop | 66 | 0 | 3 |
| Chromium tablet | 67 | 0 | 2 |
| Chromium mobile | 67 | 0 | 2 |
| Firefox desktop | 66 | 0 | 3 |
| WebKit mobile | 67 | 0 | 2 |

This is a successful regression, not proof that the earlier intermittent WebKit page-creation failure has a known cause. No compatibility exception is assumed or granted. Physical-device and real Safari verification remain outstanding. Additional visual, controls and performance results follow separately.

## WebKit repeat timing

Three instrumented traversals used the same forward/reverse positions as the original film check (83 steps per pass), the same phone emulation and a 120-second per-pass budget. All three films were observed visibly rendered in every pass. Results are in `webkit-endurance.json`; a diagnostic-script syntax error before the first actual execution is retained separately in `webkit-endurance.log`, not counted as application execution.

| Pass | Duration | Blank visible canvases | Page errors / context loss | p95 rAF interval | Maximum rAF interval | Peak concurrent image decodes |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| 1 | 57.476 s | 0 | 0 / 0 | 599 ms | 1265 ms | 14 |
| 2 | 50.987 s | 0 | 0 / 0 | 478 ms | 980 ms | 14 |
| 3 | 47.629 s | 0 | 0 / 0 | 446 ms | 550 ms | 14 |

A static blank-page control recorded 185 frames in 3.011 seconds, p95 17 ms and maximum 34 ms. Thus these poor traversal timings cannot be dismissed solely as a fixed WebKit rAF cap. This is Windows Playwright WebKit with its default `--disable-accelerated-compositing` launch argument, not real iOS Safari. Instrumentation and the programmatic two-rAF stepping protocol also differ from natural finger scrolling. WebKit JS heap measurement was unavailable; no leak or GPU-memory diagnosis is established. Native browser page-creation failures were not reproduced in these three runs.

**Performance concern remains:** successful functional assertions do not establish smooth WebKit rendering. Do not claim cross-device 60 fps or treat the final pass as an implicit compatibility exception. Physical Safari/mobile evidence or an explicit owner-reviewed exception is needed before claiming that experience verified. No production approval is inferred here.

## Test integrity

No failure was converted into a skip, no assertion timeout was increased, and camera reversal remains exact. Existing viewport/browser-specific skips are retained and reported separately. Their purposes are portrait-only composition, desktop-to-mobile breakpoint testing, and alternate WebKit keyboard-focus verification.

All **12 skips** are accounted for by the final JSON and `tests/code-to-experience.spec.cjs`:

| Test / source line | Projects skipped | Count | Recorded reason |
| --- | --- | ---: | --- |
| Portrait framing, line 156 | desktop, firefox-desktop | 2 | `portrait-specific framing`: viewport wider than 800 px |
| Portrait chapter plates, line 172 | desktop, firefox-desktop | 2 | `portrait-specific composition`: viewport wider than 800 px |
| Crossing the 800 px breakpoint, line 418 | tablet, mobile, webkit-mobile | 3 | `starts on the desktop variant`: these projects start at 800 px or narrower |
| First Tab reaches skip link, line 461 | webkit-mobile | 1 | `WebKit does not Tab to links by default`; alternative check runs instead |
| WebKit alternative focus/activation, line 477 | desktop, tablet, mobile, firefox-desktop | 4 | `Alternative verification for WebKit only`; normal Tab test runs on these projects |

These are five conditional tests across twelve project/test combinations, not twelve passed tests. The WebKit programmatic-focus alternative does not establish physical Safari keyboard settings or screen-reader behaviour. Exact enumeration is preserved in `artifacts/eo-prod-03-2026-11-27/skip-reasons.json`.

## Visual and control verification

Captured **60 screenshots**: 19 matched chapter positions plus a return-to-hero frame, at desktop 1440×900, tablet 768×1024 and mobile 390×844. Files are in `artifacts/code-to-experience-transition/eo-prod-03-2026-11-27/`. Capture uses software rendering for reproducible composition, not performance measurement. The local capture helper additionally waits for the exact requested frame of the active pipeline, runtime or library film. Desktop, tablet and mobile console/page-error lists are all empty.

Compared all 60 images to `checkpoint-rc-approved-2026-11-20/screenshots-approved/` using raw pixel measurements; this is comparison data, not a fabricated visual score or automatic acceptance. Hero pixels differing by more than 10 channel levels: desktop **0.570%**, tablet **0.612%**, mobile **0.147%**. The largest difference, desktop t=4.10 (**22.469%**), is a film-frame capture difference in the same server scene; the new capture explicitly waits for its exact frame. About at t=10.20 differs because the current candidate already includes the truthful “award pending” wording, which wraps differently. No approved asset was edited to obtain these results.

Manually inspected desktop/tablet/mobile hero, mobile menu, mobile runtime and project content, desktop contact, and the largest desktop/mobile checkpoint differences. Main content and navigation retain the approved layout. The film transition at mobile t=5.80 deliberately fades its copy; this is not evidence of adequate text contrast at every intermediate frame. Preserve this limitation when discussing accessibility. No visual redesign was performed.

The separate controls probe exited 0 across all three viewports: header destinations reached, low quality selected, WebGL camera paused/resumed, CV downloaded with the expected SHA-256, and no page errors. Saved mobile/tablet menu and all three reduced-motion screenshots. Reduced-motion runs requested **zero cinematic assets**. The existing Pause 3D action freezes WebGL, not the scroll-linked films; a future global ambient pause has not been added.

## Local loading and scroll measurements

Chromium, headless, local production server, fresh contexts. These are single-run laboratory observations, not real-user Core Web Vitals. The interaction figure is the slowest observed Event Timing entry across scripted interactions, **not field INP**.

| Viewport | Load | LCP | CLS | Event Timing proxy | Scroll p95 / maximum | Frames over 33.4 ms |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Desktop | 481 ms | 684 ms | 0.0001 | 48 ms | 16.8 / 933.3 ms | 36 / 1376 |
| Mobile emulation | 309 ms | 276 ms | 0 | 48 ms | 16.8 / 316.5 ms | 15 / 1271 |

Both scroll runs used Intel UHD Graphics through ANGLE/D3D11, CPU throttle 1×. Each 1.5-second idle sample recorded zero draw calls, progress events and scroll movement. Isolated stalls remain significant despite good p95 values. Raw timing, scene positions and long tasks are in `vitals.log`, `profile-desktop.log` and `profile-mobile.log`. GPU/CPU/throttling matrix results are recorded separately; neither the idle sample nor a bounded cache proves absence of all leaks.

## Accessibility, routes and evidence boundaries

The full regression passed sampled axe WCAG 2.0–2.2 A/AA checks at the cinematic hero, runtime and catalogue, plus archived-route samples. Heading hierarchy, target sizes, reduced motion, skip-link/focus behaviour and WebKit's alternate keyboard activation path passed. This is not a complete manual WCAG audit, screen-reader certification or proof of contrast at every transitional scroll frame.

The local root serves **Software starts with a human idea.**, is indexable and canonical `/`. The shared `/code-to-experience` alias remains available and noindex with canonical `/`; `/legacy-home`, `/observatory-v2` and the other existing experiments remain preserved. Deep links, browser history, old fragment mappings and case-study return destinations passed. No production routing was changed by these local checks.

All **1,374 cinematic assets / 51,791,440 bytes** match both the checkpoint sizes and SHA-256 values. CV SHA-256 is `b0278fe8521f99c92e2d2ff076e80d03411cb4ee708d656deed66a073955b81f`. The proposed tracked/nonignored text scan examined **122 files**, found no matching token/private-key/JWT signatures, no sensitive environment/key filenames and no staged files. This heuristic result is scoped and does not prove the absence of every kind of secret.

Fresh dependency audit: production **0 findings**, exit 0; full tree **7 moderate, 0 high, 0 critical**, exit 1. The findings remain the documented minimatch advisory and its TypeScript ESLint ancestors. No dependencies were changed or auto-fixed.

## Release boundary

Nothing has been staged, committed, pushed, merged or deployed. Approved assets and the CV must still match their checkpoint hashes before any later release. Commit/push, preview deployment, preview acceptance and production promotion remain separate approval gates. The external G: backup was unavailable in the prior recovery check; no off-device backup is claimed.

## Memory and rendering matrix — completed

The eight-condition matrix exited **0**. Each condition includes cold and warm forward/reverse traversals. Data: `artifacts/diagnostics/stalls-2026-11-27T17-02-32-207Z.json`; compact summary: `artifacts/eo-prod-03-2026-11-27/diagnostic-summary.json`. Both A and E Chrome traces remain on disk (about 29.8 MB and 28.7 MB). The analysis copy differs from the existing script only by retaining these traces instead of deleting them.

| Condition | Cold p95 / max (ms) | Warm p95 / max (ms) | Minimum system available RAM | End-of-pass JS heap (cold / warm) |
| --- | --- | --- | ---: | --- |
| A: films on, Intel, desktop 1× | 16.8 / 200 | 16.8 / 299.9 | 2 MB | 18.4 / 18.4 MB |
| B: films off, Intel, desktop 1× | 16.8 / 183.3 | 16.8 / 50 | 510 MB | 18.4 / 18.4 MB |
| C: films on, Intel, desktop 4× CPU | 50 / 166.7 | 33.4 / 116.6 | 4 MB | 14.5 / 14.5 MB |
| D: films on, Intel, mobile 1× | 16.8 / 333.4 | 16.8 / 100 | 444 MB | 14.5 / 14.5 MB |
| E: films on, RTX 3050, desktop 1× | 16.8 / 250.1 | 16.8 / 149.9 | 490 MB | 20.7 / 20.7 MB |
| F: films off, RTX 3050, desktop 1× | 16.7 / 16.8 | 16.7 / 50 | 496 MB | 16.3 / 16.3 MB |
| G: films on, Intel, 1.6 Mbps / 150 ms | 16.8 / 366.7 | 16.8 / 216.6 | 361 MB | 14.5 / 14.5 MB |
| H: films on, Intel, mobile 4× CPU | 33.3 / 216.6 | 33.3 / 250 | 456 MB | 13.6 / 13.6 MB |

All 16 passes recorded **zero blank visible canvases**. On the slow connection, the nearest available film frame lagged the requested frame by up to **36 frames cold / 35 warm**; this is graceful picture retention, not frame-accurate real-time playback under that condition. Normal matrix cases reported maximum lag of 3–5 frames during movement. Separate regression checks verified exact requested frames after settling.

System committed memory peaked at **89.6%** of a 31.73 GB commit limit. This is whole-machine pressure, not application-owned allocation. Coarse Chromium JS-heap snapshots do not cover GPU/native image memory and do not demonstrate leak freedom. The `data-decoded` DOM telemetry can retain the last drawn cache size after off-screen release; its sum is not a reliable resident-image count. NVIDIA device-memory samples peaked at **733 MB with films / 600 MB without** on the dedicated GPU runs; these are device totals, not application-only memory. GPU utilisation values were null and are **unavailable**, not zero. Intel GPU memory was not measured.

Cold A trace shows image-decode and GPU tasks overlapping stalls; cold E chiefly overlaps GPU tasks. Attribution intervals can overlap and are not additive causal percentages. A/E had tracing enabled whereas B/F did not; instrumentation and host-memory contention limit causal comparisons. These observations support further decode/compositor investigation, not a confirmed application leak or explanation of the intermittent WebKit closure.

## Final review decision and next approval

**Local functional verification complete. Not cleared for unconditional production release.** No reproducible functional failure remains in the corrected full regression. The earlier WebKit runtime closure is unexplained, and measured Windows WebKit traversal performance is poor. Those are retained risks, not silently waived compatibility requirements.

Before publication:

1. **P1 — compatibility/performance decision:** obtain real Safari/physical-mobile verification, or explicit owner acceptance of a narrowly described compatibility exception. If the timings are unacceptable, approve a separate targeted performance correction before revalidation. Do not begin ambient animation or quietly change this approved candidate.
2. **P1 — content approval:** review `CONTENT_REVIEW.md`; the current Observatory case study still describes the older Three.js implementation. The proposed cinematic wording is prepared but not applied. Once approved, apply it and verify the affected case-study checks before publication.
3. **P1 — preservation:** `G:\Engineering-Observatory` was rechecked on 27 November and remains unavailable. Existing local checkpoints and newly retained evidence are preserved, but an off-device backup is not verified. Resolve or explicitly accept that preservation gap before publication.
4. **Release permissions:** obtain explicit approval for the exact reviewed commit candidate and normal feature-branch push, then separately approve and verify a preview before any production promotion. No permission is inferred from this successful regression.

The exact **19-file proposed staging list**, suggested commit message and exclusions are in `RELEASE_READINESS.md`. It includes preserved homepage migration work, five test files and six review documents. No staging was performed. Exclude `.env.local`, all generated artifacts/test output, local tooling configuration, unfinished Blender work and unrelated repositories. Preserve authorship and required licences; no automatic AI co-author trailer or promotional signature.

The dormant runner still has its 20 November heartbeat; its queue is empty. Verification used direct sequential commands. The owned local production server was stopped after the final diagnostic; no hosted environment was changed. Folio remains on standby and EO-LIVING-01 remains a future approval-dependent proposal.

## Recovered command and final evidence

The reported failed command was `npm run start -- --hostname 127.0.0.1 --port 3300` in this worktree. Recovered record `exec-7c37be56-35a8-458e-9ed4-bdc1bea50818` contains Next.js **16.4.6**, the expected loopback URL, **Ready in 581ms**, and **Running next.config.js took 77ms**. It ran for **1,068,931 ms (17 minutes 49 seconds)** before exit code **1**. This was the owned server session deliberately stopped with Ctrl+C after profiling, as recorded by the preceding session checkpoint. The failed-command label represents non-zero termination, not a startup failure. Its output contains no port collision, missing-build error or resource-exhaustion diagnostic. This does not explain the separate historical WebKit browser closure.

No listeners on ports 3100 or 3300 were present during final recovery. No unrelated process was stopped and no rebuild was needed. The recovered command record is retained in `server-command-recovery.json` in the ignored evidence directory.

The interrupted snapshot command completed with exit 0. `candidate-snapshot-h5hCJh/manifest.json`, all **19 file copies** and `tracked.patch` are present; copies match the recorded hashes. The diagnostic summary contains all eight conditions, its raw JSON is readable, and both A/E traces remain preserved. The completed documentation has a separate snapshot indexed by `final-release-manifest.json`; the initial snapshot and earlier failures are retained unchanged.

Branch: `feature/scroll-code-cinema`. HEAD: `879950e75ebb9a9ad4e7481792cf7c26891b2ef9`. Build: `V9EcwH1IrjqjJXJNDBI7N`. **All 81 source/test/configuration entries** still match the tested candidate. Only seven documentation files are completed in this continuation; no application/test code or dependencies changed. The accepted **333/0/12** run remains the final functional evidence, without repeating browser, screenshot or diagnostic runs.

Git state: **12 modified tracked files, 7 untracked candidate files, 0 staged files**. Untracked files are six review documents plus the preserved `src/app/legacy-home/page.jsx`. Final source/file/evidence checksums and the local snapshot location are recorded in `final-release-manifest.json`. The external `G:\Engineering-Observatory` existence check returned false outside the sandbox; no off-device backup is verified. This is a preservation limitation, not an application defect.

## Separate readiness decisions

| Area | Decision | Evidence / boundary |
| --- | --- | --- |
| Functional regression | READY for controlled preview | 333 passed, 0 failed, 12 justified skips, no retries; historical failures retained |
| Primary homepage navigation | READY for controlled preview | Root/alias/archive, history, legacy fragments, menu and CV checks passed |
| Visual presentation | READY for preview acceptance | 60 compared captures and unchanged approved assets; physical-device composition still to assess |
| Accessibility | PARTIAL coverage, ready for further preview review | Sampled axe, keyboard and reduced motion passed; no complete WCAG audit, screen-reader certification or all-transition contrast claim |
| Chromium performance | QUALIFIED laboratory result | Desktop/mobile p95 16.8 ms; stalls up to 933.3 ms; no universal frame-rate claim |
| WebKit performance | NOT accepted for production | Cinematic p95 446–599 ms versus static control 17 ms on Windows; no real Safari evidence or owner waiver |
| Mobile compatibility | EMULATION passed; physical verification pending | Phone/tablet browser projects passed; real iPhone/Safari and Android preview assessment outstanding |
| Security/dependencies | No identified production-dependency blocker in recorded scope | Production audit 0; seven moderate development-tooling findings; heuristic secret scan clear, not a comprehensive security guarantee |
| Source/build integrity | VERIFIED local candidate | Same HEAD/build, all 81 candidate hashes, 1,374 asset hashes and CV checksum |
| Backup/recovery | LOCAL preservation verified; off-device backup NOT verified | Original and final local snapshots; inaccessible G: backup; previous deployment only a dated rollback reference |

### Remaining issue classification

| Classification | Issue / acceptance condition |
| --- | --- |
| Mandatory production blocker | No accepted preview or explicit production approval. Local success and Vercel READY do not authorise promotion |
| Mandatory production blocker | WebKit performance and physical compatibility unresolved. Obtain preview evidence and acceptance or an explicit, narrowly described owner waiver |
| Mandatory content gate | Approve/apply cinematic case-study copy, run relevant checks, and record its new build/source before final publication; current copy describes older Three.js architecture |
| Mandatory preservation decision | Verify an off-device backup or explicitly accept its absence before publication |
| Explicit owner-approved limitations | **NONE granted.** Test skips and disclosed laboratory boundaries are not release waivers |
| Preview-verification requirements | Record deployment revision; verify navigation/metadata/CV/Folio links, macOS Safari, physical iPhone/Android, reduced motion, slow connection, repeated traversal and background/resume |
| Conditional post-release optimisation | Investigate cache/prefetch budgets, decode concurrency, texture lifecycle, adaptive resolution and lightweight fallback against this baseline. If physical usability fails, remediation becomes pre-release work |
| Dependency maintenance | Follow a compatible upstream fix for the seven moderate development-tooling findings; no forced override or audit auto-fix |

**Preview recommendation:** proceed towards an isolated Vercel preview after approval of exact contents and separate Git/preview actions. This is the next useful environment for physical-device evidence. Do not change production aliases. If preview protection is enabled, agree reviewer access. Draft copy may remain explicitly pending during technical preview assessment, but must be resolved before final release.

**Production decision: HOLD.** No production promotion or compatibility waiver is inferred. No staging, commit, push, merge or deployment was performed.

## Exact proposed commit contents

These **19 repository-relative paths** are proposed, not staged. No new case-study copy is applied in `caseStudies.js`; its existing change is the journey URL only.

```text
README.md
src/app/page.jsx
src/app/code-to-experience/page.jsx
src/app/legacy-home/page.jsx
src/app/components/code-to-experience/PhotoJourney.jsx
src/app/components/code-to-experience/data.js
src/app/data/caseStudies.js
src/app/work/[slug]/page.jsx
tests/code-to-experience.spec.cjs
tests/code-cinema.spec.cjs
tests/engineering-world.spec.cjs
tests/portfolio.spec.cjs
tests/universe.spec.cjs
docs/CURRENT_STATE.md
docs/PROJECT_REGISTER.md
docs/RELEASE_READINESS.md
docs/CONTENT_REVIEW.md
docs/DEPLOYMENT_GUIDE.md
docs/EO_PROD_03_VERIFICATION.md
```

The seven application files preserve/promote routes and fix chapter/return links. Five test files verify navigation and correct browser-harness assumptions. README and six review documents describe actual evidence and release gates. Source changes were manually reviewed; runtime design, photographs, films, CV and dependencies remain unchanged by this final documentation continuation.

**Exclude and preserve:** `blender/scripts/pipeline_scene.py`, `.claude/launch.json`, `npm-audit-report.json`, `.env.local`, `artifacts/_to_delete/`, all generated `artifacts/`, `.next/`, `test-results/`, downloaded source assets and unrelated repositories. Do not delete, revert or publish these exclusions. No `git add .`.

Proposed commit: **`feat(portfolio): promote cinematic homepage and preserve chapter navigation`**. Preserve human authorship and required attribution. No artificial splitting, backdating, history rewrite, AI co-author trailer or promotional signature.

## Proposed case study and next approval

Complete proposed wording is in [CONTENT_REVIEW.md](CONTENT_REVIEW.md), still unapplied. Introduction: **A cinematic software-engineering portfolio that follows a real developer photograph into source code, delivery, a request/response journey and an interactive synthetic catalogue.** It describes twelve semantic HTML chapters, a WebGL hand-off, three Blender-rendered sequences, bounded frame caches, synthetic data, sampled browser tests and measured limitations. It distinguishes Pause 3D from scroll-controlled films, and the already-public alias from unpublished homepage promotion. MSc award-pending status and CV bytes remain unchanged.

The next owner decision is approval of that copy and the exact candidate, with explicit separate permission for a normal feature-branch commit/push and an isolated preview. Resolve or accept the backup gap before publication. Production approval follows preview evidence, not this report. Applying approved copy requires a rebuild and affected case-study/navigation verification; do not represent this existing full regression as a test of later edits.

EO-LIVING-01 is not started. Its proposed independent scroll/ambient motion, global Pause Motion and reduced-motion requirements remain future requirements. First investigate decoded-image limits, prefetching, GPU texture lifecycle, adaptive resolution, memory pressure, WebKit limitations, hidden/offscreen suspension and lightweight fallback. Use the recorded baseline and require long-running Chromium/WebKit evidence before accepting ambient motion.

Portfolio heavy verification has stopped. Claude's isolated FOLIO-QA-01 can be coordinated without concurrent heavy jobs. Folio's owner-confirmed containment remains scoped to identified environments; no Folio code, credentials or hosted data was accessed in this continuation.
