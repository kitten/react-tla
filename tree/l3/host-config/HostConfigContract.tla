---- MODULE HostConfigContract ----
\* @ref LLP 0070#b4
\* Shared L3/L4 host-config boundary abstracted across mutation renderers
\* (Noop mutation, Test, DOM) and persistence renderers (Noop persistence, Fabric).
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Modes, Objects, Values, MaxCalls
VARIABLES mode, host, calls
vars == <<mode, host, calls>>

Items(xs) == {xs[i] : i \in 1..Len(xs)}
Unique(xs) == Cardinality(Items(xs)) = Len(xs)
Without(xs, x) == SelectSeq(xs, LAMBDA y : y /= x)
AppendUnique(xs, x) == Without(xs, x) \o <<x>>

Empty == [x \in {} |-> x]
Image(nodes, roots) ==
  [roots |-> roots, values |-> [x \in Items(roots) |-> nodes[x]]]

Start == [nodes |-> Empty, roots |-> <<>>, retired |-> {}, open |-> FALSE,
          pending |-> <<>>, stage |-> "none", published |-> Image(Empty, <<>>)]

Known(s) == DOMAIN s.nodes
Available(s) == Known(s) \ s.retired
Live(s) == Items(s.roots)

Call(op, x, value, children) ==
  [op |-> op, x |-> x, value |-> value, children |-> children]

NewNode(s, x, v) ==
  [s EXCEPT !.nodes = [y \in DOMAIN @ \cup {x} |-> IF y = x THEN v ELSE s.nodes[y]]]

Retire(s, ids) == [s EXCEPT !.retired = @ \cup ids]
Reset(s) == [s EXCEPT !.open = FALSE, !.published = Image(s.nodes, s.roots)]

\* Allows and Result do not consult explorer bounds (Modes, Objects, Values, MaxCalls).
Allows(m, s, a) ==
  CASE a.op = "create" ->
         ~s.open /\ a.x /= "" /\ a.x \notin Known(s)
    [] a.op = "prepare" ->
         ~s.open
    [] a.op = "reset" ->
         s.open
    [] a.op = "discard" ->
         ~s.open
    [] a.op = "insert" ->
         m = "mutation" /\ s.open /\ a.x \in Available(s)
    [] a.op = "remove" ->
         m = "mutation" /\ s.open /\ a.x \in Live(s)
    [] a.op = "update" ->
         m = "mutation" /\ s.open /\ a.x \in Live(s)
    [] a.op = "clear" ->
         m = "mutation" /\ s.open
    [] a.op = "seal" ->
         m = "persistence" /\ ~s.open /\ Items(a.children) \subseteq Available(s) /\ Unique(a.children)
    [] a.op = "replace" ->
         m = "persistence" /\ s.open /\ s.stage = "sealed"
    [] OTHER -> FALSE

Result(s, a) ==
  CASE a.op = "create" -> NewNode(s, a.x, a.value)
    [] a.op = "prepare" -> [s EXCEPT !.open = TRUE]
    [] a.op = "reset" -> Reset(s)
    [] a.op = "discard" -> [s EXCEPT !.pending = <<>>, !.stage = "none"]
    [] a.op = "insert" -> [s EXCEPT !.roots = AppendUnique(@, a.x)]
    [] a.op = "remove" -> Retire([s EXCEPT !.roots = Without(@, a.x)], {a.x})
    [] a.op = "update" -> [s EXCEPT !.nodes[a.x] = a.value]
    [] a.op = "clear" -> Retire([s EXCEPT !.roots = <<>>], Live(s))
    [] a.op = "seal" -> [s EXCEPT !.pending = a.children, !.stage = "sealed"]
    [] a.op = "replace" ->
         Retire([s EXCEPT !.roots = s.pending, !.pending = <<>>, !.stage = "none"],
                Live(s) \ Items(s.pending))

Offer(m, s, a, t) == Allows(m, s, a) /\ t = Result(s, a)

\* Explorer only.
Init == mode \in Modes /\ host = Start /\ calls = 0

CandidateSeqs ==
  {<<>>}
  \cup {<<x>> : x \in Available(host)}
  \cup UNION {{<<x, y>> : y \in Available(host) \ {x}} : x \in Available(host)}

Actions ==
  {Call(op, "", "", <<>>) : op \in {"prepare", "reset", "discard", "clear", "replace"}}
  \cup {Call("create", x, v, <<>>) : x \in Objects, v \in Values}
  \cup {Call("update", x, v, <<>>) : x \in Objects, v \in Values}
  \cup {Call(op, x, "", <<>>) : op \in {"insert", "remove"}, x \in Objects}
  \cup {Call("seal", "", "", xs) : xs \in CandidateSeqs}

Next ==
  calls < MaxCalls /\ \E a \in Actions :
    Offer(mode, host, a, host') /\ UNCHANGED mode /\ calls' = calls + 1

Spec == Init /\ [][Next]_vars

\* @ref LLP 0070#b4 @invariant INV-ATOMIC
Window ==
  [][ /\ (Image(host.nodes, host.roots) /= Image(host'.nodes, host'.roots) => host.open /\ host'.open)
      /\ (host.published /= host'.published => host.open /\ ~host'.open)
    ]_vars

\* @ref LLP 0070#b4 @invariant INV-ATOMIC
Settled == host.open \/ host.published = Image(host.nodes, host.roots)

\* @ref LLP 0070#b4 @invariant INV-HOST
CapabilityBoundary ==
  /\ (mode = "mutation" => host.stage = "none" /\ host.pending = <<>>)
  /\ [][ mode = "persistence" =>
           /\ (\A x \in Available(host) \cap Available(host') : host.nodes[x] = host'.nodes[x])
           /\ (host.roots /= host'.roots =>
                 host.stage = "sealed" /\ host.open /\ host'.roots = host.pending /\ host'.stage = "none")
       ]_vars

\* @ref LLP 0070#b4 @invariant INV-HOST
Lifetime ==
  /\ Unique(host.roots)
  /\ Live(host) \subseteq Available(host)
  /\ [][ /\ Known(host) \subseteq Known(host')
         /\ host.retired \subseteq host'.retired
         /\ host'.retired \ host.retired = Live(host) \ Live(host')
       ]_vars
====
