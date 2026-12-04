---- MODULE DOMResourcesContract ----
EXTENDS Naturals, FiniteSets, TLC
CONSTANTS Keys, Values, MaxCalls
VARIABLES host, calls

Kinds == {"style","stylesheet","script","void"}
EmptyResource(kind) == [kind |-> kind, users |-> 0, location |-> "absent"]
Snapshot(s) == [owners |-> [k \in {i \in DOMAIN s.resources : s.resources[i].users > 0} |-> s.resources[k].users],
                head |-> [k \in s.attached |-> s.payloads[k]]]
Start == [resources |-> [k \in {} |-> k], known |-> {}, retired |-> {}, attached |-> {}, payloads |-> [k \in {} |-> k],
          phase |-> "idle", waiting |-> {}, pending |-> FALSE,
          published |-> [owners |-> [k \in {} |-> k], head |-> [k \in {} |-> k]]]

Call(op,k,kind) == [op |-> op, key |-> k, kind |-> kind]
Control(op) == Call(op,"","")
Edit(op,k) == Call(op,k,"")
Add(f,k,v) == [i \in DOMAIN f \cup {k} |-> IF i = k THEN v ELSE f[i]]

Allows(s,a) ==
  LET k == a.key
      has == k \in DOMAIN s.resources
      changing == s.phase = "mutation"
  IN CASE a.op = "lookup" -> a.kind \in Kinds /\ (IF has THEN s.resources[k].kind = a.kind ELSE TRUE)
       [] a.op = "beginWait" -> s.phase = "idle" /\ ~s.pending
       [] a.op = "stage" -> IF s.pending /\ has THEN
                               s.resources[k].kind = "stylesheet" /\ s.resources[k].location # "installed"
                            ELSE FALSE
       [] a.op = "install" -> IF s.pending /\ k \in s.waiting THEN
                                 s.resources[k].location = "prepared"
                               ELSE FALSE
       [] a.op = "endWait" -> s.pending
       [] a.op = "prepare" -> s.phase = "idle" /\ ~s.pending
       [] a.op = "reset" -> changing
       [] a.op = "settle" -> s.phase = "layout"
       [] a.op = "acquire" -> changing /\ has
       [] a.op = "release" -> IF changing /\ has THEN s.resources[k].users > 0 ELSE FALSE
       [] a.op = "create" -> k \notin (s.known \cup s.retired)
       [] a.op = "attach" -> s.phase \in {"mutation","layout"} /\ k \in s.known \ s.attached
       [] a.op = "detach" -> changing /\ k \in s.attached
       [] a.op = "retire" -> changing /\ k \in s.known \ s.attached
       [] a.op = "update" -> changing /\ k \in s.known
       [] OTHER -> FALSE

Step(s,a) ==
  LET k == a.key IN
  CASE a.op = "lookup" ->
          IF k \in DOMAIN s.resources THEN s
          ELSE [s EXCEPT !.resources = Add(@,k,EmptyResource(a.kind))]
    [] a.op = "beginWait" -> [s EXCEPT !.pending = TRUE]
    [] a.op = "stage" -> [s EXCEPT !.waiting = @ \cup {k}, !.resources[k].location = "prepared"]
    [] a.op = "install" -> [s EXCEPT !.resources[k].location = "installed"]
    [] a.op = "endWait" -> [s EXCEPT !.waiting = {}, !.pending = FALSE]
    [] a.op = "prepare" -> [s EXCEPT !.phase = "mutation"]
    [] a.op = "reset" -> [s EXCEPT !.phase = "layout"]
    [] a.op = "settle" -> [s EXCEPT !.phase = "idle", !.published = Snapshot(s)]
    [] a.op = "acquire" -> [s EXCEPT !.resources[k].users = @ + 1,
          !.resources[k].location = IF s.resources[k].kind = "void" THEN "absent" ELSE "installed"]
    [] a.op = "release" -> [s EXCEPT !.resources[k].users = @ - 1]
    [] a.op = "create" -> [s EXCEPT !.known = @ \cup {k}, !.payloads = Add(@,k,a.kind)]
    [] a.op = "attach" -> [s EXCEPT !.attached = @ \cup {k}]
    [] a.op = "detach" -> [s EXCEPT !.attached = @ \ {k}]
    [] a.op = "retire" -> [s EXCEPT !.known = @ \ {k}, !.retired = @ \cup {k}]
    [] a.op = "update" -> [s EXCEPT !.payloads[k] = a.kind]
    [] OTHER -> s

Offer(s,a,t) == Allows(s,a) /\ t = Step(s,a)

Init == host = Start /\ calls = 0
Actions == {Control(op) : op \in {"beginWait","endWait","prepare","reset","settle"}}
        \cup {Call("lookup",k,t) : k \in Keys, t \in Kinds}
        \cup {Call(op,k,v) : op \in {"create","update"}, k \in Keys, v \in Values}
        \cup {Edit(op,k) : k \in Keys,
                   op \in {"stage","install","acquire","release","attach","detach","retire"}}
Next == /\ calls < MaxCalls
        /\ \E a \in Actions : Offer(host,a,host')
        /\ calls' = calls + 1
Spec == Init /\ [][Next]_<<host,calls>>

\* @ref LLP 0074#b1 @invariant INV-HOST
Lifetime ==
  \A k \in DOMAIN host.resources :
    LET r == host.resources[k] IN
    /\ r.users \in Nat
    /\ (r.kind = "void" => r.location = "absent")
    /\ (r.kind # "void" /\ r.users > 0 => r.location = "installed")
    /\ (r.location = "prepared" => r.kind = "stylesheet" /\ r.users = 0)

\* @ref LLP 0074#b2 @invariant INV-HOST
Placement == host.attached \subseteq host.known /\ host.known \cap host.retired = {}

\* @ref LLP 0074#b3 @invariant INV-ATOMIC
Settled == host.phase = "idle" => host.published = Snapshot(host)
====
