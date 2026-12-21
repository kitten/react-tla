---- MODULE StoreBoundaryEnvironment ----
EXTENDS Naturals, Sequences
\* @ref LLP 0446#b2
\* These instances only call observation predicates. No explorer is run.
S == INSTANCE SuspenseContract WITH Identities <- {}, observation <- 0
B == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 1, Values <- {}, observation <- 0
X == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- 0
M == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- 0
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
        MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- 0

\* One retained boundary below one handling ancestor. The error report
\* is observed separately from the host view.
Settled(status, expected, view, payload, caught) ==
  /\ S!Outcome(status, expected, view, payload)
  /\ IF status = "rejected"
     THEN B!Allows(B!Event("fault", <<<<"handles">>,
                     IF view = "error" THEN <<<<"fallback", 1>>>> ELSE <<<<"empty", 0>>>>,
                     IF caught THEN <<"caught", 1>> ELSE <<"uncaught", 0>>>>))
     ELSE ~caught

\* One draining transition after the initial reveal. Pending preview
\* has its own schedule (TransitionSchedule). Never infer readiness from
\* the truthiness of a value, or read error text as fulfilled content.
Publication(status, expected, view, payload, caught, pending, current, snapshot, text, project(_)) ==
  /\ status \in {"fulfilled", "rejected"}
  /\ Settled(status, expected, view, payload, caught)
  /\ T!Pending({}, {}, IF pending THEN {1} ELSE {})
  /\ IF view = "content" THEN
        /\ X!Reads(current, snapshot)
        /\ X!Projected(snapshot, text, project)
        /\ text = payload
     ELSE TRUE

\* A write after cleanup changes the store token. Refresh at setup
\* must request an update and that update publishes the new token.
Replay(mount, update, current, requested, text, project(_)) ==
  /\ M!Allows(mount) /\ M!Allows(update)
  /\ mount.replayWindow = M!Window("store", "seen", current)
  /\ update.dev = mount.dev /\ update.strict = mount.strict
  /\ M!Follows(mount, update)
  \* Encode equality as two comparable strings beside the "throws" sentinel.
  /\ X!Request("old", IF current = mount.value THEN "old" ELSE "new", requested) /\ requested
  /\ X!Reads(current, update.value)
  /\ X!Projected(update.value, text, project)
====
