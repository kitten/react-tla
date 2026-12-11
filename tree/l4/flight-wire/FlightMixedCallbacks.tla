----------------------- MODULE FlightMixedCallbacks -----------------------
EXTENDS Integers, Sequences, FiniteSets

CONSTANT Profiles
VARIABLES Profile, root, pos, lock, frozen, eof, selected, regs, delivered, adoption, job, reaction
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

TerminalSite == CASE Profile = "x-main" -> 3 [] Profile = "X-alt" -> 3 [] OTHER -> 2
SurplusSite == IF Profile = "X-main" THEN 6 ELSE TerminalSite+1
AdoptionSites == {1, SecondSite, TerminalSite, SurplusSite}
YieldSite(j) == Ordinal(j) = 1
Available(j, p) == IF YieldSite(j) THEN p >= YieldRow ELSE p = Len(Words[1])
TerminalPayload == CASE Profile = "x-main" -> "record-return"
                     [] Profile = "x-alt" -> "undefined"
                     [] Profile = "X-main" -> "12"
                     [] OTHER -> "13"
Result(j) ==
  IF YieldSite(j) THEN <<FALSE, Payload, TRUE>>
  ELSE IF j = TerminalSite THEN <<TRUE, TerminalPayload, TerminalPayload # "undefined">>
  ELSE <<TRUE, "undefined", selected[j] = 0>>

native == <<adoption, job, reaction>>
vars == <<Profile, root, pos, lock, frozen, eof, selected, regs, delivered, adoption, job, reaction>>
Init ==
  /\ Profile \in Profiles
  /\ root = FALSE /\ pos = [h \in Handles |-> 0] /\ lock = 0 /\ eof = FALSE
  /\ frozen = [h \in Handles |-> 0]
  /\ selected = <<>> /\ regs = 0 /\ delivered = <<>>
  /\ adoption = 0 /\ job = "idle" /\ reaction = <<>>

Root == ~root /\ root' = TRUE /\ UNCHANGED <<Profile, pos, lock, frozen, eof, selected, regs, delivered, native>>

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
  /\ job' = IF job = "waiting" /\ h = 1 /\ Available(adoption, pos'[1])
             THEN "queued" ELSE job
  /\ UNCHANGED <<Profile, root, eof, selected, regs, adoption, reaction>>

Issue ==
  /\ root /\ Len(selected) < Len(Program)
  /\ LET j == Len(selected)+1
         h == Owner(j)
         k == Ordinal(j)
     IN selected' = Append(selected, IF Closed(h) /\ k > frozen[h] THEN 0 ELSE k)
  /\ UNCHANGED <<Profile, root, pos, lock, frozen, eof, regs, delivered, native>>

Attach ==
  /\ regs < 3 /\ Len(selected) >= Site(regs+1)
  /\ regs' = regs+1
  /\ delivered' = IF Ready THEN delivered \o Burst(regs') ELSE delivered
  /\ UNCHANGED <<Profile, root, pos, lock, frozen, eof, selected, native>>

End ==
  /\ ~eof /\ \A h \in Handles : Closed(h)
  /\ eof' = TRUE /\ UNCHANGED <<Profile, root, pos, lock, frozen, selected, regs, delivered, native>>

Schedule ==
  /\ job = "idle" /\ adoption' \in AdoptionSites \cap (1..Len(selected))
  /\ job' = "scheduled"
  /\ UNCHANGED <<Profile, root, pos, lock, frozen, eof, selected, regs, delivered, reaction>>

J1 ==
  /\ job = "scheduled"
  /\ job' = IF Available(adoption, pos[1]) THEN "queued" ELSE "waiting"
  /\ UNCHANGED <<Profile, root, pos, lock, frozen, eof, selected, regs, delivered, adoption, reaction>>

J2 ==
  /\ job = "queued"
  /\ job' = "reacted"
  /\ reaction' = <<Key(adoption), Result(adoption)>>
  /\ UNCHANGED <<Profile, root, pos, lock, frozen, eof, selected, regs, delivered, adoption>>

Dispatch == \E h \in Handles : Receive(h)
Next == Root \/ Dispatch \/ Issue \/ Attach \/ End \/ Schedule \/ J1 \/ J2
Safety == Init /\ [][Next]_vars
Fair == Safety /\ WF_vars(Root) /\ WF_vars(Dispatch)
  /\ WF_vars(Issue) /\ WF_vars(Attach) /\ WF_vars(End) /\ WF_vars(Schedule) /\ WF_vars(J1) /\ WF_vars(J2)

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

\* @ref LLP 0156#b44
NativeDelivery ==
  /\ job \in {"idle", "scheduled", "waiting", "queued", "reacted"}
  /\ IF job = "idle" THEN adoption = 0
     ELSE /\ adoption \in AdoptionSites \cap (1..Len(selected))
          /\ LET ready == IF adoption \in {1, SecondSite} THEN Ready ELSE Closed(1)
             IN CASE job = "waiting" -> ~ready
                  [] job \in {"queued", "reacted"} -> ready
                  [] OTHER -> TRUE
  /\ IF job # "reacted" THEN reaction = <<>>
     ELSE LET key == IF selected[adoption] = 0 THEN <<0, adoption>> ELSE <<1, Ordinal(adoption)>>
              labels == <<"record-return", "undefined", "12", "13">>
              ret == labels[CASE Profile = "x-main" -> 1 [] Profile = "x-alt" -> 2
                               [] Profile = "X-main" -> 3 [] OTHER -> 4]
              result == CASE adoption \in {1, SecondSite} -> <<FALSE, Payload, TRUE>>
                          [] adoption = TerminalSite -> <<TRUE, ret, Profile # "x-alt">>
                          [] OTHER -> <<TRUE, "undefined", key[1] = 0>>
          IN reaction = <<key, result>>

\* @ref LLP 0156#b44
NativeService == <>(job = "reacted")

NativeWitness == "off"
\* @ref LLP 0156#b44
NativeWitnessExcluded ==
  CASE NativeWitness = "pending-peer" -> ~(Repeatable /\ adoption = SecondSite /\ job = "waiting")
  [] NativeWitness = "ready-before-j1" -> ~(adoption = 1 /\ Ready /\ job = "scheduled")
  [] NativeWitness = "terminal-queued" -> ~(adoption = TerminalSite /\ job = "queued" /\ ~eof)
  [] NativeWitness = "surplus-retained" -> ~(adoption = SurplusSite /\ job = "reacted" /\ selected[adoption] # 0)
  [] NativeWitness = "surplus-fast" -> ~(adoption = SurplusSite /\ job = "reacted" /\ selected[adoption] = 0)
  [] OTHER -> TRUE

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
