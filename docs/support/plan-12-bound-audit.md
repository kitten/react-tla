# Plan 12 bound audit

Baseline `59ea39d2059772037b3c490b3513999f51d6443e`.

- [x] Inventory configured checks, LLP links, stand-alone profiles and gate reports.
- [x] Classify property bounds from checked evidence and stated assumptions.
- [x] Revisit R-103–R-107 and audit R-108–R-126.
- [ ] Record or resolve Q68 findings across Plans 1–11.
- [x] Correct current guidance under Q69.
- [ ] Pass exact-commit review and the strict gate, then land both refs.

Start with the configuration inventory so every reviewed argument can name a
specific property and profile. Treat a configuration, an exhausted search,
a runtime trace and a cutoff argument as distinct evidence.

## Audit artifacts

- [Property table](plan-12-bound-table.tsv) at the Plan 12 landing SHA indexed 1,294 distinct configured
  operators (1,285 in the tree and nine stand-alone additions) by exact module and operator, paired LLP rules, all
  configurations and the configurations that supply evidence. A
  configuration path points to its complete constants, overrides,
  transition system and constraints.
- [Search record](plan-12-bound-evidence.ndjson) records the positive
  runs of 446 tree profiles and 35 stand-alone script profiles, plus
  two intentional violations, and the three live Map/Set audit runs
  described below. One JSON record per configuration
  preserves the distinct and generated state counts. Everystate 0.4.7
  ran on an archive of the baseline. The audit changed no model or
  configuration. Selected reruns used four workers after the longer
  profiles reached the single-worker time cap.
- [Q68 sweep](plan-12-q68-sweep.md) records the corpus review findings.
- [Ruling review](plan-12-ruling-review.md) preserves the boundaries on
  the earlier evidence, including the distinction between checked
  profiles, historical results and Plan 11 coverage dispositions.
- The [inventory script](../../scripts/bound-inventory.mjs) prints
  JSON Lines with complete configuration directives, operator and
  invariant references, LLP rules (including prose-only rules),
  stand-alone profiles and the four committed strict report indexes.
  `node scripts/bound-inventory.mjs --table` regenerates the checked-in
  Plan 14 handoff, including later landed evidence in its own ledgers. The standard focused model runner also accepts an
  exact tree-relative configuration via `--only`.

R-127 covers 382 configured properties, R-128 covers 877, and R-129
covers 30 trace-only operators. One property has a Q60 justification,
one operator is a stand-alone expected-violation witness, and R-093
accounts for three Map/Set audit operators. Six other configurations
outside the model and stand-alone script runners are historical spike
and runner evaluation fixtures. The table separates controls from
passing evidence. The R-110 pressure-handoff probe
violates `NoPressureHandoffWithUnreadPrefix` to demonstrate reachability,
and the R-088 swapped-role control violates `Roles`.

## Live Map/Set boundary audit

The [stand-alone checker](flight-collection-row-boundary/check.sh)
reruns the two-word R-093 boundary. The checked-in
[actual configuration](flight-collection-row-boundary/actual.cfg)
uses `RegisterBare = FALSE`. Publication and fair completion exhaust
688 distinct states. The derived `#identity` profile enables the
identity invariant under the same producer and reproduces its
violation. The `#registered` profile retains that invariant and sets
`RegisterBare = TRUE`, a counterfactual control that exhausts 440 states.
The registered profile supplies sensitivity evidence. The actual
producer retains the R-093 identity failure.

## Q60 argument for one observation predicate

`FlightScalarIndependence!DistinguishPreserved` checks that distinct
authored slot values stay distinct after renaming. It reads only the
authored inputs. `Init` sets the second input to `RenIn(h, In1)`, and
`Next` and stuttering leave both inputs and `h` unchanged. In the
nonfaulty profile, each renaming is a permutation within one content
kind and identity elsewhere. If two original values differ in kind,
the kind is preserved. If they differ in content within a kind, the
permutation is injective. Singleton values stay fixed. A collision
would therefore have a two-slot witness in the same kind, represented
with two distinct contents. The primary profile provides three slots
and three contents per kind. The collapsed-renaming control reaches
such a collision and was rejected again in Plan 12.

This argument justifies the bound along the slot and content axes for
that predicate in the abstract input model. The checked execution
and completion predicates, the broader LLP 0165 B6 step projection
and the React correspondence have their own finite dispositions.

## Trace profiles

The 25 baseline trace templates and later trace entries use these runner and fixture sources. The
bound is the exact finite words the named runner builds from the
listed fixtures or recorded runtime observations, including the
variant settings of the committed reports. Template constants that
limit the fixture space remain visible in the property table.

| Templates | Concrete words and grading |
| --- | --- |
| Context, Effects, Lanes, Refs and UpdateQueue | Per-leaf `fixtures.json` and generated words in `kit/leaves.mjs` and `kit/explore.mjs`; respective `tree/l0/*/checks.mjs` replay the projected observations against the template. The queue generated profile uses the configured word bound and transition positions from the strict report. |
| Hydration and DOMHydration | The host and semantic replay passes of `tree/l3/dom/hydration-conformance.mjs`. The checked-in runner fixes the fixtures and generates both observation modules. |
| Updates, ContextPropagation, EffectsRefs, ExternalStores, Starvation, Cycle, SuspenseTransitions | Runner-owned fixture definitions and observation modules in the respective `tree/l1/*/conformance.mjs` files. |
| Reconciler | Fixture definitions and projections in `tree/l2/reconciler/conformance.mjs`. |
| DOMHost, DOMResources, DOMSingletons, Noop, TestHost | The respective `tree/l3` conformance runners and their fixture definitions, selected by the host and build variant. |
| FizzStream, FizzHydration | The respective `tree/l4` fixture and conformance modules. |
| FlightServer, FlightClient, FlightWire | `pnpm check:flight`, `pnpm check:flight-client` and `pnpm check:flight-wire`. All three focused runners passed again at the baseline pin and the release. Their generated observation modules and controls bound the credited trace checks. |
| SelectorStore and CacheRouter (Plan 16) | `pnpm check:libraries` uses `tree/l5/library-contracts/check.mjs` and `replay.mjs` to generate four 17-event selector words and eight 18-event router words at the pin. R-163 records the concrete replay evidence and controls. |

See the [strict reports](../../conformance/reports/) for the concrete
case IDs, status, grade and variant. Template `NeverAccepted`
operators encode reachability of the requested observation, so the
positive check expects that operator to be violated. The two Flight
server/client `Replay` template operators and Flight wire template
use the verdict specified in their focused runner. Neither an INFO
row nor an allowed FAIL supplies passing positive evidence.
