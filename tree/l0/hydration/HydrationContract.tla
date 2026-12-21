---- MODULE HydrationContract ----
EXTENDS Naturals, Sequences
CONSTANTS Regions, MaxSteps
VARIABLES view, steps

Initial(regions) ==
  [visible |-> [r \in regions |-> "server"], ready |-> {}, wanted |-> {},
   working |-> "", result |-> "", delivered |-> <<>>,
   published |-> [visible |-> [r \in regions |-> "server"], ready |-> {}]]

Request(op,r) == [op |-> op, region |-> r]

Allows(s,a) ==
  LET r == a.region IN
  /\ r \in DOMAIN s.visible
  /\ CASE a.op = "select" -> r \notin s.ready
       [] a.op = "begin" -> s.working = "" /\ r \notin s.ready
       [] a.op \in {"reuse","replace","pause"} -> s.working = r /\ s.result = ""
       [] a.op = "settle" -> s.working = r /\ s.result # ""
       [] a.op = "deliver" -> r \in s.ready
       [] OTHER -> FALSE

Change(s,a) ==
  LET r == a.region IN
  CASE a.op = "select" -> [s EXCEPT !.wanted = @ \cup {r}]
    [] a.op = "begin" -> [s EXCEPT !.working = r]
    [] a.op = "reuse" -> [s EXCEPT !.result = "server"]
    [] a.op = "replace" -> [s EXCEPT !.result = "client"]
    [] a.op = "pause" -> [s EXCEPT !.working = ""]
    [] a.op = "settle" ->
       LET next == [s.visible EXCEPT ![r] = s.result]
           ready == s.ready \cup {r}
       IN [s EXCEPT !.visible = next, !.published = [visible |-> next, ready |-> ready], !.ready = ready,
                 !.wanted = @ \ {r}, !.working = "", !.result = ""]
    [] a.op = "deliver" -> [s EXCEPT !.delivered = Append(@,r)]

Offer(s,a,t) == Allows(s,a) /\ t = Change(s,a)

Init == view = Initial(Regions) /\ steps = 0
Next ==
  /\ steps < MaxSteps
  /\ \E r \in Regions, op \in {"select","begin","reuse","replace","pause","settle","deliver"} :
       Offer(view,Request(op,r),view')
  /\ steps' = steps + 1
Spec == Init /\ [][Next]_<<view,steps>>

\* Only settling the prepared region can change either public projection.
RegionalPublication ==
  IF view'.ready = view.ready
    THEN /\ view'.visible = view.visible
         /\ (view'.wanted # view.wanted =>
              \E r \in Regions \ view.ready : view' = [view EXCEPT !.wanted = view.wanted \cup {r}])
    ELSE LET r == view.working
         IN /\ r # "" /\ view.result # ""
            /\ view'.ready = view.ready \cup {r}
            /\ view'.wanted = view.wanted \ {r}
            /\ view'.visible = [view.visible EXCEPT ![r] = view.result]
            /\ view'.working = "" /\ view'.result = ""

\* @ref LLP 0076#b3 @invariant INV-ATOMIC
SettledView ==
  /\ view.published = [visible |-> view.visible, ready |-> view.ready]
  /\ ~ENABLED (Next /\ ~RegionalPublication)
  /\ (steps < MaxSteps /\ view.result # "" =>
       ENABLED (Offer(view,Request("settle",view.working),view') /\ Next /\ view.working \in view'.ready))
  /\ (steps < MaxSteps /\ view.working # "" /\ view.result = "" =>
       \A op \in {"reuse","replace"} :
         ENABLED (Offer(view,Request(op,view.working),view') /\ Next
                  /\ view'.working = view.working
                  /\ view'.result = (IF op = "reuse" THEN "server" ELSE "client")))

\* @ref LLP 0076#b4
Interactive ==
  /\ steps \in 0..MaxSteps
  /\ ~ENABLED (Next /\ steps' # steps + 1)
  /\ ~ENABLED (Next /\ view'.delivered # view.delivered
               /\ ~\E r \in view.ready: view' = [view EXCEPT !.delivered = Append(@,r)])
  /\ \A i \in 1..Len(view.delivered) : view.delivered[i] \in view.ready
  /\ (steps < MaxSteps =>
       /\ (view.working # "" /\ view.result = "" =>
            ENABLED (Next /\ view' = [view EXCEPT !.working = ""]))
       /\ \A r \in view.ready:
            ENABLED (Next /\ view' = [view EXCEPT !.delivered = Append(@,r)])
       /\ \A r \in Regions \ view.ready:
            /\ ENABLED (Next /\ view' = [view EXCEPT !.wanted = view.wanted \cup {r}])
            /\ (view.working = "" =>
                 ENABLED (Next /\ view' = [view EXCEPT !.working = r])))
====
