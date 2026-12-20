# Local reduction of completed schedule agreement

**Type:** Explainer
**Status:** Active
**Systems:** Abstract schedule refinement (Flight)

## Intent and status

Give two sufficient local proof rules for pairwise convergence of
completed observations. Neither rule defines which producer schedules
are legal. An abstract commuting extension can be useful even when some
of its orders are not realizable by the implementation.

## Behaviour

### B1: Certify the instance before comparing schedules

This rule is prose-only. Fix authored input, outcomes, Node webpack binding and
mode. Quantify over every legal completing schedule of that input.
Supply one instance independently of the schedules. For each emitted
word, justify a role-preserving interpretation of all its relevant
occurrences into that instance, with complete accounting. Certify
immutable logical payloads, writer ownership, dependency and read order,
observed aliases and terminal roles. Raw IDs, wire reference spellings
and arrival positions need not agree. Same-ID reused frames need
distinct role/ordinal keys. Equal payloads do not identify owners.

The interpretation may erase proved silent work or expand a concrete
callback into several abstract steps. Account for partial input, demand
and service in that simulation. At a fixed byte offset the normalized
framing residue may include a deferred empty occurrence for comparison,
but that does not certify actual dispatch or a ready writer. Prove the
empty-row service premise separately. Partitions are in-order delivery
choices for one word. They are not a set of all schedules.

### B2: Preserve the observation in context

This rule is prose-only. Use a normalized state space Q with initial
state q0, an explicit completion predicate and an observation on
completed states. Require each legal concrete run to project to a path
from q0 (stutters and finite step expansions are allowed). Concrete
completion must project to abstract completion with the same designated
observation. Use one stable site-slot naming per run that preserves and
reflects aliases across the whole observation. Keep order, terminal
value/status and presence of fields wherever the comparison observes
them. Do not discard a history that an allowed observer retains.

If specifying on representatives, require equal normalizations to give
the same completion and observations and to admit matching labeled
steps in both directions, with equal resulting normalizations.
Alternatively prove simulation directly into well-defined quotient
rules. Equality of current observations alone is not this congruence:
hidden state can change a later read, the enablement of a continuation,
or what still needs service.

### B3: Check the local forks of the abstract rules

Use either contextual commuting squares for a fixed finite occurrence
poset or local joinability in a terminating normalized reduction, as
specified below. Checking agreement alone cannot establish a common
value is the right one. The executable fixture independently checks the
rank certificate of each individual commit.

TLA tree/l4/schedule-reduction/ScheduleReductionContract.tla#LocalDiamond
TLA tree/l4/schedule-reduction/ScheduleReductionContract.tla#CertifiedCommits

### B4: Drain requires a separate service argument

After external premises hold, use a well-founded measure on outstanding
work. Show every incomplete admitted state has an enabled progress step,
and that the service assumptions force eventual progress while work
remains. This excludes infinite idle behavior as well as infinite
strict descent. It does not follow from pairwise convergence, which
quantifies only over completed runs.

TLA tree/l4/schedule-reduction/ScheduleReductionContract.tla#FixtureDrains

## Boundary contract

An abstract overapproximation may admit extra paths if the local theorem
holds on the larger space and every concrete completion lands in its
common observation class. The proof then changes only abstract paths.
If swaps or joins are claimed to be *concrete*, instead prove the
required replacement paths are themselves legal, including their suffix
and required service. Neither a role graph nor two observed producer
orders proves that condition.

## Sources

- [all-order coverage](0090-flight.explainer.md#wire-schedule-obligations) supplies the
  all-orders quantifier and cutoff argument preservation test.
- [LLP 0100](0100-flight-row-completion.explainer.md) supplies fixed-word
  framing and the acyclic writer boundary.
- [LLP 0101](0101-flight-ordered-completion.explainer.md) and
  [LLP 0103](0103-flight-sequence-bridge.explainer.md) supply the two
  concrete ordered refinements. [LLP 0102](0102-ordered-sequence-composition.explainer.md)
  supplies the rank and prefix certificates.
- [LLP 0104](0104-flight-byte-object-product.explainer.md) supplies the
  shared-input role proof for differing words in the paired family.

## Invariants

- INV-SCHEDULEDIAMOND TLA tree/l4/schedule-reduction/ScheduleReductionContract.tla#LocalDiamond
- INV-SCHEDULECERTIFICATE TLA tree/l4/schedule-reduction/ScheduleReductionContract.tla#CertifiedCommits

## Model

### Fixed finite occurrence poset

Let E be finite and P a strict partial order on its distinct occurrence
keys. Let D be the consumed ideal. At each reachable (D,q), precisely
the minimal elements of E minus D are eligible for the next abstract
step. For each eligible e let its rule be a total function on those
normalized states, changing D to D union {e}. No two different keys
have the same consumption bit. All projected completing paths consume
exactly E, and there is no additional observed work after that path
unless it is included in q or E. Encode required order as edges. Split
batches into primitive occurrences only when the simulation proves
that expansion. Demand that is not part of E needs erasure or a
separate service premise. Optional externally observed events cannot
just be erased.

For each reachable (D,q) and two distinct eligible events e,f, check
that both residual steps remain eligible and
`step(f,step(e,q)) = step(e,step(f,q))` in Q (with D updated each time).
Only incomparable events can be simultaneously eligible. Equality of
the states, including the ideal, makes every common suffix legal and
gives identical normalized suffix results by induction on its length.
Every linear extension is executable by the eligibility and totality
premises. To transform one extension into another, move the first
unmatched event of the target left across the intervening events in
the current extension. No intervening event can precede it in P
(all predecessors are in the matched prefix), and none can succeed
it in P (it would be too early in the current extension). Each swap
therefore starts at a reachable ideal with both events eligible.
Fix the matched prefix and repeat on the finite suffix. The squares
give the same endpoint in Q for every extension, including E empty.
The result applies to a subset of the extensions via simulation into
this space even if transforming two real schedules uses unrealizable
intermediate orders.

For a reduction restricted to actual completing orders, the exact
connectivity requirement is that the chosen verified moves link the
orders being compared, or that agreement between the disconnected
components be proved independently. The least needed equality per move
is of the compared completed observations, not raw states; normalized
state equality gives a reusable sufficient test for *all* legal suffixes.
The full linear-extension premise is a way to obtain connectivity,
not a necessary condition for agreement.

### Variable expansions and local joins

Alternatively take a relation on reachable normalized states. Remove
only semantically silent stutters. Every remaining step must strictly
decrease a well-founded rank. For every immediate fork q -> u, q -> v,
require a common reduct w with u ->* w and v ->* w, allowing empty arms.
Require that projected completions are normal forms, or map to normal
forms by an observation-preserving tail. Account for that tail in the
simulation. For a nondeterministic rule this includes forks created by
different outcomes of the same label. Legal multi-step joins suffice;
the paths need not use identical occurrence lists.

Here is the induction. Two paths out of q with an empty arm join at the
endpoint of the other. Otherwise take their first successors u and v
and a local join w. By induction below q, the endpoint of the first
path and w join via paths from u, and the endpoint of the second path
and w join via paths from v. Join those two joined descendants by
induction at w, also strictly below q. Thus all finite forks join.
In particular two reachable normal forms must coincide, so completed
observations agree. A rank used for this argument does not force any
concrete scheduler to take a step, and a join that needs unmodeled
input, illegal demand or a transition out of an actual final observation
does not establish the premises. Post-input drain can use a different
rank, for example outstanding receipts, then commits, then grants,
then publications, with no new obligations in an earlier phase.

### Minimal ways the argument can fail

- The lifting premise fails as soon as *one* completing schedule lacks a
  faithful image in the common instance. A missing or reassigned owner,
  alias split or different terminal suffices to invalidate the
  certificate, without establishing two different completed results.
- An incomplete eligibility rule can remove all swap paths between two
  reachable order classes, even with every available swap sound. A
  single failed square at a reachable prefix invalidates that local
  check, not necessarily the reduction by joins. Later work may erase
  the difference. A bad square witnesses a convergence failure only
  with legal completing continuations that expose the discrepancy.
- With the lifting and normal-form premises intact, distinct reachable
  normalized normal forms imply a reachable nonjoinable immediate fork
  in a terminating relation, by contraposition of the induction.
  Nonjoinability alone does not imply different *observations*.
  Conversely an unjoinable fork with both arms able to finish and
  distinct observed normal forms is a counterexample if both paths
  lift to legal concrete completions. An artificial fork in an
  overapproximation can merely invalidate the chosen abstraction.
- A nondecreasing live cycle invalidates that rank argument, and a
  reachable incomplete dead end or an admissible infinite idle run
  defeats the corresponding drain claim. None on its own gives two
  different completed observations.

### What a finite check can cover

For arbitrary site counts in the acyclic commit rule, each enabled site
writes only its own slot, reads only its immutable input and fixed
prerequisite slots, and adds its own key to D. Two eligible sites cannot
read one another's writes. Each leaves the other's guards and ordered
arguments unchanged; shared reads are read-only. The terminal depends
on every site and has no concurrent competitor. These are exact
support arguments, not estimates based on observed graph size.

Equivalently, a proposed exhaustive *local* test needs a projection from
every reachable tested obligation to a finite representative that
preserves both guards before and after the steps and preserves and
reflects equality of the compared results in context. Factor held-fixed
arguments into an immutable local environment or prove a finite
abstraction of its value tests. Rename only names with the same role
while retaining equalities, dependency direction, read position and
owner distinctions. For these squares the affected slots are just the
two distinct owners; given the footprint theorem, the only nontrivial
case has both enabled, incomparable and writing disjoint slots.
Their prerequisites may overlap without creating another case, since
no argument changes. Comparable pairs and terminal versus live work
cannot form the fork. At an ordered prefix the only publication has
the next owner and all other positions are summarized by the prefix
invariant. At a byte offset splitting reads does not change the
consumed prefix. None of this quotients a rule that reads arbitrary
queue history, tests the size of its predecessor closure, shares live
mutable state, or observes uncaptured identities without a new
support proof. Likewise, local safety representatives do not preserve
fair failure to drain merely because the checked models terminate.

The bounded explicit configuration fixture enumerates topologically numbered predecessor
graphs including zero sites. Main uses up to four sites and fan-in
one, and alt uses up to three sites and fan-in two. The standalone
zero profile uses up to four sites with uncapped fan-in. The fixture executes
each legal single commit, then a terminal, with symbolic key sets as
values. The keys encode prerequisite identity for this fixture, not
native allocations or ordered data.

LocalDiamond asks about candidate pairs from the independent ideal rule,
so a restrictive implementation
guard cannot make that test vacuous. In each profile a two-site graph
with no edges supplies two eligible commits at the initial state.
CertifiedCommits compares
to the rank recursion rather than a second copy of the same updates.
The history control reads unrelated consumed keys and breaks a square.
The gate control hides one branch despite its ideal eligibility. The
shared-wrong control passes the local test but fails its certificate.
The stalled terminal passes safety but fails FixtureDrains.

In the positive fixture combined weak fairness suffices because Next remains
enabled at every incomplete state and each Next decreases the number
of unconsumed keys. This fixture does not check arbitrary joinability,
a producer mapping, or concrete scheduler fairness.

### Candidate applications of the reduction

| Boundary | Proposed application | Remaining limits |
| --- | --- | --- |
| LLP 0100 benign complete ordinary word, with the stated framing range, UTF-8, stable input, installation and empty-row premises | Fixed-word framing by normalized prefix/residue induction. At the abstract ready boundary, the unique-writer acyclic closure instantiates the poset square once prerequisites are supplied. Its audited mixed values retain the specified Map/Set sharing, fresh views, Blob, string FormData and single synchronous iterator drain. | No general producer role correspondence for arbitrary ordinary words, direct ordinary results or final empty frames. Fixed-word slicing is not a byte-level swap proof. |
| LLP 0101/0103 successful object ReadableStream, plain first item with fresh Blob and nested view, direct scalar text or Uint8Array second item, local C | The authored roles fix the occurrence/writer instance, including installed binary definitions, independent Blob input and the following nonempty input for an empty item. After framing, acyclic commits commute as above. Effect publication uses the single-next-owner prefix rule with close behind the earlier blocked item. | No assertion that every extension of producer edges is reachable, or that a concrete callback can swap with the parser or a controller effect. |
| LLP 0101/0103 single-shot async generator with the same item shapes and an explicit plain return with its own fresh Blob | The authored roles fix the same kind of writer instance, separately for this shape. Logical item and return slots have fixed owners. Actual successful settlements refine indexed results, not a settlement-order log. The logical prefix expansion is certified; extra calls have the separately fixed done/undefined result, outside the index. | No equality with the stream or of notification histories. No requirement that the return settle before extra calls. |
| LLP 0104 paired byte and two-item object stream on one main response | The independent authored byte windows and object/handle sites certify one instance across differing emitted words. The prefix product projects shared delivery to local steps, including the byte slice offset under the audited default/BYOB constraints. The ordinary writer subgraph admits the same abstract commit squares. Both actual local drains, not response close, certify completion. | No independently served endpoint, pending BYOB at local close, joint capture, or proof of concrete swap closure. |

LLP 0107 applies the same abstract writer reduction to ordinary root
and Promise models across producer orders. Each word independently
needs LLP 0100's framing range, even after successful producer drain.
The local reduction does not remove this concrete premise or restrict
the all-orders obligation to the instances it can certify.

LLP 0102 is the abstract adapter, not another audited concrete family.
The sequence and product arguments use rank and prefix cases for
noncommuting observation steps. The local reduction explains how an
abstract writer-order argument might compose with those cases. The
concrete transfers remain open beyond the recorded finite checks.

## Rulings

A bounded pass does not establish all arrival orders. The
[failure summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin) records the counted failures. No
protocol-wide cutoff or expansion of an equivalence is established.

## Verification and completion

The historical TLC check requires an isolated snapshot of the committed
baseline `84064e22` with only the schedule-reduction changes in `f12ffd11`
added. The all-order coverage baseline SHA256SUMS digest is
`81a8b9bcc80b815890854c3290d1928249d2ce3dbf0e294b22377988ec7b4cfe`.
The focused check does not regenerate that prior evidence.

Source checkout only. The current Everystate checker creates `report_dir`,
so choose a path that does not yet exist.

```sh
pnpm exec sh scripts/model/controls/check-schedule-reduction.sh "$report_dir"
```

The model checker runs main and alt and the mutant in
`tree/l4/schedule-reduction/schedule-reduction.mutants.mjs`. It makes
the stall control unconditional in alt and violates `FixtureDrains`.

Protocol-wide convergence is not established for faithful common instances
or separate proofs of all remaining legal completing pairs, including
general producer roles and installation, broader direct results and
final empty items, multiple blocked successors, cyclic/lazy writer debt,
unsuccessful terminals and cancellation, broader byte-controller and
cross-channel close, and module, argument, ledger and debug dependencies
and their identity/service. No confirmed completed-pair counterexample
is added here. A full authored round trip and the separate decoded convergence renderer
correspondence remain unproved by this unit.
