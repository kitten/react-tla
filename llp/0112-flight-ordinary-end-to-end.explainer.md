# End-to-end ordinary Flight results

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node (Q18), with a separate Q61 renderer implication

## Intent and status

For every root and fixed successful outcome assignment admitted by
[LLP 0107](0107-flight-ordinary-certificate.explainer.md), in its ordinary
main-only production resource profile at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, the completed ordinary data
observation is the same for every legal completing schedule. It also
equals a specified projection of the authored graph. The first statement
compares decodes, the second compares a decode with its author. Neither
uses equality of rendered trees as evidence. This covers arbitrary finite
admitted shapes, not all finite authored Flight graphs.

## Behaviour

### B1: Fix the observation before selecting a schedule

Prose-only. Use the finite, immutable, addressable DAG of LLP 0107,
including edges through every fixed native Promise fulfillment. The root
is not a Promise. Its value and each distinct Promise's successful result
have their own owners. A repeated handle names its original owner even
when it has not settled. Include all designated results and their reachable
writes when comparing complete observations. A restricted set of demanded
results gives the corresponding restriction of this observation, not
license to count undemanded results as observed.

The observation records scalar values, record own fields and their order,
dense array indices and order, native binary kinds, sizes and ordered
windows, and handle outcomes. Relate object, array, binary and handle
identities across the **whole** retained graph, including different task
outcomes. An occurrence of an already named allocation reuses it, and
distinct named allocations stay distinct. Compare scalars by SameValue
and strings by code units. The binary observation uses the LLP 0097 window
interface and fixed endianness, not transport-dependent storage placement.
It does not compare arbitrary reads on .buffer, byteOffset or unused
storage. Q52 is not a general waiver of those observations.

### B2: Every covered execution implements that observation

Prose-only. Fix an admitted author and configuration, then take any legal
successful completing producer execution and its generated word. The
following proof uses the occurrence mapping for this execution, not
the word, address table or visit order from another execution.

1. **Authored roles to emitted roles.** By LLP 0107's walk invariant, a
   first container materialization owns its fields or indices. Later
   visits refer to it, even if competing fulfillments move the first
   address to another task. A native Promise reserves one strong task,
   not one per occurrence, and that task emits its own model even if its
   result is a reference. Walking the finite reachable closure cannot hide
   a handle behind deduplication because the first materialization visits
   all its slots. Count root and Promise models, native definitions and
   text definitions, not one model per assembled value. The scalar root
   and Promise paths, including binary and outlined text results, emit a
   model (LLPs 0099, 0106 and 0107), not a stream item. The named profile
   excludes ancillary emitters, rather than erasing unknown occurrences.
   Normal drain delivers the queued output to the sink under its service
   premise.
2. **Emitted roles to complete occurrences.** Use the already derived
   LLP 0107 authored resource certificate, including its per-definition
   lengths and later main input for every empty definition. This
   discharges LLP 0100 framing for *each* generated word independently.
   For any complete in-order partition with stable input, the parser
   retains the header fold and payload prefix, and dispatches each declared
   window or newline model once. At an empty comma cut it dispatches on
   later nonempty input without consuming that input's first byte. Neither
   normalization at that offset nor EOF is an actual dispatch. A larger
   slice may supply multiple occurrences, an empty callback supplies none,
   and no partition changes the occurrence roles or wire order.
3. **Occurrences to installed or retained inputs.** LLP 0107 queues the
   fresh definition before the first referencing model, with no earlier
   reader of its ID. Thus a complete native definition installs before
   use, even under immediate demand. This is not a wake-up theorem for
   native-definition listeners. A strong lookup targets a model chunk,
   gives a handle without waiting for its value, and cannot create that
   native-definition debt. Completed models resolve the correct pending
   slots or remain retained as initialization recipes.
4. **Inputs to writes and publication.** A foreign by-value path names an
   earlier materialization in regular queue order, not necessarily a
   smaller ID. Induction in that order gives an initialized value or a
   retained recipe that initializes with all its foreign inputs ready.
   In-row patches under LLP 0107 read earlier inline shells or installed
   binary slots along paths not themselves patched. They write only
   their own destinations and discharge exactly their own handler debt.
   They can store an identity without reading the unfinished fields of
   the referent. The last patch, not a partial-shell read by an external
   observer, allows publication. These concrete branches justify a finite
   expansion into allocation, fixed slot writes and a result commit.
   This is not an acyclic-rank proof through general live cyclic chunks.
5. **Publication to retained demand.** Apply the ordinary retention and
   grant boundary in LLP 0108 and the coverage ledger. A demand before
   receipt waits on the result model, during initialization cannot obtain
   a partial value, and after retained receipt can initialize or reuse the
   same answer. After full delivery normal EOF cannot turn one of these
   recipes into a missing slot or supply a missing prerequisite. Early,
   interleaved and post-EOF demands for the root and nested handles
   observe the same answers once served. Fair service is not derived
   from retention. With settlement, functioning sink and delivery,
   successful allocation/initialization, and service of demanded work,
   the remaining finite required receipts, synchronous initialization
   expansions and grants drain. No guarantee is made under starvation,
   resource exhaustion, cancellation or interrupted delivery.

Name the abstract allocations and destinations from the author before
scheduling, as in LLP 0107. Each step above either stutters or supplies
the immutable input, allocation or uniquely owned write for those
destinations. Logical bindings store allocated identities, not mutable
copies of their contents. The rank recursion of LLP 0100 therefore gives
the same value at each commit. In LLP 0105 terms, eligible abstract writes
have disjoint owners and immutable prerequisites. No square swaps concrete
callbacks or permutes bytes. After the designated closure drains, both
preservation and reflection of aliases follow from one allocation per
authored identity and no merges between different identities. This
argument works for two different legal generated words as well as two
partitions of the same word.

### B3: Identify the normal form with the author separately

Prose-only. This is stronger than two runs agreeing on some output.
At each scalar slot the inline inverse in LLP 0099 preserves JSON
scalars, the special number and undefined markers, exact BigInt and
escaped short string code units. For long text the LLP 0106 outline
supplies the authored scalar string via the UTF-8 inverse in LLP 0100.
At each native leaf LLP 0097 supplies the original kind and exact window
and uses the allocation at the installed definition. At each container
the fixed walk and revival preserve the labeled ordered fields or indices,
except that plain-record revival deletes own undefined fields (R-087).
An undefined array index remains present and an undefined result still
fulfills its own slot. Induct over the fixed authored graph and the
recipient slot recipe, using the preassigned identity for a repeated
node. This gives the authored content, presence, owners, fulfillment
values and admitted alias relation, not just agreement between decodes.

For this round trip apply Q52/R-082 to the view-to-backing-buffer edge
only. Keep explicit buffer nodes and explicit aliases to a view, even
when two views have equal windows. Q53/R-083's ordinary-record identity
qualification is not needed for this addressable fragment. It neither
admits nonaddressable first visits into this proof nor weakens decoded
pair comparison. Under Q54 use R-087 only for own enumerable string-keyed
undefined fields of plain records. Error as data is absent here, so
R-084's production redaction, R-085's development stack filtering and
R-086's development empty-message diagnostic are not used. None of
these round-trip projections can erase a difference between two
completed decodes. No new loss or equivalence exception is inferred.

### B4: Pass only the certified observations to the renderer

Prose-only. Given the completed relation above, the independently
certified LLP 0111 renderer has equal selected quiescent host trees
under Q61 with the same component definitions, fixed initial state,
props, context, environment and external read results. Each declared
read must factor through that relation, including identity tests and
field presence, and subsequent operations must be congruent. Ordered
structural evaluation must be finite and total and the actual quiescent
commit must implement it with sufficient demand and render service.
Do not read back discarded backing placement or auxiliary diagnostics
through this implication. The structural certificate is sufficient,
not proved necessary or implied by every history-free renderer. R-088
is the existing application and boundary, not a broader renderer proof.
No claim is made about intermediate trees or delivery histories.

## Boundary contract

The concrete profile, authored admission, field-range test and stable
storage conditions are those of LLPs 0097, 0100 and 0107. In particular
production alone is insufficient. Profiling and ledgers are disabled,
and there is no debug destination, tee, temporary reference configuration
or external render-context work. This requires successful ordinary
output and native allocation in the fixed environment, complete FIFO
delivery and serviced demand. A framing certificate is not a bound on
engine resources or a proof that every legal execution completes.

The same decoder argument applies outside that configuration **if**
every generated word independently satisfies framing and its ordinary
roles, first materialization, installation, revival and retention are
preserved. [LLP 0113](0113-flight-ordinary-development.explainer.md)
derives that correspondence for a fixed main-only development profile
with profiling, ledgers and client console replay off.
[LLP 0114](0114-flight-ordinary-profiling.explainer.md) adds scalar task
timing under a fixed host cut for Node async-sequence forwarding.
LLP 0109 remains conditional outside configurations with an independent diagnostic
certificate. No release parity follows. Nor does matching the overlap
of two locally proved producer shapes establish their mixed composition.

## Sources

[LLP 0107](0107-flight-ordinary-certificate.explainer.md) supplies the
authored roles and source-level publication correspondence.
[LLP 0100](0100-flight-row-completion.explainer.md) supplies fixed-word
framing and the rank lemma. [LLP 0105](0105-schedule-reduction.explainer.md)
supplies the schedule reduction. The local native and scalar inverses,
ordinary demand rules and existing evidence are indexed in the
[coverage ledger](../docs/support/flight-wire-coverage-matrix.md).
[LLP 0109](0109-flight-development-resources.explainer.md) and
[LLP 0111](0111-flight-quiescent-render.explainer.md) state the independent
environmental and renderer premises.

## Invariants

No new TLA property. This composes the paired leaves' existing
framing, writer, identity, retention and render rules. Their bounded
checks do not execute the concrete correspondence.

## Model

No new model. The shared abstract instance is the authored destination
graph of LLP 0107, with the completed observation and inverse specified
above.

## Rulings

Q62 remains unrelaxed. There is no qualified pass, round-wide cutoff or
new ruling. Q63 is next. Proof priorities and possible observation
decisions are tracked in the coverage ledger.

## Verification and completion

Use isolated files from the committed snapshot for LLP references,
pairing and the existing abstract ordinary resource check. No runtime
or wire probes are required. Prior production resource SHA256SUMS
digest `47dad144e3ba60c9a21ab0723bce312482859c348ac4fe4e6094a483b53c23ba`.
Prior renderer SHA256SUMS digest
`bc43466c93ea9448a2f96e9a006e4c017c130ba53fe257cfecda052df066e137`.
