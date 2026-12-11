----------------------- MODULE FlightOrdinaryProfiles -----------------------
EXTENDS Naturals, Sequences, FiniteSets

Profiles == {"B4", "BareDates", "BareSymbols", "DateRoot", "SymbolRoot", "DenseRoot", "SentinelRoot"}
Pair(p) == p \in {"B4", "BareDates", "BareSymbols"}
Tasks(p) == IF Pair(p) THEN {1, 2} ELSE {}
Owners(p) == Tasks(p) \cup {0}
T(k, v) == <<k, v>>
D(e) == T("date", e)
S(k) == T("key", k)
P(i) == T("handle", i)
H == T("shared", 0)
Sentinel == T("sentinel", 0)
Root(p) ==
  CASE Pair(p) -> <<P(1), P(2), P(1), P(2)>>
    [] p = "DateRoot" -> <<D(0)>>
    [] p = "SymbolRoot" -> <<S(1)>>
    [] p = "SentinelRoot" -> <<Sentinel>>
    [] OTHER -> <<D(0), S(1), D(1), S(1), Sentinel>>
Source(p, i) ==
  CASE i = 0 -> Root(p)
    [] p = "B4" -> IF i = 1 THEN <<H, D(0), S(1)>> ELSE <<H, D(0), D(0), S(2), S(1)>>
    [] p = "BareDates" -> <<D(0)>>
    [] OTHER -> <<S(1)>>
Labels(p, i) ==
  CASE p = "B4" /\ i = 1 -> <<"h", "d", "s">>
    [] p = "B4" /\ i = 2 -> <<"h", "d", "e", "t", "s">>
    [] i = 0 /\ Pair(p) -> <<"0","1","2","3">>
    [] p = "DenseRoot" -> <<"0","1","2","3","4">>
    [] OTHER -> <<"">>
Keys(p, i) ==
  SelectSeq(Source(p, i), LAMBDA t : t[1] = "key")
Row(i, k, fields) == [id |-> i, key |-> k, fields |-> fields]
Ids(q) == [j \in DOMAIN q |-> q[j].id]
Elems(q) == {q[j] : j \in DOMAIN q}

VARIABLES profile, todo, order, home, registry, imp, regular, wire, debt,
          closed, cursor, eof, demand, seen
vars == <<profile, todo, order, home, registry, imp, regular, wire, debt,
          closed, cursor, eof, demand, seen>>
Producer == <<todo, order, home, registry, imp, regular, wire, debt, closed>>
Client == <<cursor, eof, demand, seen>>
Sites(p) == IF Pair(p) THEN 0..4 ELSE {0}
Owner(site) == CASE site = 0 -> 0 [] site \in {1, 3} -> 1 [] OTHER -> 2

Init ==
  /\ profile \in Profiles /\ todo = Owners(profile) /\ order = <<>>
  /\ home = 0 /\ registry = [k \in 1..2 |-> 0]
  /\ imp = <<>> /\ regular = <<>> /\ wire = <<>>
  /\ debt = Cardinality(todo) /\ closed = FALSE
  /\ cursor = 0 /\ eof = FALSE /\ demand = {}
  /\ seen = [site \in Sites(profile) |-> <<>>]

Encode(t, i, h, m) ==
  CASE t[1] = "key" -> T("ref", m[t[2]])
    [] t = H -> IF i = h THEN T("inline", 0) ELSE T("path", h)
    [] OTHER -> t
Retry(i) ==
  /\ i \in todo /\ (i = 0 \/ Len(wire) > 0)
  /\ LET walk == Keys(profile, i)
         first == SelectSeq([j \in DOMAIN walk |-> j],
           LAMBDA j : registry[walk[j][2]] = 0 /\ \A l \in 1..(j-1) : walk[l] # walk[j])
         keys == [j \in DOMAIN first |-> walk[first[j]][2]]
         base == Cardinality(Owners(profile)) - 1 + Cardinality({k \in 1..2 : registry[k] # 0})
         m == [k \in 1..2 |-> IF k \in Elems(keys)
               THEN base + CHOOSE j \in DOMAIN keys : keys[j] = k ELSE registry[k]]
         h == IF profile = "B4" /\ home = 0 /\ i # 0 THEN i ELSE home
         ts == Source(profile, i)
     IN /\ registry' = m /\ home' = h
        /\ imp' = imp \o [j \in DOMAIN keys |-> Row(m[keys[j]], keys[j], <<>>)]
        /\ regular' = Append(regular, Row(i, 0,
                [j \in DOMAIN ts |-> <<Labels(profile, i)[j], Encode(ts[j], i, h, m)>>]))
        /\ debt' = debt + Len(keys)
  /\ todo' = todo \ {i} /\ order' = Append(order, i)
  /\ UNCHANGED <<profile, wire, closed, Client>>

Flush ==
  /\ Len(imp) + Len(regular) > 0
  /\ wire' = wire \o imp \o regular /\ imp' = <<>> /\ regular' = <<>>
  /\ debt' = debt - Len(imp) - Len(regular)
  /\ UNCHANGED <<profile, todo, order, home, registry, closed, Client>>
Close ==
  /\ ~closed /\ debt = 0 /\ closed' = TRUE
  /\ UNCHANGED <<profile, todo, order, home, registry, imp, regular, wire, debt, Client>>
Receive ==
  /\ cursor < Len(wire) /\ cursor' = cursor + 1
  /\ UNCHANGED <<profile, Producer, eof, demand, seen>>
End ==
  /\ closed /\ cursor = Len(wire) /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<profile, Producer, cursor, demand, seen>>
Demand(site) ==
  /\ site \in Sites(profile) \ demand /\ (site = 0 \/ seen[0] # <<>>)
  /\ demand' = demand \cup {site}
  /\ UNCHANGED <<profile, Producer, cursor, eof, seen>>

Received == Elems(SubSeq(wire, 1, cursor))
Has(i) == i \in {r.id : r \in Received}
Recipe(i) == CHOOSE r \in Received : r.id = i
Ready(r) ==
  \A j \in DOMAIN r.fields :
    LET v == r.fields[j][2]
    IN CASE v[1] = "ref" -> Has(v[2])
         [] v[1] = "path" -> IF Has(v[2])
              THEN \A l \in DOMAIN Recipe(v[2]).fields :
                   LET t == Recipe(v[2]).fields[l][2] IN t[1] # "ref" \/ Has(t[2])
              ELSE FALSE
         [] OTHER -> TRUE
DateValue(e, i, j) == <<"Date", e, i, j>>
SharedValue(i, j, e) == <<"H", DateValue(e, i, j)>>
Decode(r, j) ==
  LET t == r.fields[j][2]
  IN CASE t[1] = "date" -> DateValue(t[2], r.id, j)
       [] t[1] = "ref" -> S(Recipe(t[2]).key)
       [] t[1] = "inline" -> SharedValue(r.id, j, t[2])
       [] t[1] = "path" ->
            LET host == Recipe(t[2])
                k == CHOOSE l \in DOMAIN host.fields : host.fields[l][2][1] = "inline"
            IN SharedValue(host.id, k, host.fields[k][2][2])
       [] OTHER -> t
Publish(site) ==
  /\ site \in demand /\ seen[site] = <<>> /\ Has(Owner(site))
  /\ LET r == Recipe(Owner(site))
     IN /\ Ready(r)
        /\ seen' = [seen EXCEPT ![site] =
              [j \in DOMAIN r.fields |-> <<r.fields[j][1], Decode(r, j)>>]]
  /\ UNCHANGED <<profile, Producer, cursor, eof, demand>>
Next == (\E i \in 0..2 : Retry(i)) \/ Flush \/ Close \/ Receive \/ End
        \/ (\E site \in Sites(profile) : Demand(site) \/ Publish(site))
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

FinalWords(p) ==
  CASE p = "B4" -> {<<0, 3, 4, 1, 2>>, <<0, 3, 1, 4, 2>>, <<0, 3, 4, 2, 1>>}
    [] p = "BareDates" -> {<<0, 1, 2>>, <<0, 2, 1>>}
    [] p = "BareSymbols" -> {<<0, 3, 1, 2>>, <<0, 3, 2, 1>>}
    [] p \in {"SymbolRoot", "DenseRoot"} -> {<<1, 0>>}
    [] OTHER -> {<<0>>}

\* @ref LLP 0133#b6
Accounting ==
  LET rows == wire \o imp \o regular
      imports == SelectSeq(wire \o imp, LAMBDA r : r.key # 0)
  IN /\ Len(rows) = Cardinality(Elems(Ids(rows)))
     /\ debt = Cardinality(todo) + Len(imp) + Len(regular)
     /\ Ids(SelectSeq(wire \o regular, LAMBDA r : r.key = 0)) = order
     /\ Elems(Ids(rows)) = (Owners(profile) \ todo) \cup ({registry[k] : k \in 1..2} \ {0})
     /\ \A j \in DOMAIN imports :
          /\ imports[j].id = Cardinality(Owners(profile)) - 1 + j
          /\ imports[j].id = registry[imports[j].key]
     /\ closed => debt = 0 /\ Ids(wire) \in FinalWords(profile)

\* @ref LLP 0133#b6
Observation ==
  \A site \in Sites(profile) :
    LET a == seen[site]
        i == Owner(site)
        src == Source(profile, i)
    IN a # <<>> =>
       /\ Len(a) = Len(src)
       /\ \A j \in DOMAIN src :
            /\ a[j][1] = Labels(profile, i)[j]
            /\ a[j][2] = CASE src[j] = H -> SharedValue(order[2], 1, 0)
                        [] src[j][1] = "date" -> <<"Date", src[j][2], i, j>>
                        [] OTHER -> src[j]

\* @ref LLP 0133#b6
Completes == <>(eof /\ \A site \in Sites(profile) : seen[site] # <<>>)

NoSeparatePFlush == ~(profile = "B4" /\ closed /\ Ids(wire) = <<0, 3, 1, 4, 2>>)
NoReverse == ~(profile = "B4" /\ home = 2 /\ seen[4] # <<>>)
NoPostEOF == ~(eof /\ demand = {})
NoPreEOFResult == ~(~eof /\ profile = "BareSymbols" /\ seen[3] # <<>>)
=============================================================================
