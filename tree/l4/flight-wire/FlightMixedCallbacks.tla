----------------------- MODULE FlightMixedCallbacks -----------------------
EXTENDS Integers, Sequences, FiniteSets

CONSTANT Profiles
VARIABLES Profile, root, pos, lock, frozen, eof, selected, regs, delivered
Repeatable == Profile \in {"X-main", "X-alt"}
Words ==
  IF Profile = "x-main" THEN <<<<"def", "Y", "T", "def", "writer", "C">>, <<"T", "writer", "C">>>>
  ELSE IF Profile = "x-alt" THEN <<<<"def", "Y", "C">>, <<"def", "writer", "C">>, <<"T", "C">>>>
  ELSE IF Profile = "X-main" THEN <<<<"Y", "writer", "C">>, <<"Y", "writer", "C">>>>
  ELSE <<<<"Y", "Y", "writer", "C">>, <<"C">>>>
Readers ==
  IF Profile = "x-alt" THEN <<1,2,3>>
  ELSE IF Profile = "X-main" THEN <<1,1,1,2>>
  ELSE IF Profile = "X-alt" THEN <<1,1,2>>
  ELSE <<1,2>>
Program ==
  IF Profile = "x-main" THEN <<1,1,1,1,2,2,2>>
  ELSE IF Profile = "x-alt" THEN <<1,1,1,2,2,3,3>>
  ELSE IF Profile = "X-main" THEN <<1,1,1,2,2,2,3,4,4,4>>
  ELSE <<1,1,1,1,2,3,3>>
Handles == 1..Len(Words)
Ordinal(j) == Cardinality({i \in 1..j : Program[i] = Program[j]})
Owner(j) == Readers[Program[j]]
SecondSite == IF Profile = "X-main" THEN 4 ELSE IF Profile = "X-alt" THEN 5 ELSE 1
Site(id) == IF id = 2 THEN SecondSite ELSE 1
Payload == IF Repeatable THEN "11" ELSE "record-A"
YieldRow == IF Repeatable THEN 1 ELSE 2

vars == <<Profile, root, pos, lock, frozen, eof, selected, regs, delivered>>
Init ==
  /\ Profile \in Profiles
  /\ root = FALSE /\ pos = [h \in Handles |-> 0] /\ lock = 0 /\ eof = FALSE
  /\ frozen = [h \in Handles |-> 0]
  /\ selected = <<>> /\ regs = 0 /\ delivered = <<>>

Root == ~root /\ root' = TRUE /\ UNCHANGED <<Profile, pos, lock, frozen, eof, selected, regs, delivered>>

Closed(h) == pos[h] = Len(Words[h])
Writes(h) == Cardinality({i \in 1..pos[h] : Words[h][i] \in {"Y", "T", "C"}})
BufferLength(h) ==
  LET counts == {selected[i] : i \in {j \in 1..Len(selected) : Owner(j) = h}} \cup {Writes(h)}
  IN CHOOSE n \in counts : \A k \in counts : n >= k
Key(j) == IF selected[j] = 0 THEN <<0, j>> ELSE <<Owner(j), selected[j]>>
Ready == pos[1] >= YieldRow
Event(id) == <<id, Key(Site(id)), Payload>>
Burst(id) == IF id = 1 THEN <<Event(1), Event(0), Event(4)>> ELSE <<Event(id)>>
Wake == IF regs = 0 THEN <<>> ELSE IF regs = 1 THEN Burst(1)
        ELSE IF regs = 2 THEN Burst(1) \o Burst(2)
        ELSE Burst(1) \o Burst(2) \o Burst(3)

Receive(h) ==
  /\ root /\ ~Closed(h) /\ lock \in {0,h}
  /\ pos' = [pos EXCEPT ![h] = @ + 1]
  /\ lock' = IF Words[h][pos'[h]] \in {"def","writer"} THEN h ELSE 0
  /\ frozen' = IF pos'[h] = Len(Words[h])
                THEN [frozen EXCEPT ![h] = IF BufferLength(h) > Writes(h) THEN BufferLength(h) ELSE Writes(h)+1]
                ELSE frozen
  /\ delivered' = IF h = 1 /\ pos'[1] = YieldRow THEN Wake ELSE delivered
  /\ UNCHANGED <<Profile, root, eof, selected, regs>>

Issue ==
  /\ root /\ Len(selected) < Len(Program)
  /\ LET j == Len(selected)+1
         h == Owner(j)
         k == Ordinal(j)
     IN selected' = Append(selected, IF Closed(h) /\ k > frozen[h] THEN 0 ELSE k)
  /\ UNCHANGED <<Profile, root, pos, lock, frozen, eof, regs, delivered>>

Attach ==
  /\ regs < 3 /\ Len(selected) >= Site(regs+1)
  /\ regs' = regs+1
  /\ delivered' = IF Ready THEN delivered \o Burst(regs') ELSE delivered
  /\ UNCHANGED <<Profile, root, pos, lock, frozen, eof, selected>>

End ==
  /\ ~eof /\ \A h \in Handles : Closed(h)
  /\ eof' = TRUE /\ UNCHANGED <<Profile, root, pos, lock, frozen, selected, regs, delivered>>

Dispatch == \E h \in Handles : Receive(h)
Next == Root \/ Dispatch \/ Issue \/ Attach \/ End
Safety == Init /\ [][Next]_vars
Fair == Safety /\ WF_vars(Root) /\ WF_vars(Dispatch)
  /\ WF_vars(Issue) /\ WF_vars(Attach) /\ WF_vars(End)

\* @ref LLP 0156#b42
Selection ==
  /\ \A h \in Handles : Closed(h) => BufferLength(h) = frozen[h]
  /\ \A j \in 1..Len(selected) :
       LET h == Owner(j)
           k == Ordinal(j)
       IN IF Closed(h) /\ k > frozen[h] THEN Key(j) = <<0,j>>
          ELSE Key(j) = <<h,k>>
  /\ \A j,i \in 1..Len(selected) :
       (Key(j) = Key(i)) <=>
       (j = i \/ (selected[j] # 0 /\ selected[i] # 0 /\ Owner(j) = Owner(i) /\ Ordinal(j) = Ordinal(i)))

\* @ref LLP 0156#b42
Delivery ==
  IF ~Ready \/ regs = 0 THEN delivered = <<>>
  ELSE LET order == SubSeq(<<1,0,4,2,3>>,1,regs+2)
       IN delivered = [i \in 1..Len(order) |-> <<order[i], <<1,1>>, Payload>>]

\* @ref LLP 0156#b42
Completed == <>(eof /\ Len(selected) = Len(Program) /\ Len(delivered) = 5)

Witness == "off"
\* @ref LLP 0156#b42
WitnessExcluded ==
  CASE Witness = "pending" -> ~(~Ready /\ regs = 3)
  [] Witness = "late" -> ~(eof /\ Len(selected) = 0)
  [] Witness = "split" -> ~(Ready /\ regs = 1 /\ Len(delivered) = 3)
  [] Witness = "sibling-close" -> ~(Closed(2) /\ ~Ready /\ regs = 1)
  [] Witness = "reserved" -> ~(Closed(1) /\ \E j \in 1..Len(selected) :
                                  Owner(j) = 1 /\ selected[j] > Writes(1))
  [] Witness = "fast" -> ~(\E j \in 1..Len(selected) : Owner(j) = 1 /\ selected[j] = 0)
  [] Witness = "shared-surplus" -> ~(Profile = "X-main" /\ Closed(1) /\ Len(selected) >= 6 /\ Key(3) = Key(6))
  [] OTHER -> TRUE
=============================================================================
