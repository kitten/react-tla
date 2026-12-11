---------------------- MODULE FlightRejectingXTwoCalls ----------------------
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES targets, published, received, row, root, ended, calls, cells,
          bindings, service
vars == <<targets, published, received, row, root, ended, calls, cells,
          bindings, service>>

\* LLP 0130 B6 and LLP 0277 B1: X, root, item, E on the accepting word.
Word == <<"X", "root", "item", "E">>
Ends == <<4, 24, 28, 57>>
Entries == 1 .. Len(Word)
Limits == {Ends[i] : i \in Entries}
Total == Ends[Len(Ends)]
Start(i) == IF i = 1 THEN 0 ELSE Ends[i - 1]
Cuts == {0} \cup Limits \cup
  {Start(i) + 1 : i \in {j \in Entries : Start(j) + 1 < Ends[j]}}
ReceivedRows == Cardinality({i \in Entries : Ends[i] <= received})

Readers == 1 .. 2
Sites == 1 .. 4
Site(reader, ordinal) == 2 * (reader - 1) + ordinal
Ordinal(site) == ((site - 1) % 2) + 1
Expected == <<"item", "reason">>
Registrations == 1 .. 2
Kinds == <<"both", "fulfill", "reject", "neither", "native">>
Choices == 1 .. (Len(Kinds) * Cardinality(Sites))
TargetSite(i) == ((targets[i] - 1) \div Len(Kinds)) + 1
Kind(i) == Kinds[((targets[i] - 1) % Len(Kinds)) + 1]
At(key, storage) == storage[key]
Key(i) == bindings[TargetSite(i)]
Matches(i, value) ==
  \/ Kind(i) \in {"both", "native"}
  \/ IF value = "reason" THEN Kind(i) = "reject" ELSE Kind(i) = "fulfill"

Init ==
  /\ targets \in Choices \X Choices
  /\ targets[1] <= targets[2]
  /\ published = 0 /\ received = 0 /\ row = 0
  /\ root = "pending" /\ ended = FALSE
  /\ calls = <<0, 0>> /\ cells = <<>>
  /\ bindings = [site \in Sites |-> 0]
  /\ service = [stage |-> <<"new", "new">>, waiting |-> <<>>,
                jobs |-> <<>>, delivered |-> <<"none", "none">>]

Publish ==
  /\ published < Total
  /\ published' = Ends[Cardinality({p \in Limits : p <= published}) + 1]
  /\ UNCHANGED <<targets, received, row, root, ended, calls, cells, bindings, service>>

Offer ==
  /\ \E stop \in Cuts :
       /\ received < stop /\ stop <= published
       /\ received' = stop
  /\ UNCHANGED <<targets, published, row, root, ended, calls, cells, bindings, service>>

Grant ==
  /\ row >= 2 /\ root = "pending"
  /\ root' = "X"
  /\ UNCHANGED <<targets, published, received, row, ended, calls, cells, bindings, service>>

Call(reader) ==
  LET key == calls[reader] + 1
      site == Site(reader, key)
  IN /\ root = "X" /\ key <= 2
     /\ calls' = [calls EXCEPT ![reader] = key]
     /\ bindings' = [bindings EXCEPT ![site] = key]
     /\ cells' = IF key > Len(cells) THEN Append(cells, "pending") ELSE cells
     /\ UNCHANGED <<targets, published, received, row, root, ended, service>>

MakeCall == \E reader \in Readers : Call(reader)

\* LLP 0278 B2: unchanged passive attach, wake, and native job rules.
Notify(s, i, value) ==
  [s EXCEPT !.stage[i] = "delivered", !.delivered[i] = value]

SettleRegistration(s, i, value) ==
  IF Kind(i) = "native"
  THEN [s EXCEPT !.stage[i] = "J2", !.jobs = Append(@, <<i, "J2", value>>)]
  ELSE IF Matches(i, value)
       THEN Notify(s, i, value)
       ELSE [s EXCEPT !.stage[i] = "silent"]

Attach(s, i) ==
  LET value == At(Key(i), cells)
  IN IF value = "pending"
     THEN [s EXCEPT !.stage[i] = "waiting", !.waiting = Append(@, i)]
     ELSE SettleRegistration(s, i, value)

Register ==
  /\ \E i \in Registrations :
       /\ service.stage[i] = "new" /\ Key(i) # 0
       /\ service' = IF Kind(i) = "native"
                     THEN [service EXCEPT !.stage[i] = "J1",
                             !.jobs = Append(@, <<i, "J1", "none">>)]
                     ELSE Attach(service, i)
  /\ UNCHANGED <<targets, published, received, row, root, ended, calls, cells, bindings>>

RunJ1 ==
  /\ Len(service.jobs) > 0
  /\ LET job == Head(service.jobs)
     IN /\ job[2] = "J1"
        /\ service' = Attach([service EXCEPT !.jobs = Tail(@)], job[1])
  /\ UNCHANGED <<targets, published, received, row, root, ended, calls, cells, bindings>>

RunJ2 ==
  /\ Len(service.jobs) > 0
  /\ LET job == Head(service.jobs)
     IN /\ job[2] = "J2"
        /\ service' = Notify([service EXCEPT !.jobs = Tail(@)], job[1], job[3])
  /\ UNCHANGED <<targets, published, received, row, root, ended, calls, cells, bindings>>

\* A single logical waiting sequence preserves each matching list's order.
\* Entries without a matching callback are tracked for the silence check.
Wake(s, storage) ==
  LET woken == SelectSeq(s.waiting, LAMBDA i : At(Key(i), storage) # "pending")
      ordered == IF Len(woken) = 2 /\ Key(woken[1]) > Key(woken[2])
                 THEN <<woken[2], woken[1]>> ELSE woken
      rest == SelectSeq(s.waiting, LAMBDA i : At(Key(i), storage) = "pending")
      base == [s EXCEPT !.waiting = rest]
      first == IF Len(ordered) > 0
               THEN SettleRegistration(base, ordered[1], At(Key(ordered[1]), storage))
               ELSE base
  IN IF Len(ordered) = 2
     THEN SettleRegistration(first, ordered[2], At(Key(ordered[2]), storage))
     ELSE first


DispatchCells(entry) ==
  CASE entry = "item" -> IF Len(cells) = 0 THEN <<"item">>
                         ELSE [cells EXCEPT ![1] = "item"]
    [] entry = "E" -> <<cells[1], "reason">>
    [] OTHER -> cells

Dispatch ==
  /\ row < ReceivedRows
  /\ row' = row + 1
  /\ LET storage == DispatchCells(Word[row + 1])
     IN /\ cells' = storage
        /\ service' = Wake(service, storage)
  /\ UNCHANGED <<targets, published, received, root, ended, calls, bindings>>

EndInput ==
  /\ row = Len(Word) /\ ~ended
  /\ ended' = TRUE
  /\ UNCHANGED <<targets, published, received, row, root, calls, cells, bindings, service>>

Complete ==
  /\ ended /\ root = "X" /\ calls = <<2, 2>>
  /\ cells = Expected
  /\ service.jobs = <<>> /\ service.waiting = <<>>
  /\ \A i \in Registrations : service.stage[i] \in {"delivered", "silent"}

Next == Publish \/ Offer \/ Dispatch \/ Grant \/ EndInput \/
        MakeCall \/ Register \/ RunJ1 \/ RunJ2 \/ (Complete /\ UNCHANGED vars)
Spec ==
  /\ Init /\ [][Next]_vars
  /\ WF_vars(Publish) /\ WF_vars(Offer) /\ WF_vars(Dispatch)
  /\ WF_vars(Grant) /\ WF_vars(EndInput) /\ WF_vars(MakeCall)
  /\ WF_vars(Register) /\ WF_vars(RunJ1) /\ WF_vars(RunJ2)

\* @ref LLP 0288#b1
Framing ==
  /\ published \in {0} \cup Limits
  /\ received \in Cuts /\ received <= published
  /\ row \in 0 .. ReceivedRows
  /\ ended => row = Len(Word) /\ received = Total

\* @ref LLP 0288#b2
Retained ==
  /\ root \in {"pending", "X"}
  /\ root = "X" => row >= 2
  /\ calls \in (0 .. 2) \X (0 .. 2)
  /\ calls # <<0, 0>> => root = "X"
  /\ Len(cells) = Cardinality({k \in 1 .. 2 :
                             k <= row - 2 \/ \E r \in Readers : k <= calls[r]})
  /\ \A k \in 1 .. Len(cells) :
       cells[k] = IF row >= k + 2 THEN Expected[k] ELSE "pending"
  /\ \A r \in Readers, k \in 1 .. 2 :
       bindings[Site(r, k)] = IF k <= calls[r] THEN k ELSE 0

\* @ref LLP 0288#b3
RegistrationOutcomes ==
  \A i \in Registrations :
    LET expected == Expected[Ordinal(TargetSite(i))]
    IN IF service.stage[i] \in {"delivered", "silent"}
       THEN /\ Key(i) # 0
            /\ At(Key(i), cells) = expected
            /\ IF Matches(i, expected)
                THEN service.stage[i] = "delivered" /\ service.delivered[i] = expected
                ELSE service.stage[i] = "silent" /\ service.delivered[i] = "none"
       ELSE service.delivered[i] = "none"

\* @ref LLP 0288#b4
NormalService == <>Complete
=============================================================================
