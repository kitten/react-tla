---- MODULE TestHostContract ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Objects, Values, MaxCalls
VARIABLES host, calls
vars == <<host, calls>>

Items(xs) == {xs[i] : i \in 1..Len(xs)}
Unique(xs) == Cardinality(Items(xs)) = Len(xs)
Without(xs, x) == SelectSeq(xs, LAMBDA y: y /= x)
Put(xs, x, before) ==
  LET ys == Without(xs,x)
      i == IF before = "" THEN Len(ys)+1
           ELSE CHOOSE j \in 1..Len(ys): ys[j] = before
  IN SubSeq(ys,1,i-1) \o <<x>> \o SubSeq(ys,i,Len(ys))

RECURSIVE Walk(_, _, _)
Walk(nodes, xs, seen) ==
  IF xs = <<>> THEN <<>>
  ELSE LET x == Head(xs) IN
    <<x>> \o (IF x \in seen THEN <<>> ELSE Walk(nodes,nodes[x].children,seen \cup {x}))
          \o Walk(nodes,Tail(xs),seen)

Image(nodes, roots) ==
  [roots |-> roots, nodes |-> [x \in Items(Walk(nodes,roots,{})) |-> nodes[x]]]
Empty == [x \in {} |-> x]
Start == [nodes |-> Empty, roots |-> <<>>, retired |-> {}, open |-> FALSE,
          published |-> Image(Empty,<<>>)]
Known(s) == DOMAIN s.nodes
Available(s) == Known(s) \ s.retired
Live(s) == Items(Walk(s.nodes,s.roots,{}))
Children(s,p) == IF p = "" THEN s.roots ELSE s.nodes[p].children
Owner(s,x) == {p \in Available(s) \cup {""}: x \in Items(Children(s,p))}
Branch(s,x) == Items(Walk(s.nodes,<<x>>,{}))
Elements(s) == {x \in Available(s): s.nodes[x].kind = "element"}
Parents(s) == (Elements(s) \cap Live(s)) \cup {""}

Change(s,p,xs) == IF p = "" THEN [s EXCEPT !.roots = xs]
                 ELSE [s EXCEPT !.nodes[p].children = xs]
Retire(s,ids) == [s EXCEPT !.retired = @ \cup ids]
New(s,a) ==
  [s EXCEPT !.nodes = [x \in DOMAIN @ \cup {a.x} |->
      IF x = a.x THEN [kind |-> a.kind, label |-> a.label, value |-> a.value,
                       hidden |-> FALSE, children |-> <<>>]
      ELSE s.nodes[x]]]

Call(op,x,p,b,kind,label,value) ==
  [op |-> op, x |-> x, p |-> p, before |-> b, kind |-> kind, label |-> label, value |-> value]
Control(op) == Call(op,"","","","","","")
Edge(op,x,p,b) == Call(op,x,p,b,"","","")
Create(x,k,l,v) == Call("create",x,"","",k,l,v)
Write(op,x,k,v) == Call(op,x,"","",k,"",v)

\* Empty identity denotes the container or absent anchor, never an object.
Allows(s,a) ==
  LET x == a.x p == a.p b == a.before IN
  CASE a.op = "create" -> ~s.open /\ x /= "" /\ x \notin Known(s)
                                 /\ a.kind \in {"element","text"}
    [] a.op = "initial" ->
         /\ ~s.open /\ p \in Elements(s) \ Live(s)
         /\ x \in Available(s) /\ Owner(s,x) = {} /\ p \notin Branch(s,x)
    [] a.op = "prepare" -> ~s.open
    [] a.op = "reset" -> s.open
    [] a.op = "insert" ->
         /\ s.open /\ p \in Parents(s) /\ x \in Available(s)
         /\ Owner(s,x) \subseteq {p} /\ p \notin Branch(s,x)
         /\ (b = "" \/ (b /= x /\ b \in Items(Children(s,p))))
    [] a.op = "remove" -> s.open /\ p \in Parents(s) /\ x \in Items(Children(s,p))
    [] a.op = "clear" -> s.open
    [] a.op = "update" -> s.open /\ x \in Live(s) /\ s.nodes[x].kind = a.kind
    [] a.op \in {"hide","show"} -> s.open /\ x \in Live(s) /\ s.nodes[x].kind = a.kind
    [] a.op = "deleted" -> x \in s.retired
    [] a.op = "discard" -> ~s.open
    [] OTHER -> FALSE

ReceivingStart ==
  [key \in DOMAIN Start \cup {"received"} |-> IF key = "received" THEN Control("start") ELSE Start[key]]

Result(state,a) ==
  LET s == IF "received" \in DOMAIN state THEN [state EXCEPT !.received = a] ELSE state
      x == a.x p == a.p IN
  CASE a.op = "create" -> New(s,a)
    [] a.op = "initial" -> Change(s,p,Append(Children(s,p),x))
    [] a.op = "prepare" -> [s EXCEPT !.open = TRUE]
    [] a.op = "reset" -> [s EXCEPT !.open = FALSE, !.published = Image(s.nodes,s.roots)]
    [] a.op = "insert" -> Change(s,p,Put(Children(s,p),x,a.before))
    [] a.op = "remove" -> Retire(Change(s,p,Without(Children(s,p),x)),Branch(s,x))
    [] a.op = "clear" -> Retire(Change(s,"",<<>>),Live(s))
    [] a.op = "update" -> [s EXCEPT !.nodes[x].value = a.value]
    [] a.op = "hide" -> [s EXCEPT !.nodes[x].hidden = TRUE]
    [] a.op = "show" -> [s EXCEPT !.nodes[x].hidden = FALSE]
    [] a.op \in {"deleted","discard"} -> s

Offer(s,a,t) == Allows(s,a) /\ t = Result(s,a)

Kinds == {"element","text"}
Init == host = Start /\ calls = 0
Actions ==
  {Control(op): op \in {"prepare","reset","clear","discard"}}
  \cup {Create(x,k,k,v): x \in Objects, k \in Kinds, v \in Values}
  \cup {Write("update",x,k,v): x \in Objects, k \in Kinds, v \in Values}
  \cup {Write(op,x,k,""): x \in Objects, k \in Kinds, op \in {"hide","show"}}
  \cup {Edge(op,x,p,""): x \in Objects, p \in Objects \cup {""}, op \in {"initial","remove"}}
  \cup {Edge("insert",x,p,b): x \in Objects, p,b \in Objects \cup {""}}
Next == calls < MaxCalls /\ \E a \in Actions: Offer(host,a,host') /\ calls' = calls+1
Spec == Init /\ [][Next]_vars

\* @ref LLP 0072#b1 @invariant INV-HOST
WellFormed ==
  /\ Unique(Walk(host.nodes,host.roots,{}))
  /\ Live(host) \subseteq Available(host)
  /\ \A x \in Available(host):
       /\ Cardinality(Owner(host,x)) <= 1
       /\ Unique(Walk(host.nodes,<<x>>,{}))
       /\ Items(host.nodes[x].children) \subseteq Available(host)
       /\ (host.nodes[x].kind = "text" => host.nodes[x].children = <<>>)

\* @ref LLP 0072#b2 @invariant INV-HOST
Lifetime == [] [
  /\ Known(host) \subseteq Known(host')
  /\ host.retired \subseteq host'.retired
  /\ host'.retired \ host.retired = Live(host) \ Live(host')
  /\ \A x \in host.retired: host'.nodes[x] = host.nodes[x]
  /\ \A x \in Available(host) \ Live(host):
       /\ host.nodes[x].value = host'.nodes[x].value
       /\ host.nodes[x].hidden = host'.nodes[x].hidden
  ]_vars

\* @ref LLP 0072#b6 @invariant INV-ATOMIC
Window == [] [
  /\ Image(host.nodes,host.roots) /= Image(host'.nodes,host'.roots) => host.open /\ host'.open
  /\ host.published /= host'.published => host.open /\ ~host'.open
  ]_vars

\* @ref LLP 0072#b7 @invariant INV-ATOMIC
Settled == host.open \/ host.published = Image(host.nodes,host.roots)
====
