---- MODULE NoopContract ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Modes, Objects, Values, MaxCalls
VARIABLES mode, host, calls
vars == <<mode, host, calls>>

Items(xs) == {xs[i] : i \in 1..Len(xs)}
Unique(xs) == Cardinality(Items(xs)) = Len(xs)
Without(xs, x) == SelectSeq(xs, LAMBDA y: y /= x)
Put(xs, x, before) ==
  LET ys == Without(xs, x)
      i == IF before = "" THEN Len(ys)+1
           ELSE CHOOSE j \in 1..Len(ys): ys[j] = before
  IN SubSeq(ys, 1, i-1) \o <<x>> \o SubSeq(ys, i, Len(ys))

RECURSIVE Walk(_, _, _)
Walk(nodes, xs, seen) ==
  IF xs = <<>> THEN <<>>
  ELSE LET x == Head(xs) IN
    <<x>> \o (IF x \in seen THEN <<>> ELSE Walk(nodes, nodes[x].children, seen \cup {x}))
          \o Walk(nodes, Tail(xs), seen)

\* Hidden copies are published objects, but their sources remain available to reveal.
RECURSIVE Reach(_, _, _)
Reach(s, xs, seen) ==
  IF xs = <<>> THEN seen
  ELSE LET x == Head(xs) IN
    IF x \in seen THEN Reach(s, Tail(xs), seen)
    ELSE LET source == s.nodes[x].hiddenSource IN
         Reach(s, s.nodes[x].children \o (IF source = "" THEN <<>> ELSE <<source>>)
                  \o Tail(xs), seen \cup {x})

Protected(s) == Reach(s, s.roots, {})

Image(nodes, roots) ==
  [roots |-> roots,
   nodes |-> [x \in Items(Walk(nodes, roots, {})) |->
               [value |-> nodes[x].value, children |-> nodes[x].children]]]
Empty == [x \in {} |-> x]
Start == [nodes |-> Empty, roots |-> <<>>, retired |-> {}, open |-> FALSE,
          pending |-> <<>>, stage |-> "none", published |-> Image(Empty, <<>>)]
Known(s) == DOMAIN s.nodes \cup s.retired
Live(s) == Items(Walk(s.nodes, s.roots, {}))
Available(s) == DOMAIN s.nodes \ s.retired
Children(s, p) == IF p = "" THEN s.roots ELSE s.nodes[p].children
Change(s, p, xs) == IF p = "" THEN [s EXCEPT !.roots = xs]
                    ELSE [s EXCEPT !.nodes[p].children = xs]
Retire(s, ids) == [s EXCEPT !.retired = @ \cup ids]
Owner(s, x) == {p \in Available(s) \cup {""}: x \in Items(Children(s, p))}

New(s, x, v, xs, source) ==
  [s EXCEPT !.nodes = [y \in DOMAIN @ \cup {x} |->
                       IF y = x THEN [value |-> v, children |-> xs, hiddenSource |-> source] ELSE s.nodes[y]]]

Reset(s) == [s EXCEPT !.open = FALSE, !.published = Image(s.nodes, s.roots)]
Replace(s) ==
  LET next == [s EXCEPT !.roots = s.pending, !.pending = <<>>, !.stage = "none"]
  IN Retire(next, Protected(s) \ Protected(next))

Call(op, x, p, b, v, xs) == [op |-> op, x |-> x, p |-> p, before |-> b, value |-> v, children |-> xs]
C(op) == Call(op, "", "", "", "", <<>>)

\* The identity "" is reserved for the container and the absent anchor.
\* Allows and Result do not use the explorer domains or its call budget.
Allows(m, s, a) ==
  LET x == a.x p == a.p b == a.before xs == a.children
  IN m \in {"mutation","persistence"} /\
     CASE a.op = "create" -> ~s.open /\ x /= "" /\ x \notin Known(s)
    [] a.op \in {"clone","cloneHidden"} -> m = "persistence" /\ ~s.open
                          /\ (IF a.op = "clone" THEN p \in Protected(s) ELSE p \in Available(s))
                          /\ x /= "" /\ x \notin Known(s)
                          /\ Items(xs) \subseteq Available(s)
                          /\ Unique(Walk(s.nodes, xs, {}))
                          /\ Reach(s, xs, {}) \subseteq Available(s)
                          /\ (a.op = "cloneHidden" =>
                                xs = Children(s,p) /\ Reach(s, <<p>>, {}) \subseteq Available(s))
    [] a.op = "initial" ->
         /\ ~s.open /\ p \in Available(s) \ (Protected(s) \cup Reach(s,s.pending,{}))
         /\ x \in Available(s)
         /\ x \notin Items(Children(s,p))
         /\ p \notin Items(Walk(s.nodes, <<x>>, {}))
         /\ (m = "persistence" \/ Owner(s,x) = {})
         /\ Unique(Walk(s.nodes, Append(Children(s,p),x), {}))
    [] a.op = "prepare" -> ~s.open
    [] a.op = "reset" -> s.open
    [] a.op = "insert" ->
         /\ m = "mutation" /\ s.open /\ p \in Live(s) \cup {""}
         /\ x \in Available(s) /\ Owner(s,x) \subseteq {p}
         /\ (b = "" \/ (b /= x /\ b \in Items(Children(s,p))))
    [] a.op = "remove" ->
         /\ m = "mutation" /\ s.open /\ p \in Live(s) \cup {""}
         /\ x \in Items(Children(s,p))
    [] a.op = "clear" -> m = "mutation" /\ s.open
    [] a.op = "update" -> m = "mutation" /\ s.open /\ x \in Live(s)
    [] a.op = "set" -> m = "persistence" /\ ~s.open /\ s.stage = "none"
    [] a.op = "append" ->
         /\ m = "persistence" /\ ~s.open /\ s.stage = "building"
         /\ x \in Available(s)
         /\ Unique(Walk(s.nodes, Append(s.pending,x), {}))
         /\ Reach(s, Append(s.pending,x), {}) \subseteq Available(s)
    [] a.op = "seal" -> m = "persistence" /\ ~s.open /\ s.stage = "building"
    [] a.op = "discard" -> ~s.open
    [] a.op = "replace" -> m = "persistence" /\ s.open /\ s.stage = "sealed"
    [] OTHER -> FALSE

Result(s, a) ==
  LET x == a.x p == a.p IN
  CASE a.op = "create" -> New(s,x,a.value,<<>>,"")
    [] a.op = "clone" -> New(s,x,a.value,a.children,"")
    [] a.op = "cloneHidden" -> New(s,x,a.value,a.children,p)
    [] a.op = "initial" -> Change(s,p,Append(Children(s,p),x))
    [] a.op = "prepare" -> [s EXCEPT !.open = TRUE]
    [] a.op = "reset" -> Reset(s)
    [] a.op = "insert" -> Change(s,p,Put(Children(s,p),x,a.before))
    [] a.op = "remove" -> Retire(Change(s,p,Without(Children(s,p),x)),
                                Items(Walk(s.nodes,<<x>>,{})))
    [] a.op = "clear" -> Retire(Change(s,"",<<>>), Live(s))
    [] a.op = "update" -> [s EXCEPT !.nodes[x].value = a.value]
    [] a.op = "set" -> [s EXCEPT !.stage = "building"]
    [] a.op = "append" -> [s EXCEPT !.pending = Append(@,x)]
    [] a.op = "seal" -> [s EXCEPT !.stage = "sealed"]
    [] a.op = "discard" -> [s EXCEPT !.stage = "none", !.pending = <<>>]
    [] a.op = "replace" -> Replace(s)

Offer(m, s, a, t) == Allows(m,s,a) /\ t = Result(s,a)

Init == mode \in Modes /\ host = Start /\ calls = 0
Actions ==
  {C(op): op \in {"prepare","reset","clear","set","seal","discard","replace"}}
  \cup {Call(op,x,"","","",<<>>): x \in Objects, op \in {"append"}}
  \cup {Call(op,x,"","",v,<<>>): x \in Objects, v \in Values, op \in {"create","update"}}
  \cup {Call(op,x,p,"","",<<>>): x \in Objects, p \in Objects \cup {""},
                                   op \in {"initial","remove"}}
  \cup {Call("insert",x,p,b,"",<<>>): x \in Objects, p,b \in Objects \cup {""}}
  \cup {Call(op,x,p,"",v,Children(host,p)): op \in {"clone","cloneHidden"},
           x \in Objects, p \in Available(host), v \in Values}
Next == calls < MaxCalls /\ \E a \in Actions:
  /\ Offer(mode,host,a,host') /\ UNCHANGED mode /\ calls' = calls+1
Spec == Init /\ [][Next]_vars

\* @ref LLP 0071#b1 @invariant INV-HOST
WellFormed ==
  /\ (Init => mode \in Modes /\ host = Start /\ calls = 0)
  /\ \A m \in Modes : ENABLED (mode' = m /\ host' = Start /\ calls' = 0 /\ Init')
  /\ Unique(Walk(host.nodes,host.roots,{}))
  /\ Protected(host) \cap host.retired = {}
  /\ (mode = "mutation" => \A x \in Available(host): Cardinality(Owner(host,x)) <= 1)

\* @ref LLP 0071#b2 @invariant INV-HOST
Lifetime == [] [ /\ Known(host) \subseteq Known(host')
                 /\ host.retired \subseteq host'.retired
                 /\ host'.retired \ host.retired = Protected(host) \ Protected(host')
                 /\ \A x \in Available(host) \ Live(host):
                      x \in Available(host') => host.nodes[x].value = host'.nodes[x].value
                 /\ \A x \in Available(host) \cap Available(host'):
                      mode = "persistence" =>
                        /\ host.nodes[x].value = host'.nodes[x].value
                        /\ (x \in Protected(host) => host.nodes[x] = host'.nodes[x])
              ]_vars

\* @ref LLP 0070#b1 @invariant INV-ATOMIC
Window == [] [ /\ (host.roots /= host'.roots \/
                      \E x \in Live(host) \cap Available(host'): host.nodes[x] /= host'.nodes[x])
                     => host.open /\ host'.open
               /\ host.published /= host'.published => host.open /\ ~host'.open
             ]_vars

\* @ref LLP 0070#b2 @invariant INV-ATOMIC
Settled == host.open \/ host.published = Image(host.nodes,host.roots)

\* @ref LLP 0071#b3 @invariant INV-HOST @invariant INV-ATOMIC
WholeReplacement == [] [ mode = "persistence" /\
                          (host.roots /= host'.roots \/ (host.stage = "sealed" /\ host.open /\
                                                         host'.stage = "none"))
                         => /\ host.stage = "sealed" /\ host.open
                            /\ host'.roots = host.pending
                            /\ host'.stage = "none"
                        ]_vars
====
