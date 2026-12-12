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
CompleteRows(offset) == Cardinality({i \in Entries : Ends[i] <= offset})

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
                jobs |-> <<>>, delivered |-> <<"none", "none">>,
                notifications |-> <<>>]

Publish ==
  /\ published < Total
  /\ published' = Ends[Cardinality({p \in Limits : p <= published}) + 1]
  /\ UNCHANGED <<targets, received, row, root, ended, calls, cells, bindings, service>>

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
  [s EXCEPT !.stage[i] = "delivered", !.delivered[i] = value,
            !.notifications = Append(@, i)]

SettleRegistration(s, i, value) ==
  IF Kind(i) = "native"
  THEN [s EXCEPT !.stage[i] = "J2", !.jobs = Append(@, <<i, "J2", value>>)]
  ELSE IF Matches(i, value)
       THEN Notify(s, i, value)
       ELSE [s EXCEPT !.stage[i] = "silent"]

Attach(s, i, storage) ==
  LET value == At(Key(i), storage)
  IN IF value = "pending"
     THEN [s EXCEPT !.stage[i] = "waiting", !.waiting = Append(@, i)]
     ELSE SettleRegistration(s, i, value)

Register ==
  /\ \E i \in Registrations :
       /\ service.stage[i] = "new" /\ Key(i) # 0
       /\ service' = IF Kind(i) = "native"
                     THEN [service EXCEPT !.stage[i] = "J1",
                             !.jobs = Append(@, <<i, "J1", "none">>)]
                     ELSE Attach(service, i, cells)
  /\ UNCHANGED <<targets, published, received, row, root, ended, calls, cells, bindings>>

\* The checkpoint drains only this program's designated FIFO jobs.
RECURSIVE DrainJobs(_, _)
DrainJobs(s, storage) ==
  IF s.jobs = <<>> THEN s
  ELSE LET job == Head(s.jobs)
           rest == [s EXCEPT !.jobs = Tail(@)]
           next == IF job[2] = "J1"
                   THEN Attach(rest, job[1], storage)
                   ELSE Notify(rest, job[1], job[3])
       IN DrainJobs(next, storage)

HostCheckpoint ==
  /\ service.jobs # <<>>
  /\ service' = DrainJobs(service, cells)
  /\ UNCHANGED <<targets, published, received, row, root, ended, calls, cells, bindings>>

\* A single logical waiting sequence preserves each matching list's order.
\* Entries without a matching callback are tracked for the silence check.
Wake(s, storage) ==
  LET woken == SelectSeq(s.waiting, LAMBDA i : At(Key(i), storage) # "pending")
      rest == SelectSeq(s.waiting, LAMBDA i : At(Key(i), storage) = "pending")
      base == [s EXCEPT !.waiting = rest]
      first == IF Len(woken) > 0
               THEN SettleRegistration(base, woken[1], At(Key(woken[1]), storage))
               ELSE base
  IN IF Len(woken) = 2
     THEN SettleRegistration(first, woken[2], At(Key(woken[2]), storage))
     ELSE first

DispatchCells(entry, storage) ==
  CASE entry = "item" -> IF Len(storage) = 0 THEN <<"item">>
                         ELSE [storage EXCEPT ![1] = "item"]
    [] entry = "E" -> <<storage[1], "reason">>
    [] OTHER -> storage

RECURSIVE DispatchThrough(_, _, _, _)
DispatchThrough(first, last, storage, s) ==
  IF first > last THEN [cells |-> storage, service |-> s]
  ELSE LET settled == DispatchCells(Word[first], storage)
       IN DispatchThrough(first + 1, last, settled, Wake(s, settled))

Offer ==
  /\ \E stop \in Cuts :
       /\ received < stop /\ stop <= published
       /\ received' = stop
       /\ row' = CompleteRows(stop)
       /\ LET dispatched == DispatchThrough(row + 1, row', cells, service)
          IN /\ cells' = dispatched.cells
             /\ service' = dispatched.service
  /\ UNCHANGED <<targets, published, root, ended, calls, bindings>>

EndInput ==
  /\ row = Len(Word) /\ ~ended
  /\ ended' = TRUE
  /\ UNCHANGED <<targets, published, received, row, root, calls, cells, bindings, service>>

Complete ==
  /\ ended /\ root = "X" /\ calls = <<2, 2>>
  /\ cells = Expected
  /\ service.jobs = <<>> /\ service.waiting = <<>>
  /\ \A i \in Registrations : service.stage[i] \in {"delivered", "silent"}

Next == Publish \/ Offer \/ Grant \/ EndInput \/
        MakeCall \/ Register \/ HostCheckpoint \/ (Complete /\ UNCHANGED vars)
Spec ==
  /\ Init /\ [][Next]_vars
  /\ WF_vars(Publish) /\ WF_vars(Offer)
  /\ WF_vars(Grant) /\ WF_vars(EndInput) /\ WF_vars(MakeCall)
  /\ WF_vars(Register) /\ WF_vars(HostCheckpoint)

\* @ref LLP 0288#b1
Framing ==
  /\ published \in {0} \cup Limits
  /\ received \in Cuts /\ received <= published
  /\ row = CompleteRows(received)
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

\* @ref LLP 0288#b3
NativeOutsideOffer ==
  [][received' # received =>
       \A i \in Registrations :
         Kind(i) = "native" =>
           /\ service'.delivered[i] = service.delivered[i]
           /\ (service'.stage[i] = service.stage[i]
               \/ (service.stage[i] = "waiting" /\ service'.stage[i] = "J2"))]_vars

\* A checkpoint may enqueue J2 when J1 attaches to an already settled cell.
\* Those new J2 jobs follow every J2 that was already in the queue.
CheckpointOrder ==
  LET queued == SelectSeq(service.jobs, LAMBDA job : job[2] = "J2")
      runnable == SelectSeq(service.jobs, LAMBDA job :
        job[2] = "J1" /\ At(Key(job[1]), cells) # "pending")
      expected == queued \o runnable
  IN [i \in 1 .. Len(expected) |-> expected[i][1]]

\* @ref LLP 0288#b3
CheckpointFIFO ==
  [][service.jobs # <<>> /\ service'.jobs = <<>> =>
       service'.notifications = service.notifications \o CheckpointOrder]_vars

\* Witness switches are selected by the negative-control registry.
Probe == "off"

\* @ref LLP 0288#b3
ProbeExcluded ==
  Probe # "mixed-jobs" \/ ~(
    Len(service.jobs) = 2 /\ service.jobs[1][2] = "J1" /\
    service.jobs[2][2] = "J2" /\ Len(CheckpointOrder) = 2)

\* @ref LLP 0288#b3
AtomicProbeExcluded ==
  [][Probe # "atomic-item-and-error" \/ ~(
       row = 2 /\ row' = 4 /\ Len(service.waiting) = 2 /\
       service.jobs = <<>> /\ Len(service'.jobs) = 2 /\
       \A j \in 1 .. 2 : service'.jobs[j][2] = "J2")]_vars

\* @ref LLP 0288#b4
NormalService == <>Complete
=============================================================================
