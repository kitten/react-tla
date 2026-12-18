---- MODULE MemoContract ----
\* @ref LLP 0317#b4
\* One retained memo component with the default comparison. Values of
\* enumerable own props are Object.is tokens, including function identities.
CanBailOut(previous, incoming, oldRef, nextRef, hasWork) ==
  /\ ~hasWork /\ oldRef = nextRef
  /\ DOMAIN previous = DOMAIN incoming
  /\ \A key \in DOMAIN previous : previous[key] = incoming[key]

Props(previous, incoming, oldRef, nextRef, hasWork, rendered, observed) ==
  /\ ~rendered => CanBailOut(previous, incoming, oldRef, nextRef, hasWork)
  /\ observed = (IF rendered THEN incoming ELSE previous)
====
