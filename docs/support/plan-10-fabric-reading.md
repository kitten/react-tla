# Plan 10 Fabric reading and checklist

Read the React Native pin in `react-native.sha` before introducing any
Plan 10 model. The workspace began at landed Plan 9 commit
`bbb73a6b8ff2d2c86ab8cf27999e932ffc270e38`. Both remote refs matched and the
worktree was clean. See the [source index](react-native-source-index.md)
for the exact source locations.

- [x] Read the React Native commit, native mount, imperative and event seams.
- [x] Pair the Fabric persistence model and LLP, and check the React host seam.
- [x] Compose the React Native revision and mount environment.
- [x] Model and trace imperative ownership.
- [x] Model and trace priority selection and Fabric event dispatch.
- [x] Record checked scopes in R-111–R-114.
- [ ] Resolve findings in exact-commit reviews.

Follow the suggested bottom-up order. The persistence seam is completeRoot:
React supplies a whole child set. The native side may retry a competing shadow
commit and coalesce offers before pulling a transaction. The pulled diff base
can advance before the corresponding host application. Keep those three
observations distinct in the environment contract, with ordered application
of transactions as its host assumption.

For a retained family, setNativeProps patches the native holder. React clone
processing updates existing holder keys present in the React patch before
merging the holder over the raw React props. Omitted React keys leave the
entries intact. Explicit null updates an owned key to null. The merge
skips keys missing from the holder. Preparing a React clone can mutate
the holder even if the candidate is never committed.
Use separate holder, candidate and committed observations.

Native category mapping has legacy and fixed policies. The event queue hands
the mapped priority to the binding during JS dispatch. The React host config
reads it when there is no explicit update-priority override. Trace this seam
separately from transitions and render-phase updates, which have other lane
selection branches. A native target or payload may disappear before delivery.

LLP 0100 is already assigned to Flight at the landed baseline. Allocate the
Fabric LLPs starting at 0301, after the last assigned identifier, without
renumbering any earlier entry.

## Run the pinned replay

Build React at `react.sha` using the existing React build setup and run
`sh scripts/build-fabric.sh`. In a disposable React Native checkout
under the temporary directory, use the pin in `react-native.sha`, install
the upstream source dependencies, and build Fantom's OSS tester with
`corepack yarn workspace @react-native/fantom build`. Use an available
Android SDK CMake version if the default SDK installation is read-only.
The local run used CMake 3.22.1 and the Hermes runtime built from the
sources selected by the native pin. Bootstrapping the upstream checkout
required resolving its placeholder Hermes compiler version to
`260318099.0.9`. The replay uses a JavaScript bundle and does not run the
Hermes bytecode compiler.

Run `pnpm exec node scripts/run-fabric-fantom.mjs <rn-source> .react/source`.
The runner selects React from its pin for the temporary bundle, probes
the Fabric publication and ordinary update request seams, and uses
Metro's direct build so the disposable checkout needs no live watcher
notification. It restores the checkout files when it exits. It replays
the observed mounted child sets, imperative prop observations and
event update lanes and coalesced deliveries with Everystate, with a negative control for each
trace. Fantom runs both event policies with development and production
JavaScript over the same native tester. The traces are generated per run.

The finite scopes, counts, runtime observations and open extensions are
recorded in [R-111–R-114](rulings.md#r-111).
