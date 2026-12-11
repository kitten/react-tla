---------------------- MODULE FlightOrdinaryDateSymbol ----------------------
EXTENDS Naturals, Sequences, FiniteSets

\* Logical owners: root 0, record results 1 and 2, whole result 3.
\* Registry keys 1 (long, direct write) and 2 (short). Concrete strings
\* and ISO spelling are erased, but IDs and the ordered fields are not.
Owners == 0..3
Keys == 1..2
IDs == 0..5
D == 0
Tok(t, a, b) == <<t, a, b>>
Field(k, v) == <<k, v>>
Model(i, fields, own) == [id |-> i, fields |-> fields, own |-> own, key |-> 0]
Definition(i, k) == [id |-> i, fields |-> <<>>, own |-> <<>>, key |-> k]
Suffix(q, n) == SubSeq(q, n+1, Len(q))
Take(q, n) == SubSeq(q, 1, n)
Elems(q) == {q[i] : i \in DOMAIN q}
Root == Model(0, <<Field("0", Tok("promise", 1, 0)),
                    Field("1", Tok("promise", 2, 0)),
                    Field("2", Tok("promise", 1, 0)),
                    Field("3", Tok("promise", 3, 0))>>, <<>>)

Missing == Definition(6, 0)
Unread == [fields |-> <<>>, own |-> <<>>, ready |-> FALSE]

VARIABLES author, todo, worked, home, written, imp, reg, debt, flow, wire, cursor,
          recipes, closed, eof, demand, cells
vars == <<author, todo, worked, home, written, imp, reg, debt, flow, wire, cursor,
          recipes, closed, eof, demand, cells>>
Producer == <<todo, worked, home, written, imp, reg, debt, flow, wire, closed>>
Receiver == <<cursor, recipes, eof, demand, cells>>

Init ==
  /\ author \in [other : {"aliased", "equal", "different"}, whole : {"D", "S"}]
  /\ todo = 1..3 /\ worked = <<0>> /\ home = 0 /\ written = [k \in Keys |-> 0]
  /\ imp = <<>> /\ reg = <<Root>> /\ debt = 4 /\ flow = TRUE
  /\ wire = <<>> /\ cursor = 0 /\ recipes = [i \in IDs |-> Missing]
  /\ closed = FALSE /\ eof = FALSE /\ demand = FALSE /\ cells = [i \in Owners |-> Unread]

Epoch == IF author.other = "different" THEN D+1 ELSE D
Visits(i) == CASE i = 1 -> IF home = 0 THEN <<1, 2, 2>> ELSE <<1, 2>>
               [] i = 2 -> IF home = 0 THEN <<2, 2, 1>> ELSE <<2, 1>>
               [] OTHER -> IF author.whole = "S" THEN <<1>> ELSE <<>>

Sym(m, k) == Tok("ref", m[k], 0)
Date(e) == Tok("date", e, 0)
Own(m) == <<Field("d", Date(D)), Field("s", Sym(m, 2))>>
Result(i, h, m) ==
  LET hs == Field("h", Tok("path", h, 0))
      own == IF h = i THEN Own(m) ELSE <<>>
  IN CASE i = 1 -> Model(i, <<Field("s", Sym(m, 1)), hs,
                             Field("d", Date(D)), Field("again", Sym(m, 2))>>, own)
       [] i = 2 -> Model(i, <<Field("s", Sym(m, 2)), hs,
                             Field("d", Date(D)), Field("e", Date(Epoch)),
                             Field("again", Sym(m, 1))>>, own)
       [] OTHER -> Model(i, <<Field("", IF author.whole = "D" THEN Date(D)
                                       ELSE Sym(m, 1))>>, <<>>)

Retry(i) ==
  /\ Len(wire) >= 1 /\ i \in todo
  /\ LET walk == Visits(i)
         first == SelectSeq([j \in DOMAIN walk |-> j],
                     LAMBDA j : written[walk[j]] = 0
                       /\ \A k \in 1..(j-1) : walk[k] # walk[j])
         keys == [j \in DOMAIN first |-> walk[first[j]]]
         base == 5 - Cardinality({k \in Keys : written[k] = 0})
         m == [k \in Keys |-> IF k \in Elems(keys)
                THEN base + CHOOSE j \in DOMAIN keys : keys[j] = k
                ELSE written[k]]
         h == IF home = 0 /\ i # 3 THEN i ELSE home
     IN /\ written' = m /\ home' = h
        /\ imp' = imp \o [j \in DOMAIN keys |-> Definition(m[keys[j]], keys[j])]
        /\ reg' = Append(reg, Result(i, h, m))
        /\ debt' = debt + Len(keys)
  /\ todo' = todo \ {i} /\ worked' = Append(worked, i)
  /\ UNCHANGED <<author, flow, wire, closed, Receiver>>

Emit(a, b, stop) ==
  /\ wire' = wire \o Take(imp, a) \o Take(reg, b)
  /\ imp' = Suffix(imp, a) /\ reg' = Suffix(reg, b)
  /\ debt' = debt - a - b /\ flow' = ~stop
  /\ UNCHANGED <<author, todo, worked, home, written, closed, Receiver>>

MinOne == IF Len(reg) = 0 THEN 0 ELSE 1

Flush ==
  /\ flow /\ Len(imp) + Len(reg) > 0
  /\ \/ Emit(Len(imp), Len(reg), FALSE)
     \/ \E b \in 1..Len(reg) : Emit(Len(imp), b, TRUE)
     \/ \E a \in 1..Len(imp) : Emit(a, MinOne, TRUE)

Drain ==
  /\ ~flow /\ ~closed /\ flow' = TRUE
  /\ UNCHANGED <<author, todo, worked, home, written, imp, reg, debt, wire, closed, Receiver>>
Close ==
  /\ ~closed /\ debt = 0 /\ closed' = TRUE
  /\ UNCHANGED <<author, todo, worked, home, written, imp, reg, debt, flow, wire, Receiver>>

Receive ==
  /\ cursor < Len(wire)
  /\ LET r == wire[cursor+1] IN recipes' = [recipes EXCEPT ![r.id] = r]
  /\ cursor' = cursor+1
  /\ UNCHANGED <<author, Producer, eof, demand, cells>>

End ==
  /\ closed /\ cursor = Len(wire) /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<author, Producer, cursor, recipes, demand, cells>>
Demand ==
  /\ ~demand /\ demand' = TRUE
  /\ UNCHANGED <<author, Producer, cursor, recipes, eof, cells>>

Pending(v) == v[1] \in {"wait-symbol", "wait-path"}
Decode(i, pos, v) ==
  CASE v[1] = "date" -> Tok("Date", v[2], 10*i + pos)
    [] v[1] = "ref" ->
         IF recipes[v[2]] = Missing THEN Tok("wait-symbol", v[2], 0)
         ELSE Tok("symbol", recipes[v[2]].key, 0)
    [] v[1] = "path" ->
         IF v[2] = i THEN Tok("object", i, 0)
         ELSE IF cells[v[2]] = Unread THEN Tok("wait-path", v[2], 0)
         ELSE IF cells[v[2]].ready THEN Tok("object", v[2], 0)
         ELSE Tok("wait-path", v[2], 0)
    [] OTHER -> v
ParseFields(i, offset, fs) ==
  [j \in DOMAIN fs |-> Field(fs[j][1], Decode(i, offset+j, fs[j][2]))]
Clear(fs) == \A j \in DOMAIN fs : ~Pending(fs[j][2])
Cell(fs, h) == [fields |-> fs, own |-> h, ready |-> Clear(fs) /\ Clear(h)]
Parse(i) ==
  /\ demand /\ recipes[i] # Missing /\ cells[i] = Unread
  /\ (i = 0 \/ cells[0] # Unread)
  /\ LET r == recipes[i]
     IN cells' = [cells EXCEPT ![i] = Cell(ParseFields(i, 0, r.fields),
                                          ParseFields(i, 6, r.own))]
  /\ UNCHANGED <<author, Producer, cursor, recipes, eof, demand>>

Supply(i, v) ==
  CASE v[1] = "wait-symbol" -> Decode(i, 0, Tok("ref", v[2], 0))
    [] v[1] = "wait-path" -> Decode(i, 0, Tok("path", v[2], 0))
    [] OTHER -> v
WakeFields(i, fs) ==
  [j \in DOMAIN fs |-> Field(fs[j][1], Supply(i, fs[j][2]))]
Wake(i) ==
  /\ cells[i] # Unread /\ ~cells[i].ready
  /\ LET c == cells[i]
         d == Cell(WakeFields(i, c.fields), WakeFields(i, c.own))
     IN /\ c # d /\ cells' = [cells EXCEPT ![i] = d]
  /\ UNCHANGED <<author, Producer, cursor, recipes, eof, demand>>

Next == (\E i \in 1..3 : Retry(i)) \/ Flush \/ Drain \/ Close
        \/ Receive \/ End \/ Demand \/ (\E i \in Owners : Parse(i) \/ Wake(i))
Spec == Init /\ [][Next]_vars
FairSpec == Spec /\ WF_vars(Next)

Rows == Elems(wire \o imp \o reg)
RowIds == {r.id : r \in Rows}
Imports == {r \in Rows : r.key # 0}
SeqIds(q) == [j \in DOMAIN q |-> q[j].id]
SelectIds(q, isDef) == SeqIds(SelectSeq(q, LAMBDA r : (r.key # 0) = isDef))

\* @ref LLP 0133#b5
ProducerAccounting ==
  /\ debt = Cardinality(todo) + Len(imp) + Len(reg)
  /\ Len(wire \o imp \o reg) = Cardinality(RowIds)
  /\ RowIds = (Owners \ todo) \cup ({written[k] : k \in Keys} \ {0})
  /\ {r.key : r \in Imports} = {k \in Keys : written[k] # 0}
  /\ \A r \in Imports : r = Definition(written[r.key], r.key)
  /\ \A j \in 2..Len(SelectIds(wire \o imp, TRUE)) :
       LET q == SelectIds(wire \o imp, TRUE) IN q[j-1] < q[j]
  /\ SelectIds(wire \o reg, FALSE) = worked
  /\ closed => debt = 0
  /\ eof => closed /\ cursor = Len(wire)

SymValue(k) == Tok("symbol", k, 0)
DateValue(i, j, epoch) == Tok("Date", epoch, 10*i+j)
Expected(i) ==
  CASE i = 0 -> Root.fields
    [] i = 1 -> <<Field("s", SymValue(1)), Field("h", Tok("object", home, 0)),
                  Field("d", DateValue(1, 3, D)), Field("again", SymValue(2))>>
    [] i = 2 -> <<Field("s", SymValue(2)), Field("h", Tok("object", home, 0)),
                  Field("d", DateValue(2, 3, D)), Field("e", DateValue(2, 4, Epoch)),
                  Field("again", SymValue(1))>>
    [] OTHER -> <<Field("", IF author.whole = "D" THEN DateValue(3, 1, D)
                            ELSE SymValue(1))>>
ExpectedOwn(i) == IF home = i /\ i \in {1, 2}
  THEN <<Field("d", DateValue(i, 7, D)), Field("s", SymValue(2))>> ELSE <<>>
Part(fs, exp) ==
  /\ Len(fs) = Len(exp)
  /\ \A j \in DOMAIN fs :
      /\ fs[j][1] = exp[j][1]
      /\ Pending(fs[j][2]) \/ fs[j][2] = exp[j][2]

\* @ref LLP 0133#b5
OrderedObservation ==
  /\ \A i \in Owners : cells[i] # Unread =>
       LET c == cells[i] IN
       /\ Part(c.fields, Expected(i)) /\ Part(c.own, ExpectedOwn(i))
       /\ c.ready = (Clear(c.fields) /\ Clear(c.own))
       /\ c.ready => c.fields = Expected(i) /\ c.own = ExpectedOwn(i)
  /\ \A i \in IDs :
       LET receipt == SelectSeq(Take(wire, cursor), LAMBDA r : r.id = i)
       IN recipes[i] = IF receipt = <<>> THEN Missing ELSE Head(receipt)

Ready(i) == IF cells[i] = Unread THEN FALSE ELSE cells[i].ready

\* The owner of the shared path normalizes to H, not to its row ID.
\* @ref LLP 0133#b5
AliasObservation ==
  (Ready(1) /\ Ready(2)) =>
    LET x == cells[1].fields[2][2]
        y == cells[2].fields[2][2]
        ds == {cells[1].fields[3][2], cells[2].fields[3][2],
               cells[2].fields[4][2], cells[x[2]].own[1][2]}
    IN /\ x = y /\ Ready(x[2])
       /\ Cardinality({d[3] : d \in ds}) = 4
       /\ Ready(3) /\ author.whole = "D" =>
            cells[3].fields[1][2][3] \notin {d[3] : d \in ds}

\* @ref LLP 0133#b5
Completes == <>(eof /\ \A i \in Owners : Ready(i))

\* False assertions for positive coverage probes, not safety claims.
NoAdversarial ==
  IF Len(wire) < 3 \/ cells[1] = Unread THEN TRUE ELSE
    ~(home = 1 /\ wire[2].key = 1 /\ wire[3].id = 1
      /\ cells[1].fields[4][2][1] = "wait-symbol")
NoLate ==
  ~(eof /\ ~demand)
NoImmediateReverse ==
  ~(home = 2 /\ Ready(2) /\ Len(wire) >= 4 /\ wire[2].key = 2
    /\ wire[3].key = 1 /\ wire[4].id = 2)
=============================================================================
