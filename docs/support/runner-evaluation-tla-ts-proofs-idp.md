# Live derivation of the RootAccount ID-domain premise

This records historical prover evidence. Its theorem statements and
commands do not supply current Plan 9 coverage under Q69.

Follow-up to [tla-ts 0.0.20 proof evaluation](runner-evaluation-tla-ts-proofs.md),
"Follow-up: root accounting over a live H run". Base `52a40d0`. That
record says that `RASpec` holds under `[]IDP`, and that `IDP` was
supported only by scratch TLC checks. This follow-up derives all three
conjuncts of `RootAccount!IDP` from the live H run. It closes no coverage
unit and changes no decided question.

## Result

The modules are in
[runner-evaluation-tla-ts-proofs](runner-evaluation-tla-ts-proofs/). They
extend the live `FlightScalarRunWake` (with its closure in
`tree/l4/flight-wire`) and do not change it, `RootAccount` or
`RootAccountLink`.

- `HSpec`: under `CP`, `Spec => []HI` (IdpClient).
- `HIdp`: `HI => IdpStart /\ IdpRef /\ IdpCase` (IdpClient). These are the
  three conjuncts of `IDP`, stated over the live variables.
- `IdpIsIDP` and `IDPSpec`: the conjunction is `RootAccount!IDP` through
  `INSTANCE RootAccount`, and under `CP`, `Spec => []RootAccount!IDP`
  (IdpLink).
- `IdpIsRA` and `RASpecCP`: the conjunction implies `IDP`, and under `CP`,
  `Spec => []RA` (IdpRootAccount). The module extends IdpClient and
  RootAccount, so `RASpec` and `IdpSpec` are joined in one context with no
  instanced temporal theorem.

`CP` is `NF \in Nat \ {0} /\ Cardinality(Pool) <= 3 /\ IsFiniteSet(Pool)`.
The first two conjuncts are the live `ASSUME` of `FlightScalarRunWake`.
That `ASSUME` has no name, and a probe shows that the prover cannot cite
it. `IsFiniteSet(Pool)` is an added premise: `Cardinality` bounds only a
finite set. The `pool-not-finite` control shows that the proof uses it.
The result holds for every `NF` and every such `Pool`. It does not use
`Fair`, and it uses no state-space reduction, so `IDP` does not depend on
the LLP 0173 B11 reduction to `NF = 4`.

## The invariant HI

- Producer (`HP`): the symbol counter `nci` is one more than the number of
  written symbols, plus one between `L5370` and `L5373`. The written
  symbols are registry symbols of `Pool`, so there are at most three, and
  every allocated ID is in `1 .. 3`. Each written ID, each returned token,
  each token of `rtoks`, each queued import row and each token of each
  queued root row is a symbol ID. The root task ID `rid` stays 0, and the
  root row has a token for each of the `NF` keys.
- Transport (`HT`): each queued import or regular row has one wire entry
  with that tag, or is the row that the client is starting. Each `iq` row
  has a symbol ID. Each `rq` row is a root row whose tokens are symbol
  references.
- Client (`HC`): an import row has a symbol ID. A regular row or a read
  has the root ID. Only the root chunk is parsed, its row is a sequence of
  symbol references, and `pi` is a position of it at `P2672` to `P2357`.
  `P2672` leaves the chunk of the reference not `"none"`. No symbol chunk
  is `"blocked"`, and `crow[Root]` is a row of symbol references.

`IdpStart` follows from the client clause, `IdpRef` from the parse
clauses, and `IdpCase` from those and the status clauses.

## Check

```sh
TLA_TS_CLI=<tla-ts 0.0.20>/dist/cli.js \
  node docs/support/runner-evaluation-tla-ts-proofs/check-idp.mjs --jobs 4
```

Without `TLA_TS_CLI`, the script resolves `tla-ts` from the repository and
requires version 0.0.20. It stages the live modules, RootAccount and the
five proof modules in a scratch directory, and also proves RootAccount. A module passes when tlapm
exits 0 and the proved count equals the summary count with no missing or
omitted proof. Each command has a 300 s kill limit on its own process
group. IdpLink runs with `node --stack-size=30000`; at the default stack it
stops with `RangeError: Maximum call stack size exceeded`.

| Module | Obligations | Time |
| --- | --- | --- |
| IdpProvenance | 275 | 12.6 s |
| IdpProducer | 465 | 22.2 s |
| IdpClient | 594 | 24.1 s |
| IdpLink | 10 | 5.6 s |
| IdpRootAccount | 13 | 2.4 s |
| RootAccount | 985 | 111.8 s |

The proof is in three modules so that they run in parallel. As one module
it took 52–63 s fresh: the per-obligation work is mostly serial (CPU about
140 %). No proof step uses `PICK`.

## Controls

Each control makes one edit in the stage and must make the named theorem
fail (exit 3). All 15 pass. Times are with four jobs.

| Control | Edit | Fails | Time |
| --- | --- | --- | --- |
| `init-nci-zero` | RunWake `Init` counter from 0 | `HInit` | 19 s |
| `ids-zero-to-two` | DecodeCompose `Ids == 0 .. 2` | `SymHEnum` | 17 s |
| `pool-not-finite` | `CP` without `IsFiniteSet(Pool)` | `SymsBound` | 19 s |
| `l5373-no-record` | `L5373` does not write the symbol | `SymSteps` | 27 s |
| `l5370-no-advance` | `L5370` does not advance `nci` | `SymSteps` | 26 s |
| `flushimp-reg-tag` | `FlushImp` writes tag `"reg"` | `FlushImpShape` | 58 s |
| `beginrow-swapped-queue` | `BeginRow` reads the other queue | `BeginRowStep` | 32 s |
| `beginread-symbol-id` | `BeginRead` reads ID 1 | `BeginReadStep` | 29 s |
| `d1028-parse-symbol` | `D1028` parses chunk 2 | `D1028Step` | 29 s |
| `p2672-no-create` | `P2672` leaves `"none"` | `P2672Step` | 28 s |
| `case-without-pending` | `IdpCase` without `"pending"` | `HIdp` | 29 s |
| `rootaccount-idp-narrowed` | RootAccount `IDP` without `"pending"` | `IdpIsIDP` | 27 s |
| `join-idp-narrowed` | RootAccount `IDP` without `"pending"` | `IdpIsRA` | 13 s |
| `join-without-cp` | `RASpecCP` assumes `TRUE` for `CP` | `RASpecCP` | 3 s |
| `join-without-raspec` | `RASpecCP` cites `PTL` for `RASpec` | `RASpecCP` | 3 s |

`l5370-no-advance` only shows that the proof depends on that text: with
it, every symbol gets ID 1, which is still a symbol ID. The other live
edits remove a step of the provenance: a symbol that is written again
gets a new ID, an import row goes to the regular queue, a row or a read
takes the wrong ID, a symbol chunk is parsed, or `P2695` can read a
`"none"` chunk. No model check of the edited specifications was run, so
these controls do not show that `IDP` fails in a reachable state. The
`case-without-pending` and `rootaccount-idp-narrowed` show that the claim
is not vacuous and that IdpLink reads the RootAccount text. The `join-`
controls show that IdpRootAccount reads the RootAccount `IDP`, and that the
join uses `CP` and `RASpec`.

The whole script took 143.4 s for 21 checks. RootAccount is the longest
check. Before the join, it took 110.8 s for 16 checks.

### Timing obstruction FALSE-UNPACK-ISABELLE

`flushimp-reg-tag` takes 56–58 s, above the target for one case. The edit
leaves one false obligation, the action unpacking. SMT stops at its 5 s
limit, Zenon fails at once, and Isabelle stops at its 30 s limit. The rest
is the obligation generation of IdpProducer (about 20 s). Attempt 1: the
unpacking inside `FlushImpStep`, 62.4 s alone. Attempt 2: the unpacking
as the separate lemma `FlushImpShape`, 56.4 s. The control is kept; a
shorter `--stretch` is not adopted, as in the main record.

## Residual

- RASpec: the original RootAccount count operator `C` collided with
  the caller instance of the same name, and SANY rejected it. The
  operator is now `RootCount`. Through `INSTANCE RootAccount` the prover
  passes `RASpec` to its backends as an opaque name. IdpRootAccount
  avoids that instance and checks `RASpecCP`: under `CP`,
  `Spec => []RA`. With the rename, RootAccount (985 obligations),
  RootAccountLink (46, checked by hand) and IdpRootAccount all load.
  `RASpecCP` keeps the premise `CP`: `Pool` is finite with at most three
  keys, for every `NF`.
- The ID domain is still `0 .. 3` on the live path. `HI` derives that the
  IDs stay in it under `Cardinality(Pool) <= 3`; it does not open it.
- Q60: no state-space reduction is claimed or used. LLP 0173 B11 and the
  B13 counting lemma, K2–K4, B10 key renaming, the witness choice and
  `WakeExact` stay open as recorded.
