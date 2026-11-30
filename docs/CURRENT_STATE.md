# Engineering Observatory — recovery record

**Latest: 28 November 2026, EO-PROD-04 pre-commit checkpoint.** Stage 2 is accepted for the already-authorised isolated preview. Read the latest dated section at the end; older states below are retained recovery history. Production is still conditional on actual accepted preview and real-device evidence.

Task: **EO-PROD-01**. Reviewed 26 November 2026 (Europe/London).

Continuation: **EO-PROD-03**. The later 26 November handover was reconciled while verification continued. Build `V9EcwH1IrjqjJXJNDBI7N` and all application/dependency/configuration hashes match the final candidate; only test coverage and documentation are being extended. No rebuild is necessary for Markdown/test-only changes. This chat is the sole authorised portfolio implementation session.

## Verified starting state

- Worktree: `C:\Users\prathmesh pawar\.codex\worktrees\portfolio-observatory\prathmesh-portfolio`.
- Branch: `feature/scroll-code-cinema`.
- HEAD and remote feature branch: `879950e75ebb9a9ad4e7481792cf7c26891b2ef9`.
- Remote `main`: `f42e1f69e10d92432134be7c5f4299cba2104109` (read-only `git ls-remote`, not fetched/merged).
- Origin: `https://github.com/prathmeeesh/prathmesh-portfolio.git`.
- Nine modified tracked files, no staged changes, untracked `src/app/legacy-home/` at recovery. These pre-existing changes are preserved.
- The local root already reuses the approved cinematic page; the alias has canonical `/` and noindex. The previous root is preserved at `/legacy-home`, noindex.
- No other active Codex chat for this worktree was returned in the recent-chat inventory. No Node/Blender process or listener on ports 3100/3200/3300 was observed before verification. This is a point-in-time observation, not a lock against manual editing.

## Live state is different

Read-only HTTP requests returned 200 for both production routes:

| Route | Actual server-rendered H1 | Canonical |
| --- | --- | --- |
| `/` | Engineering what comes next. | `/` |
| `/code-to-experience` | Software starts with a human idea. | `/code-to-experience` |

Vercel identified production deployment `dpl_AHRdLruZCxN5G8Hn539RkGXYiica`, state READY, source `cli`, at `prathmesh-portfolio-5ja4jbi5s-prathmeeeshs-projects.vercel.app`, aliased to the public domain. No Git SHA was supplied for that deployment. READY is deployment state, not a substitute for browser QA. No deployment was created or changed during this review.

The cinematic alias is public. The local homepage promotion remains unpublished. Earlier records describing all cinematic work as unpublished, or the Three.js Chapter 01 upgrade as the active objective, are obsolete.

## Runner and interrupted jobs

Runner implementation is v4.1. Its last heartbeat is **20 November 2026 14:37:03 UTC**, PID 29444; it is not a current running-job signal.

- 189 lint: recorded exit 0.
- 190 build: recorded exit 0.
- 191 cinematic compatibility suite: recorded exit 0; historical evidence only.
- 192 full regression: log stops at mobile test 132 with a failure; no completion record. Treat as interrupted, not passed.
- 193–199: parked, not rerun.
- 200–204: still queued, no done records. They are not fresh results.

**Later update:** after the additional Claude/ChatGPT handover, a fresh directory inspection found 200–204 no longer queued. The handover reports their clearance by Claude. This session did not remove or execute them through the runner. The initial queue observation above is retained as a dated recovery fact, not current pending work.

Direct Windows tooling is available in this session, so verification runs directly, sequentially. The dormant queue is left untouched. Do not start the runner concurrently with direct builds/tests. If a later session requires the bridge, first reconcile this report and the pending queue, then use:

```powershell
Set-Location 'C:\Users\prathmesh pawar\.codex\worktrees\portfolio-observatory\prathmesh-portfolio'
node scripts/job-runner.cjs
```

The Playwright configuration owns **3100**, whereas standalone profiling uses **3300**. The handover's blanket reference to a 3300 test server did not describe the actual regression configuration.

## Preservation evidence

Recovery evidence is in ignored `artifacts/eo-prod-01-2026-11-26/`: source-file hashes, pre-existing diff and archive-page copy. Existing November 20 checkpoints, job logs, diagnostics and M4 evidence remain intact.

All **1,374 cinematic files / 51,791,440 bytes** match the approved November 20 SHA-256 manifest. The six sequence variants have 288 pipeline, 240 runtime and 150 library frames each. No films were regenerated or re-encoded.

CV SHA-256: `b0278fe8521f99c92e2d2ff076e80d03411cb4ee708d656deed66a073955b81f`.

The external `G:\Engineering-Observatory` backup was not accessible during recovery. An earlier backup job is parked. No verified completed external backup is claimed. Local checkpoints are not an off-device backup.

The later handover identifies experimental, unrendered `blender/scripts/pipeline_scene.py` work as release-excluded. No working-tree diff for this file appeared during reconciliation. Regardless, it is excluded from the explicit staging candidate; no script restoration, regeneration or deletion is authorised. `.claude/launch.json`, `npm-audit-report.json`, `.env.local` and `artifacts/_to_delete/` are also excluded and are not tracked/staged in the current check.

## Verification and next task

Recovered `.next/BUILD_ID`: `_Cey511iZDOwvchBMGQXl`; it does not prove the later working-tree changes were tested.

Fresh build: `5IF9xmL_p8p2nm4EMp5_F`, based on HEAD above plus the preserved working-tree promotion. Lint and production build exited 0. See `RELEASE_READINESS.md` for final test results, remaining gates and the next task.

No commits, pushes, merges, dependency fixes, film edits, CV edits or deployments are authorised by this recovery task. Folio and the remaining projects follow after the homepage milestone; they are not being modified in parallel.

## 27 November completion checkpoint

Corrected full regression completed: **333 passed, 0 failed, 12 skipped**, no retries, exit 0. Build `V9EcwH1IrjqjJXJNDBI7N` and application-source hashes are unchanged. Captures, controls, accessibility checks, WebKit repeats and the eight-condition performance/memory matrix are recorded in `EO_PROD_03_VERIFICATION.md`. The test-harness corrections did not alter the approved cinematic implementation.

Local functional QA is complete; release approval is not granted. WebKit's earlier page-creation failure remains unexplained, and repeat traversal timing remains poor on Windows WebKit. Real Safari/mobile evidence or an explicit owner-reviewed exception, case-study wording approval and preservation/publication gates remain open. G: remains unavailable. Existing backups, raw failed-run evidence and generated diagnostic traces are preserved. The runner queue is empty; no competing runner was started. The owned local test/profile server has been stopped.

## Final approval package recovery — 27 November

The interrupted snapshot completed successfully: `artifacts/eo-prod-03-2026-11-27/candidate-snapshot-h5hCJh/` contains 19 valid checksummed copies and the tracked patch. All 81 candidate source/test/configuration hashes and the build ID still match; no heavy verification was repeated. Final documentation is separately preserved by `final-release-manifest.json` in the same evidence directory.

The port-3300 command reached Ready in 581 ms and ran for 17 minutes 49 seconds; its exit 1 was recorded when the owned server was deliberately stopped with Ctrl+C, not a startup collision or invalid build. No listener on 3100/3300 remains. G: was rechecked read-only outside the sandbox: the proposed backup directory returned false. No off-device backup is claimed.

The consolidated EO-PROD-03 report now contains exact skip reasons, ten readiness decisions, the 19-file staging proposal, exclusions and preview/production gates. Next recommendation: approve the case-study draft and reviewed publication scope, then an isolated preview for real Safari/physical-mobile assessment. **Production remains on hold.** No owner waiver, staging, commit, push or deployment has occurred. Folio remains outside this task and EO-LIVING-01 has not begun.

## EO-PROD-04 — latest state, 27 November 2026

The owner granted case-study/19-file/Git/preview approval and accepted the off-device backup gap. Production remains conditional on successful preview and accepted real-device evidence. The approved content is applied; no additional source paths were introduced. Lint passed. New production build `kAAVa3f7orgahTPFuA2Yb` completed with exit 0 after one incomplete build attempt whose partial log remains preserved.

The targeted run failed: **29 passed, 1 failed, 0 skipped**, no retries. Firefox crashed when following the Observatory case study's Explore the journey link. All other targeted cases passed, including this new case in the other four configured projects. Root cause is unknown. Stage 2 is blocked; no staging, commit, push or Vercel mutation was performed. The actual branch and HEAD remain unchanged. No physical-device evidence has been obtained. See RELEASE_READINESS.md and ignored EO-PROD-04 evidence before continuing. Do not restart a full suite or bypass the crash by removing checks.

## EO-PROD-04 — Stage 2 investigation and acceptance, 28 November 2026

- Starting source, 81 source/test/config hashes and build `kAAVa3f7orgahTPFuA2Yb` matched the refreshed 27 November candidate. No application code, cinematic asset, CV or dependency changed during diagnosis; no rebuild was needed.
- Original Firefox test failed once in isolation with a trace and process log. Seven controlled comparisons subsequently passed, including default-motion direct/link navigation, axe/no-axe and an already-used page; reduced motion was only a diagnostic control. No cause was established.
- Three independent executions of the original test passed with unchanged assertions, one worker and zero retries (13.590 s, 13.317 s, 14.295 s including runner overhead). The following five-project targeted run passed **30/0/0** in 154.222 s. Original failed evidence remains separate.
- A different existing case-study test was found to assert superseded copy. Before correction it failed on that text, not on browser navigation. Within the approved `tests/universe.spec.cjs`, the expectation now checks the approved pending-preview/release boundary and unverified physical-Safari statement. All original Folio, return-navigation and 404 checks remain. Its separate five-project execution passed **5/0/0** in 20.143 s. Neither this result nor 30/0/0 is a new full-suite run.
- Classification: **unresolved intermittent failure**, currently not reproduced by the controlled comparisons or the bounded acceptance repetitions. Memory/GPU/runtime/harness causes remain hypotheses. Do not claim a fix or universal browser stability.
- At this pre-commit checkpoint, branch and HEAD remain `feature/scroll-code-cinema` / `879950e75ebb9a9ad4e7481792cf7c26891b2ef9`, with no staged files. Remote feature and main match the recorded values. Production alias still identifies `dpl_AHRdLruZCxN5G8Hn539RkGXYiica`. The approved 19-file scope is unchanged.
- Next authorised actions: refresh release hashes and preservation evidence, stage the explicit 19 files, inspect the staged diff, commit with the approved message, normal-push the feature branch and create/verify an isolated preview. Record actual commit/deployment results separately after execution. Production must wait for accepted preview and physical-device evidence. Both local recovery snapshots must remain; the accepted off-device backup gap is not an external backup.

Evidence: ignored `artifacts/eo-prod-04-2026-11-28/`. No Folio changes or EO-LIVING-01 work occurred.
