# react-tla

Explore React behaviour through TLA+ models and numbered explainers (LLPs).
For a library example, follow [two subscribers to a settings store](llp/0329-library-selector-store.explainer.md)
from a published selection to the check that catches a stale read.
The [LLP index](docs/llp-index.md) also covers the reconciler, renderers and Flight.

## Pin the proofs

Record the full react-tla commit in your project alongside the proof keys
you use. The [React pin](react.sha) in that revision identifies the React
source under test. These two revisions can change independently.

From a local react-tla clone containing the chosen commit, extract a clean
workspace without switching branches. This example uses a verified revision.
Replace it with another full commit ID to try an upgrade in a fresh directory.

```sh
revision=6d3f0a45ec023bf34469bbaf25b5e31fbc18d7c5
proofs=$(mktemp -d)
git archive --format=tar --prefix=react-tla/ --output="$proofs/source.tar" "$revision"
tar -xf "$proofs/source.tar" -C "$proofs"
cd "$proofs/react-tla"
```

Run the remaining commands from the extracted root or a clean checkout
of that revision. Use Node 22 or newer and the pnpm version in
[package.json](package.json) with the default isolated linker.

```sh
pnpm install --frozen-lockfile
pnpm check --help
pnpm flight --list
```

With the packages already cached for this workspace, you can install
offline with `pnpm install --frozen-lockfile --offline`.

## Find a proof

After install, `pnpm check explain` takes one exact, case-sensitive key.
It reads local records without building React or running checks.

```sh
pnpm check explain '0329#b1'
pnpm check explain 'SelectorStore#FreshSelection'
pnpm check explain 'tree/l5/library-contracts/SelectorStore.tla#FreshSelection'
pnpm check explain pin-refresh
```

The first three lookups reach the same [behaviour](llp/0329-library-selector-store.explainer.md#b1-each-published-selection-comes-from-the-store-read)
by LLP anchor, module and property, or repository-relative TLA path and
property. Paths can include aliases. The fourth uses a Flight case ID.
Flight results locate recipe mentions, including historical scripts,
without inferring a property binding from a case name.

### Run the selector check without building React

Choose the [alternate profile](tree/l5/library-contracts/SelectorStore.alt.cfg)
from the lookup. Its [recorded run](llp/0329-library-selector-store.explainer.md#verification-and-completion)
covers 24 distinct states with up to three write or publication steps.

```sh
pnpm check --only l5/library-contracts/SelectorStore.alt.cfg
```

Look for both lines, in either order.

```text
PASS SelectorStore.alt
PASS selector read may return a cached unequal value caught by FreshSelection (SelectorStore.alt)
```

The second line above confirms that the check caught the planted fault.
The final `PARTIAL CHECK` lists the work left out by the selector.
Before applying the result to your own store, read the
[boundary contract](llp/0329-library-selector-store.explainer.md#boundary-contract).
For a different library pattern, see [routing through a Suspense cache](llp/0330-library-cache-router.explainer.md).

To try your own model, [check a caller outside the workspace](llp/0329-library-selector-store.explainer.md#check-a-caller-outside-the-workspace).
Run the block in that section from the installed root. The example pin
above supplies all four contract modules but predates the walkthrough,
so keep the linked instructions open.

To [reuse a model with your own bounds or extract a schedule fixture](llp/0002-using-llp-in-react-tla.guide.md#reuse-pinned-inputs),
pin the revision containing that guide. The older example pin above
predates support for collecting the resolved module files.

To run the checker inside another project, [install a local archive](llp/0002-using-llp-in-react-tla.guide.md#use-the-checker-from-a-local-archive)
from a revision containing those instructions. The example pin above
still needs the source workspace for its checker dependencies.
Before using the installed copy, [verify its files and imports](llp/0002-using-llp-in-react-tla.guide.md#verify-the-installed-archive).
Use the extracted source for workspace commands and models that need
relative TLA links. The local dependency can omit those links.
Then [isolate a fault in your own caller](llp/0002-using-llp-in-react-tla.guide.md#isolate-a-callers-mutant)
and check that the other properties still hold.
[Check a bounded rewrite](llp/0002-using-llp-in-react-tla.guide.md#check-a-bounded-rewrite)
to see whether a one-bit cache preserves a listener's observable choices
in both directions. Test the result and eventual completion separately.

### Replay against React

[Follow an adapter session](llp/0002-using-llp-in-react-tla.guide.md#follow-an-adapter-session)
to inspect an empty root on the release build and see how the kit pairs
step replies with separately captured observations.
[Try a local adapter](llp/0002-using-llp-in-react-tla.guide.md#try-a-local-adapter)
to run the same checks from a separate process and compare requested
checks with declared and observed coverage.
[Recheck library observations offline](llp/0002-using-llp-in-react-tla.guide.md#recheck-library-observations-offline)
to grade saved selector and router runs without restarting React. The
example checks a legal prefix and the complete workload separately.

The [pinned build](llp/0001-project-setup.guide.md#build-react) needs Git,
Corepack and Java. It fetches React if the commit is missing.
Run `pnpm build react` before
`pnpm check libraries` to include the library replays against stamped
React artifacts. See the [verification sequence](llp/0001-project-setup.guide.md#verify)
for `pnpm test` and the full strict gate, `pnpm check gate`.

Use that prepared checkout even for a full `pnpm check conformance --source release`
run. The [noop host](llp/0071-noop-host.explainer.md#verification-and-completion)
uses the private renderer from the pinned React checkout and its parser
dependencies. Strict generated queue comparisons also run the pinned build.
The release adapter examples above can run from the installed source archive.

A successful gate can include allowed `FAIL` rows. Inspect `checks` in
the JSON output and [follow the evidence](docs/llp-index.md#proof-evidence)
to the cited ruling or decision.
[Grade saved conformance reports](llp/0002-using-llp-in-react-tla.guide.md#grade-saved-conformance-reports)
against the checks you requested and the project's cited allowances.
[Compare two queue adapters](llp/0002-using-llp-in-react-tla.guide.md#compare-two-queue-adapters)
on the same release workloads. Keep both grades and replay the first
difference with the recorded inputs.

Use a Git checkout for `pnpm check conformance --per-change` and for
historical replays. The extracted files have no Git history. Use the
checkout, React pin and command recorded in the owning LLP for each run.

## Contribute locally

Start with [one claim and its negative control](llp/0001-project-setup.guide.md#check-a-local-change).
The setup guide also covers [verification costs](llp/0001-project-setup.guide.md#plan-a-serial-run),
[disagreement records and local drafts](llp/0001-project-setup.guide.md#follow-a-disagreement)
and [source attribution](llp/0001-project-setup.guide.md#trace-the-material).
