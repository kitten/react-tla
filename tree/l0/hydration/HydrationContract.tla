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

\* @ref LLP 0076#b3 @invariant INV-ATOMIC
SettledView == view.published = [visible |-> view.visible, ready |-> view.ready]

\* @ref LLP 0076#b4
Interactive == \A i \in 1..Len(view.delivered) : view.delivered[i] \in view.ready
====
