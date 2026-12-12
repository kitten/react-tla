# Plan 10a DOM event checklist

- [x] Read and index the pinned event sources.
- [x] Pair root and direct listener installation with checks.
- [x] Pair delegated dispatch and plugin extraction with checks.
- [x] Pair event objects, propagation, portals and root routing with checks.
- [x] Pair update priority and flushing with the lanes boundary.
- [x] Pair blocked dispatch and replay with the hydration boundary.
- [x] Run pinned dev and prod traces, release traces and model mutants.
- [ ] Review the exact head, run the strict gate and land atomically.

Use the bottom-up order above. Separate the native listener, the logical
dispatch path, and update admission. DOM installs capture and bubble
wrappers on physical containers and plugin extraction may emulate phases.
Fabric's queue and priority-scope contracts are useful patterns. DOM
uses separate native delivery opportunities and can route through a portal
or re-enter an outer root from a host ancestor. A native stop can prevent
another wrapper from running while the current synthetic listener queue
continues. A synthetic stop also affects the current synthetic queue.

Separate ordinary discrete admission from controlled-input batch exit.
The root scheduler flushes eligible sync work at its checkpoint.
Controlled-state restoration can request a sync flush at batch exit.
Treat hydration as an admission seam before plugin dispatch. An event's
update priority does not by itself determine whether it is replayable.

See the [pinned source index](dom-event-source-index.md).
