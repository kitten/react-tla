---- MODULE TraceLanes ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberLane.js:177, 199, 243, 720, 782.
\* One observed lane sequence must be a behavior of the lane model.
EXTENDS Lanes, LaneObservation
VARIABLE cursor

TraceInit == Init /\ cursor = 0

Claimed(item) ==
  (item.lane = "d1" /\ claimed'.d1 = nextId) \/ (item.lane = "d2" /\ claimed'.d2 = nextId)

Observe(item) ==
  CASE item.op = "request-sync" -> requestSync /\ item.stillPending = pending'
    [] item.op = "request-transition" ->
         requestTransition /\ Claimed(item) /\ item.stillPending = pending'
    [] item.op = "suspend" -> suspend(item.lane) /\ item.stillPending = pending'
    [] item.op = "ping" -> ping(item.lane) /\ item.stillPending = pending'
    [] item.op = "expire" -> expire(item.lane) /\ item.stillPending = pending'
    [] item.op = "blocked" ->
         /\ nextRoot = "none"
         /\ item.stillPending = pending
         /\ UNCHANGED vars
    [] item.op = "choose" ->
         choose(item.extra) /\ root' = item.root /\ item.stillPending = pending'

TraceNext ==
  IF cursor = Goal THEN UNCHANGED <<vars, cursor>>
  ELSE /\ Observe(Steps[cursor + 1])
       /\ cursor' = cursor + 1

\* @ref LLP 0011#b8 @source DERIVED
WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"request-sync", "request-transition", "suspend", "ping",
                        "expire", "blocked", "choose"}
    /\ Steps[i].lane \in {"", "sync", "d1", "d2"}
    /\ Steps[i].root \in {"", "sync", "d1", "d2"}
    /\ Steps[i].stillPending \subseteq {"sync", "d1", "d2"}
    /\ Steps[i].extra \subseteq {"d1", "d2"} \ {Steps[i].root}
    /\ (Steps[i].op # "choose" => Steps[i].extra = {})
    /\ (Steps[i].op = "request-sync" => Steps[i].lane = "")
    \* An empty lane records a request with no newly pending lane. Claimed rejects it.
    /\ (Steps[i].op = "request-transition" => Steps[i].lane \in {"", "d1", "d2"})
    /\ (Steps[i].op \in {"suspend", "ping"} => Steps[i].lane \in {"d1", "d2"})
    /\ (Steps[i].op = "expire" => Steps[i].lane \in {"sync", "d1", "d2"})
    /\ (Steps[i].op = "choose" => Steps[i].root \in {"sync", "d1", "d2"})

\* @ref LLP 0011#b8 @source DERIVED
NeverAccepted == cursor < Goal

====
