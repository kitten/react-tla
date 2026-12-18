---- MODULE MemoContract ----
\* @ref LLP 0317#b4
\* One retained memo component with the default comparison. Values of
\* enumerable own props are Object.is tokens, including function identities.
CanBailOut(previous, incoming, oldRef, nextRef, hasWork) ==
  /\ ~hasWork /\ oldRef = nextRef
  /\ IF DOMAIN previous = DOMAIN incoming
     THEN \A key \in DOMAIN previous : previous[key] = incoming[key]
     ELSE FALSE

Props(previous, incoming, oldRef, nextRef, hasWork, rendered, observed) ==
  /\ ~rendered => CanBailOut(previous, incoming, oldRef, nextRef, hasWork)
  /\ observed = (IF rendered THEN incoming ELSE previous)
====
