# Cinematic homepage — controlled release

**EO-PROD-04, 28 November 2026:** the owner authorised the exact 19-file candidate, complete approved copy, staging/commit, normal feature-branch push and isolated preview, and accepted the off-device backup limitation. Production permission is conditional on successful preview and accepted real-device results. Do not request already-granted permissions again. Following preserved Firefox failures, three independent unchanged-test runs and scoped verification passed; Stage 2 is accepted for an isolated preview with the intermittent risk retained. See RELEASE_READINESS.md.

This is the pre-commit release procedure. Actual commit, push and deployment outcomes must be recorded after execution. The earlier full regression belongs to the EO-PROD-03 build; the current production build is `kAAVa3f7orgahTPFuA2Yb`. No physical-device acceptance is inferred from local browser tests.

## Before Git publication

Review `RELEASE_READINESS.md`, browser/visual/performance evidence, `CONTENT_REVIEW.md` and the complete diff. The complete approved case-study copy is already applied. Preserve the original 29/1/0 failure, isolated crash and later successful checks as distinct evidence.

Recheck `git status --short --branch`, remote branch hashes and `git diff --check`. Existing base: `879950e75ebb9a9ad4e7481792cf7c26891b2ef9` on `feature/scroll-code-cinema`; no history rewriting. The remote main branch is separate and must be reconciled through an approved normal workflow.

Use the explicit reviewed file list in `RELEASE_READINESS.md`, never `git add .`. Inspect the staged diff before committing. Author and committer must retain the owner's correct identity. Do not add AI co-author trailers or promotional signatures; preserve required third-party asset/licence attribution. No global Git or assistant settings need changing.

## Authorised stages and remaining acceptance gates

1. Stage exactly the owner-approved 19 files and commit with `feat(portfolio): promote cinematic homepage and preserve chapter navigation`.
2. Recheck remote feature state and normally push `feature/scroll-code-cinema`. Do not merge main, force-push or rewrite history.
3. Create an isolated Vercel preview of the exact verified commit; record deployment ID, source revision and build evidence. Reuse a Git-created preview only if its source SHA and environment match.
4. Preview acceptance after browser verification of the actual preview URL.
5. Production promotion is conditionally authorised only after accepted preview and real-device evidence. Unavailable device evidence or a failed acceptance check is a stop condition; do not infer an exception.

Keep the existing production domain and deployment unchanged during preview work. No purchase or paid infrastructure change is authorised.

## Preview and production acceptance

- Root `/`: headline **Software starts with a human idea.**, title **Prathmesh Pawar | Software Developer**, indexable, canonical root.
- `/code-to-experience`: working shared implementation, noindex, canonical root; do not replace it with a redirect.
- `/legacy-home` and existing experiments remain accessible with noindex metadata.
- Chapter rail, Home/logo, back-to-top, native header links and browser back/forward/reload land at the intended section.
- Old `#projects`, `#journey`, `#skills`, `#top`, `#main` links still resolve to their mapped content.
- Case-study return links use `/#work`; Observatory journey uses `/#source`.
- Verify CV download hash, mobile menu, skip controls, motion/quality controls, reduced motion and readable professional information.
- Folio opens the separate read-only synthetic catalogue. No transactional production requests are part of portfolio verification.
- Verify console/hydration behaviour and compare desktop/mobile screenshots against the approved checkpoint.
- Record actual HTTP responses and deployment identifiers. Vercel READY alone is insufficient evidence of correct content.

## Isolated preview assessment plan

The owner authorised the isolated preview. The existing full regression remains the unchanged-engine baseline. Do not repeat it solely to create a preview. The approved copy was rebuilt and scoped checks passed separately; record the new build identity without relabelling the old full-suite result.

Deploy only the exact release commit, retain production aliases, and record its ID and actual preview URL. Use authenticated preview access or a temporary preview share link if required; keep protection enabled. Keep authentication state, environment files, diagnostic traces and private backups outside Git/deployment inputs.

On real macOS Safari and physical iPhone/Android, record device, OS/browser version, viewport, network and observed outcome. Check cold/warm forward/reverse traversal; all three films; no blanks or tab crashes; readable content at transitions; navigation/history; CV bytes; Folio read-only link; reduced motion; Pause 3D and quality selection; repeated traversal and background/resume. Assess slow loading without claiming that retaining the nearest frame is frame-accurate playback. Record timings where available and explicitly mark unavailable measurements. This is separate from the passing Windows browser-emulation evidence.

Sampled axe results do not replace keyboard and screen-reader review. Rendering stalls and the unexplained Firefox incident remain production considerations: preview acceptance must record remaining limitations and owner-reviewed real-device outcomes. If unusable, prepare scoped performance remediation and reverify; do not mask it with ambient animation. Content and off-device preservation decisions are already recorded. Request actual device testing when physical devices are unavailable; elapsed time is not acceptance.

## Rollback preparation

Previously observed production deployment: `dpl_AHRdLruZCxN5G8Hn539RkGXYiica`, created through the CLI, with no Git SHA returned by Vercel. Preserve it as a rollback reference and recheck availability before release. If the approved promotion fails acceptance, report the precise failure and recommend restoring the verified preceding deployment. **Obtain rollback approval before changing the production alias.**

Before any production action, record the then-current production ID, aliases and rollback candidacy. Promotion of a preview can rebuild using production configuration, so do not claim its bytes are identical to the preview. Verify the production-configured build of the same approved commit before assigning live domains. The rollback procedure is to restore the recorded prior deployment through Vercel rollback, then verify the root, alias, case studies and CV; document that rollback can change automatic domain-assignment behaviour. No rollback or promotion is part of the isolated preview stage.

Do not reset or delete local work, approved assets, historical checkpoints, release packages or backup evidence. An unavailable G: backup destination is a preservation limitation, not an application defect. Never include local environment files or historical secret-bearing Folio bundles in an unprotected/public release.
