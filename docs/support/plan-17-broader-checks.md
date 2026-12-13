# Broader check exceptions for end review

Rerun from clean react-tla baseline
`620569a417a34ccce65dd339d9140e47921e1727` using the built React pin
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`, Node 24.22.3 and pnpm
12.14.0. All three commands returned exit 1 and reproduced the failures
reported against the previous baseline and Plan 15. These commands are
separate from the strict conformance gate.

| Check | Fresh observation | Ruling coverage and item for Phil |
| --- | --- | --- |
| RR9 scheduler windows and forged results, development/mutation, development/persistence, production/mutation and production/persistence | All four stop at `rr9-n3-requeue-sync-pass` at `assert.notDeepEqual`. The forged frame equals the observed frame, so the negative test never reaches the trace checker. | [R-043](rulings.md#r-043) records the historical two-render scheduling observation. There is no specific ruling on the post-refresh negative fixture. [R-158](rulings.md#r-158) is related queue behavior, but the failed assertion alone does not establish a shared cause. Review or reseed the witness in separate work. |
| Each replay rule of the contract and host queue has a mutant that rejects its witness | For `an unclaimed walk flushes re-queued ordinary work`, the checker returned `{ accepted: true }` where the test expected false. | The scheduling premise is related to R-043. No ruling on the surviving mutation was found. Review the reachability and sensitivity of the named negative control. |
| `strict-mode-skip-passive-cleanup` development mutant injection | `Expected one .react/mutants/strict-mode-skip-passive-cleanup/ site in development`, thrown before grading the planted mutant. | No specific ruling was found. This is a failure to plant a mutation, so it supplies no positive or negative evidence about StrictMode cleanup. |
| Generated queue mutant `commit a finished identity before it is acknowledged` | Survived the `check:self-test` generated replay. The runner reported its name in the final error. | R-158 records the refreshed identity-no-op behavior, not a disposition for this surviving mutant. Review the generator witness and contract sensitivity. |
| Generated queue mutant `require every drained screen to equal the submission history` | Survived the same run. The runner reported its name in the same error. | R-158 distinguishes the screen from the submission history in a bounded case. No specific ruling on this mutant's survival was found. Review the missing distinguishing word or observation. |

## Evidence and commands

`pnpm test tree/l0/root-schedule/root-schedule.test.mjs` returned 42
passes and five failures. The four RR9 failures point to line 305.
The replay-mutant failure points to line 487. The mutant uses
`rr9-n3-requeue-walk-stays` in the
[root-schedule mutant list](../../tree/l0/root-schedule/replay-mutants.mjs).
The [test source](../../tree/l0/root-schedule/root-schedule.test.mjs)
records the expected observations and the independent negative assertion.

`pnpm check:leaf-mutants` failed in
[the patch-site guard](../../mutants/react/leaves.mjs) at line 18.
The StrictMode patch declaration is at lines 50–54.

`pnpm check:self-test` rejected the pinned build's drop-replay-copy
mutation in development and production and caught ten generated model
mutants before [the final survivor assertion](../../kit/self-test.mjs)
at line 69. The
[queue mutant list](../../tree/l0/update-queue/updateQueue.mutants.mjs)
defines the two surviving changes. A surviving mutant is evidence about
this test's fault detection, separate from a React behavioral finding.

## Fixes after end review

The failures above are baseline observations. The follow-up starts from
`cf617ca6071390d5b0b92aaa7c07428bb441c916` at the same React pin.

| Check | Fix and distinguishing evidence |
| --- | --- |
| Four RR9 forged-frame tests | On refreshed main, the first repeated discrete update in `CS+F S D+F` renders during its own microtask. The last flush logs only one default render, which makes the old forged frame identical to the real one. Adding a second repeat in `CS+F S S D+F` reaches the eager-drop path and restores the two-render witness. All four variants check that the one-render forge differs, projects successfully and is rejected. The old word still supplies the same negative control on 19.3.1. |
| Unclaimed-walk replay mutant | The refreshed main trace for `rr9-n3-requeue-walk-stays` no longer reaches the dropped ordinary-update path. The 19.3.1 trace for the existing word reaches it. The test first accepts the unmodified contract and then requires the planted mutation to reject that same trace. |
| StrictMode passive cleanup mutant | The refreshed development bundle calls `disconnectPassiveEffect(fiber, !1)`. The injector matches the new call in `doubleInvokeEffectsOnFiber` and still requires exactly one site. Both development hosts reject the planted mutant. |
| Two update-queue mutants | The generated runtime replay checks for a matching behavior, while these mutations affect the finite model's drained-order invariant. The self-test checks both with the existing model runner and requires failure of `convergesToInsertionOrder`. Early acknowledgement fails after 107,883 distinct states and submission-history equality after 105,759 distinct states. The ten other generated model mutants still use runtime replay. |
| Additional scheduler replay controls | Release traces still distinguish dropped-work retention, re-queueing and priority faults. Two new release words distinguish replacing an earlier dropped default update and restoring default priority after a blocking commit. A second repeated discrete update on main restores the gesture-order witness for both related mutants. The release continuous-work forge still reaches a pending lane 8 and rejects the altered frame. |
| Additional lanes plant failure | The pin now computes the removed-lane mask before assigning `root.pendingLanes`. The `lanes-drop-deferred` plant matches that assignment at its new location, and both build modes reject the mutation. |

## Verification

| Command | Result |
| --- | --- |
| `pnpm test` | 111 tests passed in 20 files, including all 47 root-scheduling tests and their 68 replay mutants. |
| `pnpm check:leaf-mutants` | 176 passing checks, including the StrictMode cleanup and dropped-lane plants. |
| `pnpm check:self-test` | All 12 queue model mutants rejected. The two pinned React build mutations and all existing negative trace controls passed their rejection checks. |
| `pnpm run check:llp-refs` | 1,606 references checked across 220 LLPs. |
| `pnpm run check:pairing` | 1,384 properties checked across 220 LLPs. |

The landing gate is `pnpm check:gate --mode both --host both`, with
the same committed strict conformance reports used for the Plan 17
baseline.
