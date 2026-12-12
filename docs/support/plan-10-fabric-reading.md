# Plan 10 Fabric reading and checklist

Read the React Native pin in `react-native.sha` before introducing any
Plan 10 model. The workspace began at landed Plan 9 commit
`bbb73a6b8ff2d2c86ab8cf27999e932ffc270e38`. Both remote refs matched and the
worktree was clean. See the [source index](react-native-source-index.md)
for the exact source locations.

- [x] Read the React Native commit, native mount, imperative and event seams.
- [ ] Pair the Fabric persistence model and LLP, and check the React host seam.
- [ ] Compose the React Native revision and mount environment.
- [ ] Model and trace imperative ownership.
- [ ] Model and trace priority selection and Fabric event dispatch.
- [ ] Record checked scopes and resolve findings in exact-commit reviews.

Follow the suggested bottom-up order. The persistence seam is completeRoot:
React supplies a whole child set. The native side may retry a competing shadow
commit and coalesce offers before pulling a transaction. The pulled diff base
can advance before the corresponding host application. Keep those three
observations distinct in the environment contract, with ordered application
of transactions as its host assumption.

For a retained family, setNativeProps patches the native holder. React clone
processing updates existing holder keys for non-null React values before
merging the holder over the raw React props. An omitted React key or a null
patch to an owned key does not necessarily release the holder. Preparing a
React clone can mutate the holder even if the candidate is never committed.
Use separate holder, candidate and committed observations.

Native category mapping has legacy and fixed policies. The event queue hands
the mapped priority to the binding during JS dispatch. The React host config
reads it when there is no explicit update-priority override. Trace this seam
separately from transitions and render-phase updates, which have other lane
selection branches. A native target or payload may disappear before delivery.

LLP 0100 is already assigned to Flight at the landed baseline. Allocate the
Fabric LLPs starting at 0301, after the last assigned identifier, without
renumbering any earlier entry.
