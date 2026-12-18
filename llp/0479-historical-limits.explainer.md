# What the historical checks establish

**Type:** Explainer
**Status:** Active
**Systems:** Pairing, model bounds, correspondence and observation domains

## R-415

Q69 checked bound. Apply this ruling to the 296 entries under
[Pairing review rulings](0002-using-llp-in-react-tla.guide.md#pairing-review-rulings).
Use the named config and the observed word or model property in each
entry. If it supplies only a proposed extension, an unintegrated
experiment or a source argument, the proposed result earns **zero**
additional checked credit. The table below accounts for each row once.

| Register | Existing scope | Scope limit | Excluded extension | Source only | Documentation correction | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [P1](0002-using-llp-in-react-tla.guide.md#p1--core-and-host-contracts) 01–68 | 37 | 24 | 6 | 0 | 1 | 68 |
| [P2–P4](0002-using-llp-in-react-tla.guide.md#p2p4--flight-wire-transport-producers-and-service) F01–F58 | 8 | 39 | 8 | 0 | 3 | 58 |
| [P5–P6](0002-using-llp-in-react-tla.guide.md#p5p6--return-rendering-framing-streams-and-replies) 01–43 | 5 | 35 | 2 | 0 | 1 | 43 |
| [P7](0002-using-llp-in-react-tla.guide.md#p7--host-platforms-react-apis-and-library-contracts) S25–S31 | 11 | 47 | 13 | 0 | 0 | 71 |
| [P8–P10](0002-using-llp-in-react-tla.guide.md#p8p10--flight-capture-streams-and-mixed-roots) 01–38 | 1 | 21 | 0 | 16 | 0 | 38 |
| [P11](0002-using-llp-in-react-tla.guide.md#p11--final-tree-lift-s38) 1–18 | 5 | 12 | 1 | 0 | 0 | 18 |
| Total | 67 | 178 | 30 | 16 | 5 | 296 |

Use the [property table](../conformance/bound-table.tsv) to identify the
configured profiles and their own rulings. Preserve a stronger result if
its proof applies to exactly that projection. For example, the
[two-slot collision argument](0004-conformance-and-verification.explainer.md#q60-argument-for-one-observation-predicate)
concerns injective content renaming alone. A change in lane order, a new
callback position or a new owner with the same value can change the next
action even when the set of projected values stays fixed. Neither
stabilizing search counts nor a common image in a contract proves
equivalence of the callers.

### Core and host observations

Use [R-127](0004-conformance-and-verification.explainer.md#r-127)
for the configured core profiles and
[R-129](0004-conformance-and-verification.explainer.md#r-129) for the
words. In particular, a reachability oracle at a terminal cursor
does not check the provenance of its input. The following distinctions
govern the proposed stronger properties.

| Rows | Positive evidence | Stronger claim excluded |
| --- | --- | --- |
| P1.05, .27 | Class inclusion after publication and the configured render choices. The disabled sync-only publication after acknowledging d1 still satisfies the old postcondition. | Availability of every input from a postcondition or one enabled choice. Check the guard for the actual prefix and adjustment domain. |
| P1.17, .18 | [LogPrefix](../tree/l0/scheduler/TraceScheduler.tla) admits a short final log. Exact mock logs have their own runtime comparison. [WellTyped](../tree/l0/root-schedule/TraceRootSchedule.tla) uses the acceptance flag that the configured companion checks. | Final log equality from LogPrefix or standalone alphabet validation after acceptance has failed. |
| P1.45, .55 | Suspense callers validate the five tags. Noop can finish a construction-only word. Its commit comparison is separate. | Rejection of an arbitrary tag by Offer or existence of a commit from a closed prefix. |
| P1.56, .61 | [Test frames](../tree/l3/test/TraceTestHost.tla) compare a set and corresponding nodes. [Singleton frames](../tree/l3/dom/TraceDOMSingletons.tla) compare acquired keys to true bindings. | A duplicate entry preserves a set. Removing or adding a false entry preserves the acquired keys. Supply unique frame IDs and the complete binding domain if required. |

Apply these later results to the narrower cases they cover.

* P1.08, .11–.16, .21–.25 and .32–.33. The fresh-before-pinged case
  now has a discriminating [selector check](0461-composition-queue.explainer.md#r-400).
  [R-401](0461-composition-queue.explainer.md#r-401) distinguishes all ten
  adjacent transition allocations including wrap. [R-402](0462-composition-root.explainer.md#r-402)
  binds observed receipts to the tested schedules. Keep the symbolic
  leaf abstract. Neither release internals, an extra simultaneous lane
  nor an inverse simulation follows. Only the alternate Reconciler
  profile admits the idle antecedent. Retain the
  [service conditions](0456-scheduler-environment.explainer.md) including
  clock, yield, settlement and arrival assumptions for the selected model.
* P1.29, .36, .38, .53. [Commit observations](0451-commit-observations.explainer.md),
  [replay](0467-composition-replay.explainer.md) and
  [commit recovery](0477-commit-errors.explainer.md) give separate evidence
  for ordinary lists, replay suffixes and one synchronous failure. A
  restored attachment and the same host tree alone do not prove callback
  order, service or absence of a second publication.
* P1.44, .46, .49 and S31. A [store batch](0463-composition-store.explainer.md#r-405)
  needs the actual ordered reader occurrences. A later repaired frame cannot
  establish freshness at the first frame. [R-408](0464-composition-resource.explainer.md#r-408)
  and [R-409](0464-composition-resource.explainer.md#r-409) distinguish the
  write fence and the tested recovery. Cross-root atomicity and indefinite
  freshness are outside these observations.
* P1.58, .60, .64, .66, .68. Match the actual host calls, availability,
  ownership and settlement before reusing a resource, hydration, Fizz or
  bridge result. A replayed successful response gives no converse choice
  relation for a replacement host.

### Flight and the final tree

[R-128](0004-conformance-and-verification.explainer.md#r-128) and the
[Flight bound review](0090-flight.explainer.md#plan-14b-review-of-flight-checked-bounds)
govern each corresponding local limit in LLPs 0090–0300. Preserve
[Q70](0003-sources-and-rulings.explainer.md#q70-plan-9-landing) including
the enrolled failures. In particular, retain the following boundaries
when a local table says a larger domain remains open.

* F01–F31, F51–F53, F57–F58 and P8–P10 items 1–8. Require the same
  author and schedule, ownership, metadata, channel order and writer
  cuts. F57 assumes the returned word names its scheduled fixture.
  The launcher chooses initial publications using that name, so its
  acceptance cannot authenticate a swapped label. Keep the registered
  constructor profiles separate from bare-first identity failures under
  R-093 and R-096. A successful registered-home word cannot remove
  the failing author from the domain.
* F32–F50, F54–F56 and P5–P6 items 01–26. Keep actual terminal,
  surplus, reentrant and later submitted calls. The proposed fixed
  rejecting ordinal in F34 is a different machine. Q63 retains the
  serviced calls and Q64/Q65 retain the failing programs. The offset
  quotient in F41 applies to its three exact words. General producer,
  re-split, callback and renderer service need the same owner and work
  history. Equality of completed output does not imply equality of
  dispatch times.
* P5–P6 items 27–43 and P8–P10 items 9–14. Keep byte offsets, reader
  mode, storage ownership, detachment and terminal history. In
  [R-104 Row 70](0090-flight.explainer.md#r-104-row-70-plan-14b),
  enqueue can detach storage used by another retained view. The 105
  abstract orders and historical 243,750-state run give **no** landed
  model or public-path credit. Replies, invocation, form submission
  and the designated result keep separate evidence. Binding-specific
  manifest resolution is excluded under Q18/Q73.
* P8–P10 items 15–38. Source arguments about development fields,
  reader counts, Date identity and Blob allocation do not supply a
  shared execution of producer, framing, callback and final drain.
  Each configured property keeps its own profiles only. A common
  prefix cannot identify the branch selected after a reentrant wake.
* P11.1–18. [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088)
  requires fixed render inputs and no retained delivery history.
  [R-095](0093-flight-wire.explainer.md#r-095) adds its exact serviced
  immutable-list programs. Exclude arbitrary registrations, unbounded
  recursion, host hint effects, optional read extensions and transfer
  across builds. The [missing Q61 manifest](0162-flight-final-tree-lift.explainer.md#verification-and-completion)
  earns no reproducibility credit from the different Q54 and iterator
  digests. The saved traces keep their own provenance.

P1.41, F01, F28, F58 and P5–P6 item 41 are resolved by the reported
build, landing scope, E-before-EOF witness, artifact stamp and abstract
length distinctions respectively. The fixed lengths 73 and 67 in
[the action result model](../tree/l4/flight-action-result/FlightActionResult.tla)
are model inputs. They predict no exact fresh development byte length.

### Platforms, APIs and libraries

For S25–S26 use the surface and event limits of R-111–R-119. One
ordinary surface omits revision branches and overrides. A registration
word or an explicit flush opportunity does not derive eligibility for
other plugins, containers, nested dispatch, roots or blocked intervals.

For S27–S29 the [five surviving controls](0002-using-llp-in-react-tla.guide.md#targeted-evidence-for-the-platform-dispositions)
identify precise exclusions. Reversing a callback list after planning
escapes a plan check (S27-02). Removing both legacy events preserves
a conditional order check (S27-06). Substituting a constant snapshot
preserves equality of the recorded values (S27-07). A different
nonempty old capture preserves the emptiness test (S29-09). Rejecting
a supported no-work gesture escapes the standalone checks but fails
the caller at position 9 (S29-11). Credit the last outcome only in
the caller and replay. Keep these controls as limits of the properties,
with no React failure inferred from the artificial edits.

S27-09 requires stable records whose own string keys are enumerable.
A hidden right-hand key can satisfy the membership test while a
different enumerable key supplies the length. S28-06 has a separate
two-node unmount observation. The observed absence of a late call
does not turn a consumed once-listener model word into a live-listener
check. For S28–S29 lifetime, memo and cache claims apply the exact
[history](0452-lifetime-history.explainer.md) and
[cache](0455-cache-observations.explainer.md) profiles with their
identity, visibility and arity premises. Exclude other Fragment
operations, compiler transforms and arbitrary host timings.

S30 retains the [R-159 hook boundary](0328-devtools-hook.explainer.md#r-159).
Recording an attachment does not exercise real backend connections or
frontend delivery. Separately checked add-on programs and
[debug values](0400-debug-values.explainer.md#r-200) keep their own
finite evidence. For S31 use [R-163](0329-library-selector-store.explainer.md#r-163)
and the [router caller](0330-library-cache-router.explainer.md).
A supported import and a matching finite prefix cannot establish
notification service, arbitrary generation management or a general
implementation refinement.

For subsequent local profiles the [catalogue](0331-contract-catalogue.guide.md)
and [composition register](0476-composition-coverage.guide.md) identify
the applicable premise sets. Unsupported words, wider callback counts,
larger cohorts and arbitrary mixed schedules remain outside the
respective checks. No pair disposition removes the Q115 notice on
another binding.
