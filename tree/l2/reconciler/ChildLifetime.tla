---- MODULE ChildLifetime ----
EXTENDS LifetimeMatch
CONSTANTS MaxSteps, Cases
VARIABLES mounted, retired, step, scenario, previous, diagnostic
vars == <<mounted, retired, step, scenario, previous, diagnostic>>
Act == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0,
                                      Changes <- {}, observation <- diagnostic

\* @ref LLP 0442#b4
Normalized(g) ==
  CASE g.kind = "plain" -> "root"
    [] g.kind = "nested" -> "fragment"
    [] OTHER -> g.kind

Owner(g, i) ==
  [ancestor |-> g.ancestor, kind |-> Normalized(g), key |-> g.key, target |-> g.target,
   slot |-> IF g.key = Absent THEN i ELSE 0]

Children(g, i) ==
  LET rows == [j \in DOMAIN g.children |->
        [owner |-> Owner(g, i), hidden |-> g.hidden, slot |-> j, single |-> g.single,
         key |-> g.children[j].key, kind |-> g.children[j].kind]]
  IN SelectSeq(rows, LAMBDA r : r.kind # "hole")

RECURSIVE Flatten(_, _)
Flatten(groups, i) ==
  IF i > Len(groups) THEN <<>>
  ELSE Children(groups[i], i) \o Flatten(groups, i + 1)

Duplicates(gs) ==
  ~Unique(gs) \/ (\E i \in DOMAIN gs : ~Unique(gs[i].children))

\* @ref LLP 0442#b3
\* The candidate list belongs to exactly one retained parent.
Local(old, child) == SelectSeq(old, LAMBDA prior : prior.owner = child.owner)
Predecessor(old, child) ==
  LET siblings == Local(old, child)
      i == Origin(siblings, child)
  IN IF i = 0 THEN [kind |-> child.kind, token |-> 0] ELSE siblings[i]

Tokens(xs) == [i \in DOMAIN xs |-> xs[i].token]
Ids(tokens) == {tokens[i] : i \in DOMAIN tokens}
Live(xs) == Ids(Tokens(xs))
Seen == Live(mounted) \cup retired
Allowed(preds, tokens) ==
  /\ Len(preds) = Len(tokens)
  /\ Cardinality(Ids(tokens)) = Len(tokens)
  /\ \A i \in DOMAIN preds :
       IF preds[i].token = 0 THEN tokens[i] > 0 /\ tokens[i] \notin Seen
       ELSE tokens[i] = preds[i].token

Allocated(preds) ==
  [i \in DOMAIN preds |->
    IF preds[i].token # 0 THEN preds[i].token
    ELSE Cardinality(Seen) + Cardinality({j \in 1..i : preds[j].token = 0})]

Advance(gs, actual, replay, dev) ==
  LET invalid == Duplicates(gs)
      rows == IF invalid THEN <<>> ELSE Flatten(gs, 1)
      preds == [i \in DOMAIN rows |-> Predecessor(mounted, rows[i])]
      tokens == IF replay THEN actual ELSE Allocated(preds)
      next == [i \in DOMAIN rows |->
        [owner |-> rows[i].owner, hidden |-> rows[i].hidden, slot |-> rows[i].slot, key |-> rows[i].key,
         kind |-> preds[i].kind, token |-> tokens[i]]]
  IN /\ (replay => Allowed(preds, tokens))
     /\ previous' = mounted
     /\ mounted' = IF invalid THEN mounted ELSE next
     /\ retired' = IF invalid THEN retired ELSE Seen \ Live(next)
     /\ diagnostic' = [duplicate |-> invalid, warned |-> invalid /\ dev, offered |-> gs]
     /\ step' = step + 1

Replay(groups, tokens, duplicate, warned, dev) ==
  /\ Advance(groups, tokens, TRUE, dev)
  /\ diagnostic'.duplicate = duplicate /\ diagnostic'.warned = warned
  /\ UNCHANGED scenario

Init ==
  /\ mounted = <<>> /\ previous = <<>> /\ retired = {}
  /\ step = 0 /\ scenario = "none"
  /\ diagnostic = [duplicate |-> FALSE, warned |-> FALSE, offered |-> <<>>]

\* Independent expectations name first-seen lifetimes in display order.
A == Row("a", "direct")
B == Row("b", "direct")
U == Row(Absent, "direct")
D == Row(Absent, "other")
Frame(gs, tokens) == [groups |-> gs, tokens |-> tokens]
Root(rows, single, tokens) ==
  Frame(<<Group("root", Absent, "-", single, FALSE, rows)>>, tokens)
Array(rows, tokens) == Root(rows, FALSE, tokens)
One(child, token) == Root(<<child>>, TRUE, <<token>>)
Parent(kind, key, rows) == Group(kind, key, "-", TRUE, FALSE, rows)
Wrapped(kind, key, token) == Frame(<<Parent(kind, key, <<A>>)>>, <<token>>)
Pane(key, hidden, token) == Frame(<<Group("activity", key, "-", TRUE, hidden, <<A>>)>>, <<token>>)
Portal(key, target, token) == Frame(<<Group("portal", key, target, TRUE, FALSE, <<A>>)>>, <<token>>)
Left(rows) == Parent("parent", "left", rows)
Right(rows) == Parent("parent", "right", rows)
Grouped(key, children, tokens) ==
  Frame(<<Group("fragment", key, "-", FALSE, FALSE, children)>>, tokens)
Hydrated(key, token) ==
  Frame(<<Within(key, Group("portal", "x", "left", TRUE, FALSE, <<A>>))>>, <<token>>)
Words ==
  [ keyed |-> <<Array(<<A,B>>, <<1,2>>), Array(<<B,A>>, <<2,1>>),
                Array(<<B>>, <<2>>), One(A,3)>>,
    returned |-> <<One(A,1), One(B,2), One(A,3), One(Row("a","other"),4)>>,
    removal |-> <<One(A,1), Array(<<>>, <<>>), One(A,2)>>,
    slots |-> <<Array(<<U,U>>, <<1,2>>), Array(<<U,U,U>>, <<1,2,3>>),
                Array(<<Hole,U>>, <<2>>), Array(<<U>>, <<4>>)>>,
    bare |-> <<Array(<<Hole,U>>, <<1>>), One(U,1), Array(<<Hole,U>>, <<2>>)>>,
    mixed |-> <<Array(<<A,U,B>>, <<1,2,3>>), Array(<<B,U,A>>, <<3,2,1>>),
                Array(<<B,A,U>>, <<3,1,4>>), One(U,4)>>,
    empty |-> <<One(U,1), One(Row("", "direct"),2), One(U,3)>>,
    types |-> <<One(U,1), One(D,2), One(D,2), One(U,3)>>,
    first |-> <<Array(<<D,U>>, <<1,2>>), One(U,3)>>,
    lazy |-> <<One(U,1), One(Row(Absent, "lazy"),1), One(U,1)>>,
    fresh |-> <<One(Row(Absent, "lazy"),1), One(U,2)>>,
    memo |-> <<One(Row("a", "memo"),1), One(Row("a", "memo"),1),
               One(Row("a", "memo2"),2), One(A,3)>>,
    transfer |-> <<Frame(<<Left(<<A>>),Right(<<>>)>>, <<1>>),
                   Frame(<<Left(<<>>),Right(<<A>>)>>, <<2>>)>>,
    reorder |-> <<Frame(<<Left(<<A>>),Right(<<A>>)>>, <<1,2>>),
                  Frame(<<Right(<<A>>),Left(<<A>>)>>, <<2,1>>)>>,
    ancestor |-> <<Wrapped("parent","x",1), Wrapped("otherParent","x",2)>>,
    fragments |-> <<One(A,1), Wrapped("plain",Absent,1),
                    Wrapped("nested",Absent,2), One(A,3)>>,
    groups |-> <<One(A,1), Wrapped("fragment","",2),
                 Wrapped("fragment","",2), Wrapped("fragment","x",3)>>,
    refed |-> <<One(A,1), Wrapped("fragment",Absent,2),
                Wrapped("fragment",Absent,2), One(A,3)>>,
    siblings |-> <<Grouped("g",<<A,U,B>>,<<1,2,3>>), Grouped("g",<<B,U,A>>,<<3,2,1>>),
                   Grouped("h",<<B,U,A>>,<<4,5,6>>)>>,
    activity |-> <<Pane("a",FALSE,1), Pane("a",TRUE,1),
                   Pane("a",FALSE,1), Pane("b",FALSE,2)>>,
    hidden |-> <<Pane("a",FALSE,1), Pane("a",TRUE,1),
                 Pane("b",TRUE,2), Pane("b",FALSE,2)>>,
    portal |-> <<Portal("a","left",1), Portal("a","left",1),
                 Portal("a","right",2), Portal("b","right",3)>>,
    hydrated |-> <<Hydrated("owner",1), Hydrated("owner",1), Hydrated("replacement",2)>>,
    duplicate |-> <<Array(<<A,A>>, <<>>)>>,
    production |-> <<Array(<<A,A>>, <<>>)>> ]

Arrays ==
  LET domain == UNION {[1..n -> {A,B,U,D,Hole}] : n \in 0..2}
  IN {xs \in domain : Unique(xs)}

Next ==
  /\ step < MaxSteps
  /\ \E name \in (IF step = 0 THEN Cases ELSE {scenario}) :
       /\ scenario' = name
       /\ IF name = "arrays"
          THEN \E xs \in Arrays : Advance(Array(xs, <<>>).groups, <<>>, FALSE, TRUE)
          ELSE /\ step < Len(Words[name])
               /\ Advance(Words[name][step+1].groups, <<>>, FALSE, name # "production")

Spec == Init /\ [][Next]_vars
Expected(names) ==
  IF scenario \in names THEN Tokens(mounted) = Words[scenario][step].tokens ELSE TRUE

\* @ref LLP 0442#b1
SlotContinuity ==
  /\ Expected({"keyed","returned","removal","slots","bare","mixed","empty"})
  /\ Live(mounted) \cap retired = {}
  /\ Cardinality(Live(mounted)) = Len(mounted)
  /\ Live(previous) \subseteq Live(mounted) \cup retired
\* @ref LLP 0442#b2
TypeContinuity == Expected({"types","first","lazy","fresh","memo"})
\* @ref LLP 0442#b3
ParentContinuity == Expected({"transfer","reorder","ancestor"})
\* @ref LLP 0442#b4
FragmentContinuity == Expected({"fragments","groups","refed","siblings"})
\* @ref LLP 0442#b5
ActivityContinuity ==
  /\ Expected({"activity","hidden"})
  /\ IF scenario \in {"activity","hidden"}
     THEN mounted[1].hidden = Words[scenario][step].groups[1].hidden ELSE TRUE
  /\ IF scenario \in {"activity","hidden"} /\ step > 1
     THEN Act!Lifetime(previous[1].owner.key, mounted[1].owner.key,
                       previous[1].token, mounted[1].token, retired \ Live(previous))
     ELSE TRUE
\* @ref LLP 0442#b6
PortalContinuity == Expected({"portal","hydrated"})
\* @ref LLP 0442#b7
DuplicatePolicy ==
  /\ diagnostic.duplicate = (scenario \in {"duplicate","production"})
  /\ diagnostic.warned = (scenario = "duplicate")
  /\ (diagnostic.duplicate => mounted = previous)

\* Independent array oracle. Each occupied input slot determines one output
\* rank. Check all old/new token pairs, without invoking the lookup routine.
AgreesAt(xs, j) ==
  LET rank == Cardinality({k \in 1..j : xs[k] # Hole})
      item == mounted[rank]
  IN /\ item.slot = j /\ item.key = xs[j].key /\ item.kind = xs[j].kind
     /\ \A i \in DOMAIN previous :
          (previous[i].token = item.token) =
          (previous[i].kind = xs[j].kind /\ previous[i].key = xs[j].key
           /\ (xs[j].key # Absent \/ previous[i].slot = j))

\* @ref LLP 0442#b1
ArrayAgreement ==
  IF scenario = "arrays"
  THEN LET xs == diagnostic.offered[1].children
           slots == {j \in DOMAIN xs : xs[j] # Hole}
       IN /\ Len(mounted) = Cardinality(slots)
          /\ \A j \in slots : AgreesAt(xs, j)
  ELSE TRUE
====
