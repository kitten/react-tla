# A nested binary path retained across Promise results

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, matrix row 52, pinned webpack Node main production

## Intent and status

Extend the positive owner evidence of LLP 0242 and LLP 0274 to one
cross-recipe read of an ordinary nested record field. LLP 0247 supplies
the concrete precedent for alias-first demand through a retained model
owner, including a writer that has received no public result demand.

## Behaviour

### B1: Register the model path and publish the fresh definition first

Prose-only. Author the root `{ first, later }` with two distinct pending
native Promises in that field order. After the root batch reaches the
sink, resolve the first with `{ nest: { bytes } }`. After its whole
batch reaches the sink, resolve the second with `{ alias: bytes }`.
Both fields hold the same Uint8Array, a two-byte window at offset 1 in a
four-byte backing. The window bytes are LF and comma. The ownership
and publication sequence is:

| Wire ID | Owner | Observed publication order |
| --- | --- | --- |
| 0 | Root model | `0:{"first":"$@1","later":"$@2"}` with LF |
| 3 | Native definition | `3:o2,` followed by raw LF and comma |
| 1 | First Promise result | `1:{"nest":{"bytes":"$3"}}` with LF |
| 2 | Later Promise result | `2:{"alias":"$1:nest:bytes"}` with LF |

The first retry registers its result root at `$1`, the nested record
at `$1:nest` and the window at `$1:nest:bytes`. The latter two retain
owner ID 1. Native dispatch allocates definition 3 and queues the
payload before the first result recipe can refer to it. The later
retry registers its own result root at `$2` and uses the existing
window entry rather than allocating another definition. A read-only
probe observes these producer registrations and definition allocation.
The stock producer provides the 93-byte word in the table.

### B2: Keep binary installation and model-owner readiness separate

Prose-only. Eager root initialization can allocate pending client
handles 1 and 2. The binary definition installs at the final payload
byte into ID 3, which has no prior entry. A listener on handle 1 stays
pending across that install and receives the nested record at the
first recipe's newline. A listener on handle 2 receives its alias
record at the later recipe's newline.

When the later recipe is initialized before public demand for the
first result, the path reference looks up model owner 1 in
`resolved_model` status and initializes it. Its direct reference
to ID 3 finds a fulfilled native value. If the first record has
already initialized, the path read sees owner 1 fulfilled. In either
case the path walks the model's own `nest` and `bytes` fields and
returns the installed object. With all demand deferred until after
normal EOF, both Promise recipes are still available and the later
result can initialize the first through the same path. Public demand
for the first result then returns the same Uint8Array instance.

### B3: Check the public word, grants and concrete lookup roles

Prose-only. Capture through the stock `renderToPipeableStream` and
replay only that captured word through stock `createFromNodeStream`.
Check the callback counts at each cut, own field order, distinct
Promise handles, native prototype, visible bytes and alias identity.
The instrumented pass uses the same public entry points with
read-only probes in the manifest-matched bundle code. Require matching
producer bytes, the same public grants, the exact sequence of
registration and relevant lookup events, and a previously absent
definition entry at installation.

<a id="b4"></a>
### B4: Repeat the retained-path comparison at the refreshed pin

Prose-only. Run `pnpm flight binary-current` in production. The current runner
checks the source HEAD and build stamps and shares the B3 word,
replay and probe assertions with the historical runner. At
bd1b10d8245d the 93-byte word passed 285 stock deliveries and three
instrumented schedules. The historical runner still checks the
original manifest and digests before those assertions. This repeat
provides no new role or general cutoff.

## Boundary contract

The single writer schedule gates each release on the preceding complete
batch. The replay partitions that one word with joined receipt, every
single cut, bytewise receipt, and cuts at the root newline, binary
comma, binary payload end and first recipe newline. It tests eager
demand for both handles, alias-first demand, and entirely post-EOF
demand. The instrumented replay uses the four named cuts for each
demand schedule. The client response's wire ID map distinguishes
pending Promise handles from the fresh definition ID.

## Sources

- LLP 0242 B1 and LLP 0274 B1–B2 establish fresh positive binary
  allocation, payload-end installation and model-owner separation.
- LLP 0247 B4 and its concrete alias-first replays establish
  initialization of earlier registered owners without public demand
  for their results.
- `Source packages/react-server/src/ReactFlightServer.js:3505@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5039@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  cover task roots, retained references, parent-path registration and
  native definition allocation.
- `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2705@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  cover lookup, model completion, retained path reads and binary receipt.

## Invariants

The definition ID is absent before installation and fulfilled on its
first lookup. Owner 1's result and the alias record share one revived
native allocation. The replay asserts these on the concrete runs.

## Model

This is concrete correspondence evidence. LLP 0274 supplies the
checked separation of pending owners and installed definition roles.
LLP 0247 supplies the checked readiness and alias-first graph order.
Those configurations retain their authored families.

## Rulings

Proposed finite [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) credit for this nested record path and the tested
successful Promise schedule. The row-wide residual still requires
matching every enabled pre-install name or reservation to its writer
and client owner. Other cross-recipe and nested carriers, constructor
inputs and dependent readers, other Promise/task retry schedules, and
lazy, weak/status and ancillary lookup routes remain open. Any actual
pending lookup of a fresh definition ID requires its own discharge.
Row 52 and Q62 remain open.

## Verification and completion

The [runner](../scripts/flight/blobs/binary-retained-path.mjs) checks
the lockfile, the [existing artifact manifest](../conformance/flight/flight-date-roundtrip/pin.json),
the two build stamps and the pinned source checkout. The manifest
requires React `f732f2ad70f3`. Reproduce the recorded replay from the
repository archive before the pin refresh (`d5a96215^`) with a
lock- and manifest-matching build. From the archived repository root,
run its original launcher:

```sh
NODE_ENV=production pnpm exec node --conditions=react-server \
  scripts/check-flight-binary-retained-path.mjs "$lock_matched_artifact_checkout"
```

The current `binary-retained-path` launcher stops before capture when
the repository pin and manifest disagree. Run the static checks from
the current checkout with `pnpm check llp-refs` and `pnpm check pairing`.

Node v24.22.3 on Darwin arm64 matched the 93-byte word and completed
285 stock replays and three instrumented replays.
The existing LLP 0274 safety configuration exhausted 10,519 distinct
states on Everystate 0.4.7. The LLP 0247 configuration exhausted
78,768 distinct states and its six abstract faults still triggered
their designated checks. The existing LLP 0247 public runner also
matched its 18 words and completed 54 replays. LLP reference and
pairing checks passed.
