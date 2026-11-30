# Cinematic homepage — release readiness

## EO-PROD-04 — Stage 2 accepted for an isolated preview

28 November 2026, pre-commit review. Build **`kAAVa3f7orgahTPFuA2Yb`** is unchanged. The original failed 29/1/0 run and subsequent isolated Firefox crash are preserved below and in the ignored evidence directory. No application fix, browser skip, automatic retry or timeout increase was made to obtain a pass.

| Subsequent check | Actual result |
| --- | --- |
| Original Firefox acceptance test, three independent processes | 3 passed, 0 failed, 0 skipped; all original assertions retained |
| Six affected release checks across five browser projects | **30 passed, 0 failed, 0 skipped**, one worker, no retries |
| Seven controlled Firefox comparisons | All seven completed without a page crash; these diagnostics are not additional regression tests |

**Classification: unresolved intermittent failure.** The first isolated execution reproduced the crash after the journey link. Later direct `/` and `/#source` navigation, link navigation with and without axe, a previously used page, reduced-motion control and static-route control passed. Both normal and reduced-motion cases were inspected; reduced motion was not substituted for the default experience. The original 29/1 run had no trace or process/resource capture configured. The subsequent failing isolated run has a trace and browser log.

The Firefox software-compositor framebuffer warning also occurs in successful controls. Juggler teardown warnings and low available machine memory do not establish an application defect, GPU exhaustion, an OOM kill or an axe defect. Attached render-canvas context-loss events and page errors were absent in the successful controls. Code review found existing film disposal, ScrollTrigger cleanup and R3F ownership; it did not prove a causal cleanup defect. Do not describe this incident as fixed or guaranteed not to recur.

Review also found an older case-study assertion expecting superseded copy. It was executed and failed at that exact assertion, then updated inside the approved `tests/universe.spec.cjs` to check the approved publication boundary and unverified physical-Safari limitation. Its Folio, navigation and 404 assertions remain. Its separate five-project result is recorded in CURRENT_STATE.md. This test-only correction needs no new production build.

**Decision: resume the already-authorised 19-file commit, normal feature-branch push and isolated preview. HOLD production.** The bounded reruns satisfy the requested local acceptance gate with the intermittent risk explicitly retained. Preview must repeat navigation on its actual URL; real-device acceptance and the previously measured WebKit performance concern remain mandatory production gates. No complete new full-suite result is claimed. The 333/0/12 result remains the historical EO-PROD-03 baseline.

Evidence: `artifacts/eo-prod-04-2026-11-28/` holds seven control traces/results, three independent acceptance JSON/log/trace sets, the 30-check targeted result and before/after copy-test evidence. An initial anchored test filter selected zero tests; its three invocation errors are retained separately and are not test passes or application failures. Fresh release hashes and snapshot are recorded before staging. Both earlier local recovery snapshots remain required; no off-device backup is claimed.

## EO-PROD-04 — historical Stage 2 stop, 27 November

27 November 2026. The owner approved the complete case-study wording, exact 19-file proposal, staging/commit, normal feature-branch push and isolated Vercel preview, and accepted the off-device backup limitation. Production authorisation is conditional on actual accepted preview and real-device evidence. These permissions are recorded; they do not waive a failed technical gate.

Stage 1 passed: branch/HEAD matched `feature/scroll-code-cinema` / `879950e75ebb9a9ad4e7481792cf7c26891b2ef9`; all 19 approved file hashes, 81 candidate source/test/configuration hashes, 1,374 approved assets and the CV matched. Both local recovery snapshots are preserved. Remote feature/main hashes matched the recorded baseline. Production still pointed to `dpl_AHRdLruZCxN5G8Hn539RkGXYiica` when checked; no Vercel mutation was performed.

Stage 2 applied the complete approved copy to `src/app/data/caseStudies.js`, with a focused regression added inside the already-approved `tests/code-to-experience.spec.cjs`. No additional staging paths were required. Lint exited 0. The first build attempt stopped during page-data collection without a completed BUILD_ID or recoverable exit status; its partial log is retained and is not counted as a pass. A second execution completed with exit 0 and 18 pages, build **`kAAVa3f7orgahTPFuA2Yb`**.

Targeted five-project verification: **29 passed, 1 failed, 0 skipped / 30 total**, no retries, exit 1. Chromium desktop/tablet/mobile and WebKit mobile each passed 6/6. Firefox desktop passed 5/6: the new case-study test reported **Page crashed** after clicking **Explore the journey**, while asserting destination `/#source` at test line 616. Its copy, metadata, responsive-overflow and sampled axe assertions completed before that failure. The crash cause is unestablished; do not call it a wrong-link defect, memory exhaustion or a harness-only failure without further evidence.

**Publication is stopped at Stage 2.** No staging, commit, push, merge, preview deployment or production promotion occurred. Do not remove assertions, skip Firefox, add retries or publish this as a passing candidate. The previous 333/0/12 full run remains valid historical evidence for build `V9EcwH1IrjqjJXJNDBI7N`; it is not a full regression of the new build. No full suite was repeated.

Evidence: ignored `artifacts/eo-prod-04-2026-11-27/` contains lint/build logs, explicit build/test exit codes, targeted JSON/log, the Firefox error context and refreshed release-candidate hashes. Next technical work is a bounded investigation of the Firefox case-study-to-homepage crash, followed by justified scoped verification. Existing publication permissions remain recorded, but no later stage may proceed until this gate passes. Real-device acceptance and the earlier Windows WebKit performance concern remain unresolved.

## EO-PROD-03 accepted baseline

Task EO-PROD-03, following EO-PROD-01 recovery. 27 November 2026. **Local functional verification complete; performance/compatibility and publication approvals remain open.** Full findings: [EO-PROD-03 verification](EO_PROD_03_VERIFICATION.md).

Source: `879950e75ebb9a9ad4e7481792cf7c26891b2ef9` plus preserved uncommitted homepage changes and the chapter-history correction. Recovery hashes: `artifacts/eo-prod-01-2026-11-26/recovery.json`; corrected regression candidate hashes: `artifacts/eo-prod-03-2026-11-27/candidate.json`. Final build: `V9EcwH1IrjqjJXJNDBI7N`; application source unchanged through corrected QA.

| Gate | Current result |
| --- | --- |
| Repository recovery | Complete; see CURRENT_STATE.md |
| Lint | Exit 0 |
| Production build | Exit 0; 18 generated pages |
| Standalone typecheck | Not configured; JavaScript/JSX project |
| Full browser regression | Corrected final run: **333 passed, 0 failed, 12 skipped / 345 total**, exit 0, no retries, 15.1 minutes. Initial failed run retained |
| Firefox/WebKit cinematic compatibility | 59 passed, 0 failed, 5 skipped; 64 total on final build |
| Focused homepage/navigation across all five projects | 25 passed, 0 failed, 0 skipped; includes back-to-top |
| Dependency audits | Production: 0 findings, exit 0. Full tree: 7 moderate, 0 high/critical, exit 1 |
| Fresh visual/performance evidence | Complete: 60 checkpoint captures, three-viewport controls, WebKit repeats, Chromium profiles and eight-condition memory/rendering matrix; measured stalls remain |
| Approved films and CV | All 1,374 asset sizes/hashes and CV reverified unchanged on 27 November |
| External backup | G: unavailable; not verified |
| Git/preview/production publication | Not performed; requires separate approvals |

**Decision:** suitable for an isolated, owner-approved preview assessment; **HOLD production**. Real Safari/mobile evidence belongs to that preview, not another unchanged local suite. Open production gates: real-device evidence or an explicitly approved compatibility exception; acceptance/remediation of recorded performance limits; approval/application of pending case-study wording; off-device backup status; and explicit publication permissions. No compatibility exception has been granted. All ten readiness decisions and twelve skip reasons are in [the consolidated report](EO_PROD_03_VERIFICATION.md).

## Task log

- Recovery: read-only repository, runner, remote and deployment inspection; no source changes before completion.
- Baseline build `5IF9xmL_p8p2nm4EMp5_F`: full Chromium suite **194 passed / 0 failed / 7 skipped**, 201 total, 8.9 minutes. Historical interrupted logs were not counted as successes.
- Added a regression for chapter rail/logo URLs and reload/back/forward behaviour. Before correction it **failed**: clicking Selected engineering kept `#database` instead of `#work` (`navigation-before.log/json`).
- Corrected only the existing `goTo` callback: validate the target, push its hash only when different, then preserve existing scrolling. The current popstate handler still restores chapters. No new controller, camera path, film, CSS or photograph changes.
- Moved cinematic suite coverage to the real `/` release target; kept explicit alias/archive assertions and added all remaining documented legacy-fragment reload checks. Existing assertions and justified browser/viewport skips remain.
- Final lint and rebuild exited 0. Corrected full-browser results are recorded above and in EO_PROD_03_VERIFICATION.md; baseline numbers do not substitute for verification of the fix.

## Files and review scope

The existing candidate changes root/alias/archive routing, legacy-anchor mapping, project/case-study destinations and matching tests. This session adds the small history fix in `PhotoJourney.jsx`, release-target/navigation assertions in `tests/code-to-experience.spec.cjs`, current README guidance and recovery/release/project/content-review documentation. The case-study replacement is a draft in `CONTENT_REVIEW.md`, awaiting content approval before public publication. Application visual assets, CV, dependencies and all other project repositories are unchanged.

## Reproducible local commands

Run sequentially from this worktree, with no runner/build already active:

```powershell
npm run lint
npm run build
$env:PW_EXTRA_BROWSERS = '1'
npx playwright test --list
npm run test:e2e -- tests/code-to-experience.spec.cjs -g 'chapter rail and logo|homepage|legacy|anchors'
npm run test:e2e
Remove-Item Env:PW_EXTRA_BROWSERS -ErrorAction SilentlyContinue
npm audit --omit=dev
npm audit
```

Playwright owns port 3100. For standalone inspection, after successful build:

```powershell
npm run start -- --hostname 127.0.0.1 --port 3300
```

In a second terminal:

```powershell
$env:CTE_URL = 'http://127.0.0.1:3300/'
node scripts/vitals-cte.cjs
node scripts/profile-cte-scroll.cjs --only=desktop --to=9.5
node scripts/profile-cte-scroll.cjs --only=mobile --to=9.5
node scripts/capture-cte-transition.cjs homepage-review
```

Mobile browser emulation is not a physical phone. WebKit on Windows is not Safari on macOS. Axe findings and laboratory timing do not prove complete WCAG compliance or field Core Web Vitals.

## Approval-dependent release procedure

1. Review final diff, current tests, content corrections and asset/CV hashes.
2. Obtain explicit approval for meaningful commit(s) and a normal push to the existing feature branch. Do not force-push or rewrite history.
3. Inspect remote changes first; remote main differs from this worktree. Do not blindly merge or overwrite.
4. Obtain approval to create a Vercel preview. Verify its root headline, alias, archives, hashes, mobile navigation, cases, CV and external links. Record deployment ID and source revision.
5. Obtain separate production promotion/merge approval. Preserve the known prior deployment ID from CURRENT_STATE.md as a rollback reference.
6. Verify the actual production `/` has **Software starts with a human idea.**, is indexable and canonical `/`; alias remains available and noindex; archives remain noindex.
7. Record release/deployment identifiers and results. If verification fails, recommend rollback to the recorded prior deployment; obtain approval before executing it.

The public Folio link represents a read-only synthetic catalogue. Do not enable accounts/transactions or claim the full source is published as part of this portfolio release.

## Dependency review

The full audit reports [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249): potential denial of service via glob-pattern amplification in minimatch. Installed affected path: `eslint-config-next@16.4.6 → typescript-eslint@8.72.2 → @typescript-eslint/typescript-estree@8.72.2 → minimatch@10.2.6`. The seven reported packages include the affected leaf and its TypeScript ESLint ancestors, not seven independently demonstrated application exploits.

Affected package names: `minimatch`, `typescript-eslint`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `@typescript-eslint/type-utils`, `@typescript-eslint/typescript-estree`, `@typescript-eslint/utils`. These findings are in development lint tooling; the production-only audit is clear. Avoid processing untrusted glob patterns with affected tooling. A later approved dependency update should follow compatible upstream fixes and rerun lint/build/tests; no override, major upgrade or automatic audit fix was applied here. The advisory identifies minimatch 11.0.1 as outside its affected range, but forcing that major version under a dependency expecting 10 is not assumed safe.

Dependency paths are saved under `artifacts/eo-prod-01-2026-11-26/`; fresh 27 November audit and secret-scan reports are under `artifacts/eo-prod-03-2026-11-27/`. A heuristic scan of 122 tracked/nonignored text files found no recognised token/private-key literals and no sensitive environment/key filenames. This is not a comprehensive security guarantee. Folio's separate owner-confirmed containment status is recorded in PROJECT_REGISTER.md, not re-audited here.

## Proposed explicit release file list

This exact 19-file list is owner-approved for staging and commit under EO-PROD-04. Include only reviewed changes to:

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

No extra release paths are authorised. Generated diagnostic reports remain ignored. The complete approved `caseStudies.js` copy is applied; CONTENT_REVIEW.md retains the exact wording and provenance.

Excluded: `blender/scripts/pipeline_scene.py`, `.claude/launch.json`, `npm-audit-report.json`, `.env.local`, all generated `artifacts/`, `.next/`, `test-results/`, downloaded source assets, local secret-bearing files and unrelated repositories. The experimental Blender source is preserved, not rendered/reverted/deleted. Existing approved public film files are already tracked and unchanged, so no new film staging is needed.

Suggested commit: `feat(portfolio): promote cinematic homepage and preserve chapter navigation`.

No AI co-author trailer or promotional signature. Preserve Prathmesh Pawar as the configured author/committer and verify the resulting metadata. Commit, normal feature push and isolated preview are authorised; production is conditional on accepted preview and real-device results. This dated pre-commit review does not claim publication already occurred.
