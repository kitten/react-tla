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
