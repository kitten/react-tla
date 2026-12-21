---- MODULE DOMSingletonsContract ----
EXTENDS Naturals, TLC
CONSTANTS Tags, Values, MaxCalls
VARIABLES host, calls

IsSingleton(tag) == tag \in {"html", "head", "body"}
IsScope(tag) == tag = "head"

Call(op,k,v) == [op |-> op, kind |-> k, value |-> v]
Edit(op,k) == Call(op,k,"")
Control(op) == Edit(op,"")

Surface(seed, kept) ==
  [attached |-> TRUE, kept |-> kept, before |-> seed, outside |-> FALSE, value |-> ""]
Snapshot(s) == [nodes |-> s.nodes, acquired |-> s.acquired]
Initial(seed, kept) ==
  LET nodes == [k \in {"html", "head", "body"} |-> Surface(k \in seed, k \in kept)]
  IN [phase |-> "idle", nodes |-> nodes, resolved |-> {}, acquired |-> {},
      published |-> [nodes |-> nodes, acquired |-> {}]]
Start == Initial({"html", "head", "body"}, {"html", "head", "body"})

Allows(s,a) ==
  LET k == a.kind
      edit == s.phase = "mutation" /\ k \in s.resolved
  IN CASE a.op = "prepare" -> s.phase = "idle"
       [] a.op = "reset" -> s.phase = "mutation"
       [] a.op = "settle" -> s.phase = "layout"
       [] a.op = "resolve" -> s.phase = "idle" /\ IsSingleton(k)
       [] a.op = "acquire" -> s.phase = "layout" /\ k \in s.resolved \ s.acquired
       [] a.op \in {"release", "update", "unchanged"} -> edit
       [] a.op = "outside" -> s.phase \in {"idle", "layout"} /\ k \in s.acquired
       [] OTHER -> FALSE

ReceivingStart ==
  [key \in DOMAIN Start \cup {"received"} |-> IF key = "received" THEN Control("start") ELSE Start[key]]

Step(state,a) ==
  LET s == IF "received" \in DOMAIN state THEN [state EXCEPT !.received = a] ELSE state
      k == a.kind IN
  CASE a.op = "prepare" -> [s EXCEPT !.phase = "mutation"]
    [] a.op = "reset" -> [s EXCEPT !.phase = "layout"]
    [] a.op = "settle" -> [s EXCEPT !.phase = "idle", !.published = Snapshot(s)]
    [] a.op = "resolve" -> [s EXCEPT !.resolved = @ \cup {k}]
    [] a.op = "acquire" -> [s EXCEPT !.acquired = @ \cup {k},
          !.nodes[k].before = FALSE, !.nodes[k].outside = FALSE, !.nodes[k].value = a.value]
    [] a.op = "release" -> [s EXCEPT !.acquired = @ \ {k}, !.nodes[k].value = ""]
    [] a.op = "update" -> [s EXCEPT !.nodes[k].value = a.value]
    [] a.op = "outside" ->
         LET t == [s EXCEPT !.nodes[k].outside = TRUE]
         IN IF s.phase = "idle" THEN [t EXCEPT !.published = Snapshot(t)] ELSE t
    [] OTHER -> s

Offer(s,a,t) == Allows(s,a) /\ t = Step(s,a)

Init == host = Start /\ calls = 0
Actions == {Control(op) : op \in {"prepare", "reset", "settle"}}
   \cup {Edit(op,k) : op \in {"resolve", "release", "unchanged", "outside"}, k \in Tags}
   \cup {Call(op,k,v) : op \in {"acquire", "update"}, k \in Tags, v \in Values}
Next == /\ calls < MaxCalls
        /\ \E a \in Actions : Offer(host,a,host')
        /\ calls' = calls + 1
Spec == Init /\ [][Next]_<<host,calls>>

\* @ref LLP 0075#b1 @invariant INV-HOST
Lifetime ==
  /\ host.acquired \subseteq host.resolved
  /\ \A k \in DOMAIN Start.nodes :
       /\ host.nodes[k].attached
       /\ host.nodes[k].kept = Start.nodes[k].kept
       /\ (k \in host.acquired => ~host.nodes[k].before)

\* @ref LLP 0075#b3 @invariant INV-ATOMIC
Settled == host.phase = "idle" => host.published = Snapshot(host)
====
