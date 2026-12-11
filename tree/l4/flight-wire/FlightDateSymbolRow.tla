------------------------ MODULE FlightDateSymbolRow ------------------------
EXTENDS Naturals, FiniteSets, Sequences

Owners == 0..2
Keys == 1..2
IDs == 0..4
T(tag, a, b) == <<tag, a, b>>
D(e) == T("date", e, 0)
S(k) == T("symbol-key", k, 0)
H == T("shared", 0, 0)
P(i) == T("handle", i, 0)
Shared == <<D(0), S(2)>>
Prefix(q, n) == SubSeq(q, 1, n)
TailAfter(q, n) == SubSeq(q, n+1, Len(q))
SetOf(q) == {q[i] : i \in DOMAIN q}
Row(id, main, shared, key) == [id |-> id, main |-> main, shared |-> shared, key |-> key]
Def(id, key) == Row(id, <<>>, <<>>, key)
Missing == Def(5, 0)

VARIABLES author, todo, order, home, ids, imports, regular, debt, flow, wire,
          closed, received, eof, want, values
vars == <<author, todo, order, home, ids, imports, regular, debt, flow, wire,
          closed, received, eof, want, values>>
Writer == <<todo, order, home, ids, imports, regular, debt, flow, wire, closed>>
Reader == <<received, eof, want, values>>

Layout(i) ==
  CASE i = 0 -> <<P(1), P(2), P(1), P(2)>> \o
                (IF author.rooted THEN <<S(1), H, H, D(0)>> ELSE <<>>)
    [] i = 1 -> <<S(1), H, H, D(0), S(2)>>
    [] OTHER -> <<S(1), H, H, D(author.epoch), S(2)>>
\* The first H occurrence expands its children; later H occurrences don't.
Walk(i, owns) ==
  LET q == Layout(i)
  IN IF owns THEN Prefix(q, IF i = 0 THEN 5 ELSE 1) \o Shared \o
                  TailAfter(q, IF i = 0 THEN 5 ELSE 1)
             ELSE q
Encode(v, m, h) ==
  CASE v[1] = "symbol-key" -> T("symbol-ref", m[v[2]], 0)
    [] v = H -> T("path", h, 0)
    [] OTHER -> v

Init ==
  /\ author \in [rooted : BOOLEAN, epoch : 0..1]
  /\ todo = Owners /\ order = <<>> /\ home = 3
  /\ ids = [k \in Keys |-> 0] /\ imports = <<>> /\ regular = <<>>
  /\ debt = 3 /\ flow = TRUE /\ wire = <<>> /\ closed = FALSE
  /\ received = 0 /\ eof = FALSE /\ want = {} /\ values = [i \in Owners |-> Missing]

Retry(i) ==
  /\ i \in todo /\ (i = 0 \/ 0 \in {r.id : r \in SetOf(wire)})
  /\ LET owns == home = 3 /\ (i # 0 \/ author.rooted)
         h == IF owns THEN i ELSE home
         walk == Walk(i, owns)
         visits == SelectSeq(walk, LAMBDA v : v[1] = "symbol-key")
         first == SelectSeq([j \in DOMAIN visits |-> j],
                    LAMBDA j : ids[visits[j][2]] = 0
                      /\ \A k \in 1..(j-1) : visits[k] # visits[j])
         keys == [j \in DOMAIN first |-> visits[first[j]][2]]
         base == 2 + Cardinality({k \in Keys : ids[k] # 0})
         m == [k \in Keys |-> IF k \in SetOf(keys)
                THEN base + CHOOSE j \in DOMAIN keys : keys[j] = k ELSE ids[k]]
         q == Layout(i)
     IN /\ home' = h /\ ids' = m
        /\ imports' = imports \o [j \in DOMAIN keys |-> Def(m[keys[j]], keys[j])]
        /\ regular' = Append(regular, Row(i, [j \in DOMAIN q |-> Encode(q[j], m, h)],
                    IF owns THEN <<D(0), Encode(S(2), m, h)>> ELSE <<>>, 0))
        /\ debt' = debt + Len(keys)
  /\ todo' = todo \ {i} /\ order' = Append(order, i)
  /\ UNCHANGED <<flow, wire, closed, Reader, author>>

Emit(a, b, keep) ==
  /\ wire' = wire \o Prefix(imports, a) \o Prefix(regular, b)
  /\ imports' = TailAfter(imports, a) /\ regular' = TailAfter(regular, b)
  /\ debt' = debt - a - b /\ flow' = keep
  /\ UNCHANGED <<todo, order, home, ids, closed, Reader, author>>
Flush ==
  /\ flow /\ Len(imports) + Len(regular) > 0
  /\ \/ Emit(Len(imports), Len(regular), TRUE)
     \/ \E b \in 1..Len(regular) : Emit(Len(imports), b, FALSE)
     \/ \E a \in 1..Len(imports) : Emit(a, IF Len(regular) = 0 THEN 0 ELSE 1, FALSE)
Drain ==
  /\ ~flow /\ ~closed /\ flow' = TRUE
  /\ UNCHANGED <<todo, order, home, ids, imports, regular, debt, wire, closed, Reader, author>>
Close ==
  /\ ~closed /\ debt = 0 /\ closed' = TRUE
  /\ UNCHANGED <<todo, order, home, ids, imports, regular, debt, flow, wire, Reader, author>>

Accept ==
  /\ received < Len(wire) /\ received' = received + 1
  /\ UNCHANGED <<Writer, eof, want, values, author>>
End ==
  /\ closed /\ received = Len(wire) /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<Writer, received, want, values, author>>
Ready(i) == values[i] # Missing
Demand(p) ==
  /\ p \notin want /\ (p = 0 \/ Ready(0))
  /\ want' = want \cup {p}
  /\ UNCHANGED <<Writer, received, eof, values, author>>

Recipe(i) ==
  LET rs == SelectSeq(Prefix(wire, received), LAMBDA r : r.id = i)
  IN IF rs = <<>> THEN Missing ELSE Head(rs)
Owner(p) == IF p = 0 THEN 0 ELSE 1 + ((p-1) % 2)
Foreign(r) == {v[2] : v \in {t \in SetOf(r.main) : t[1] = "path" /\ t[2] # r.id}}
Needed(i) ==
  \/ i \in {Owner(p) : p \in want}
  \/ \E p \in want : i \in Foreign(Recipe(Owner(p)))
Available(r) ==
  /\ \A i \in Foreign(r) : Ready(i)
  /\ \A v \in SetOf(r.main \o r.shared) :
       v[1] = "symbol-ref" => Recipe(v[2]) # Missing

Decode(r, part, q) ==
  [j \in DOMAIN q |->
    LET v == q[j] IN
      CASE v[1] = "date" -> T("Date", v[2], <<r.id, part, j>>)
        [] v[1] = "symbol-ref" -> T("Symbol", Recipe(v[2]).key, 0)
        [] v[1] = "path" -> T("Object", v[2], 0)
        [] OTHER -> v]
Publish(i) ==
  /\ Needed(i) /\ ~Ready(i)
  /\ LET r == Recipe(i)
     IN /\ r # Missing /\ Available(r)
        /\ values' = [values EXCEPT ![i] = Row(i, Decode(r, 0, r.main), Decode(r, 1, r.shared), 0)]
  /\ UNCHANGED <<Writer, received, eof, want, author>>

Next == (\E i \in Owners : Retry(i) \/ Publish(i)) \/
        (\E p \in 0..4 : Demand(p)) \/ Flush \/ Drain \/ Close \/ Accept \/ End
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

AllRows == wire \o imports \o regular
Ordered(q, definition) ==
  LET s == SelectSeq(q, LAMBDA r : (r.key # 0) = definition)
  IN [j \in DOMAIN s |-> s[j].id]
\* @ref LLP 0133#b7
Accounting ==
  /\ debt = Cardinality(todo) + Len(imports) + Len(regular)
  /\ Len(AllRows) = Cardinality({r.id : r \in SetOf(AllRows)})
  /\ Ordered(wire \o regular, FALSE) = order
  /\ home = (IF author.rooted /\ Len(order) > 0 THEN 0
              ELSE IF Len(order) >= 2 THEN order[2] ELSE 3)
  /\ {r.key : r \in {x \in SetOf(AllRows) : x.key # 0}} =
       (IF home = 3 THEN {} ELSE Keys)
  /\ Ordered(wire \o imports, TRUE) =
       (IF ids[1] = 0 THEN <<>> ELSE IF ids[2] = 0 THEN <<3>> ELSE <<3, 4>>)
  /\ \A r \in SetOf(AllRows) : r.key # 0 => r.id = ids[r.key]
  /\ \A j \in DOMAIN order :
       LET r == CHOOSE x \in SetOf(AllRows) : x.id = order[j]
       IN Foreign(r) \subseteq SetOf(Prefix(order, j-1))
  /\ closed => debt = 0 /\ Len(wire) = 5
  /\ eof => closed /\ received = Len(wire)

DateAt(i, part, j, e) == T("Date", e, <<i, part, j>>)
Sym(k) == T("Symbol", k, 0)
Obj == T("Object", home, 0)
Expected(i) ==
  IF i = 0 THEN <<P(1), P(2), P(1), P(2)>> \o
                  (IF author.rooted THEN <<Sym(1), Obj, Obj, DateAt(0,0,8,0)>> ELSE <<>>)
  ELSE <<Sym(1), Obj, Obj, DateAt(i,0,4,IF i = 1 THEN 0 ELSE author.epoch), Sym(2)>>
\* @ref LLP 0133#b7
Observation ==
  \A i \in Owners : Ready(i) =>
    /\ values[i].main = Expected(i)
    /\ values[i].shared = (IF home = i THEN <<DateAt(i,1,1,0), Sym(2)>> ELSE <<>>)
    /\ author.rooted => home = 0

\* @ref LLP 0133#b7
Completes == <>(eof /\ want = 0..4 /\ \A i \in Owners : Ready(i))

NoLateRootKey == ~(author.rooted /\ received = 2 /\ want = {0}
                    /\ Recipe(0) # Missing /\ Recipe(4) = Missing)
NoForeignWait == ~(~author.rooted /\ home = 2 /\ received = 5 /\ 1 \in want
                   /\ ~Ready(2) /\ Foreign(Recipe(1)) = {2})
NoReverse == ~(~author.rooted /\ Ready(2) /\ home = 2)
NoAfterEnd == ~(eof /\ want = {})
=============================================================================
