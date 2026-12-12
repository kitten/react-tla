--------------------- MODULE FlightRejectingXCallbacks ----------------------
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES profile, targets, row, ended, calls, cursor, cells, bindings, service
vars == <<profile, targets, row, ended, calls, cursor, cells, bindings, service>>

Words ==
  [early  |-> <<"item", "E">>,
   late   |-> <<"item", "E">>,
   prompt |-> <<"string", "null", "E">>,
   owed   |-> <<"string", "E", "null">>]
Word == Words[profile]
Limits == IF profile \in {"early", "late"} THEN <<3, 2>> ELSE <<2, 1>>
Sites == 1 .. (Limits[1] + Limits[2])
Site(reader) == calls[reader] + 1 + (IF reader = 1 THEN 0 ELSE Limits[1])
Registrations == 1 .. 2
Kinds == <<"both", "fulfill", "reject", "neither", "native">>
Choices == 1 .. (Len(Kinds) * Cardinality(Sites))
TargetSite(i) == (targets[i] - 1) \div Len(Kinds) + 1
Kind(i) == Kinds[((targets[i] - 1) % Len(Kinds)) + 1]

\* Keys 1 through 3 are shared storage positions. Fresh keys encode sites.
At(key, storage) == IF key > 3 THEN "done" ELSE storage[key]
Key(i) == bindings[TargetSite(i)]
Matches(i, value) ==
  \/ Kind(i) \in {"both", "native"}
  \/ IF value = "reason" THEN Kind(i) = "reject" ELSE Kind(i) = "fulfill"

Init ==
  /\ profile \in DOMAIN Words
  \* Canonicalize the pair of assignments. Both orders of service remain.
  /\ targets \in Choices \X Choices
  /\ targets[1] <= targets[2]
  /\ row = 0 /\ ended = FALSE
  /\ calls = <<0, 0>> /\ cursor = <<0, 0>>
  /\ cells = <<>>
  /\ bindings = [site \in Sites |-> 0]
  /\ service = [stage |-> <<"new", "new">>, waiting |-> <<>>,
                jobs |-> <<>>, delivered |-> <<"none", "none">>]

Closed == \E n \in 1 .. row : Word[n] = "E"
Call(reader) ==
  LET key == cursor[reader] + 1
      fresh == Closed /\ key > Len(cells)
      site == Site(reader)
  IN /\ calls[reader] < Limits[reader]
     /\ CASE profile = "early" -> IF reader = 1 THEN row = 0 ELSE Closed
          [] profile = "late"  -> row = Len(Word)
          [] OTHER -> ended
     /\ calls' = [calls EXCEPT ![reader] = @ + 1]
     /\ bindings' = [bindings EXCEPT ![site] = IF fresh THEN 3 + site ELSE key]
     /\ cursor' = IF fresh THEN cursor ELSE [cursor EXCEPT ![reader] = key]
     /\ cells' = IF ~fresh /\ key > Len(cells) THEN Append(cells, "pending") ELSE cells
     /\ UNCHANGED <<profile, targets, row, ended, service>>
MakeCall == \E reader \in 1 .. 2 : Call(reader)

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
  /\ UNCHANGED <<profile, targets, row, ended, calls, cursor, cells, bindings>>

RunJ1 ==
  /\ Len(service.jobs) > 0
  /\ LET job == Head(service.jobs)
     IN /\ job[2] = "J1"
        /\ service' = Attach([service EXCEPT !.jobs = Tail(@)], job[1])
  /\ UNCHANGED <<profile, targets, row, ended, calls, cursor, cells, bindings>>

RunJ2 ==
  /\ Len(service.jobs) > 0
  /\ LET job == Head(service.jobs)
     IN /\ job[2] = "J2"
        /\ service' = Notify([service EXCEPT !.jobs = Tail(@)], job[1], job[3])
  /\ UNCHANGED <<profile, targets, row, ended, calls, cursor, cells, bindings>>

Write(storage, key, value) ==
  IF key > Len(storage) THEN Append(storage, value)
  ELSE [storage EXCEPT ![key] = value]

DispatchCells ==
  LET entry == Word[row + 1]
      key == IF Closed THEN Len(cells) + 1 ELSE row + 1
  IN IF entry = "E"
     THEN [n \in 1 .. (IF Len(cells) >= key THEN Len(cells) ELSE key) |->
             IF n < key THEN cells[n] ELSE "reason"]
     ELSE Write(cells, key, entry)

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

Dispatch ==
  /\ row < Len(Word)
  /\ (profile = "early" /\ row = 0) => calls[1] = 3
  /\ row' = row + 1
  /\ cells' = DispatchCells
  /\ service' = Wake(service, DispatchCells)
  /\ UNCHANGED <<profile, targets, ended, calls, cursor, bindings>>

EndInput ==
  /\ row = Len(Word) /\ ~ended
  /\ ended' = TRUE
  /\ UNCHANGED <<profile, targets, row, calls, cursor, cells, bindings, service>>

Next == MakeCall \/ Register \/ RunJ1 \/ RunJ2 \/ Dispatch \/ EndInput
Spec ==
  /\ Init /\ [][Next]_vars
  /\ WF_vars(MakeCall) /\ WF_vars(Register)
  /\ WF_vars(RunJ1) /\ WF_vars(RunJ2)
  /\ WF_vars(Dispatch) /\ WF_vars(EndInput)

ExpectedCells ==
  [early |-> <<"item", "reason", "reason">>, late |-> <<"item", "reason">>,
   prompt |-> <<"string", "null", "reason">>, owed |-> <<"string", "reason", "null">>]
ExpectedBindings ==
  [early |-> <<1, 2, 3, 1, 2>>, late |-> <<1, 2, 6, 1, 2>>,
   prompt |-> <<1, 2, 1>>, owed |-> <<1, 2, 1>>]
ExpectedAt(site) == At(ExpectedBindings[profile][site], ExpectedCells[profile])

\* @ref LLP 0278#b1
SiteOutcomes ==
  /\ row = Len(Word) => cells = ExpectedCells[profile]
  /\ \A site \in Sites :
       IF bindings[site] = 0 THEN TRUE
       ELSE /\ bindings[site] = ExpectedBindings[profile][site]
            /\ At(bindings[site], cells) \in {"pending", ExpectedAt(site)}

\* @ref LLP 0278#b2
RegistrationOutcomes ==
  \A i \in Registrations :
     LET expected == ExpectedAt(TargetSite(i))
     IN IF service.stage[i] \in {"delivered", "silent"}
        THEN /\ Key(i) # 0
             /\ At(Key(i), cells) = expected
             /\ IF Matches(i, expected)
                 THEN service.stage[i] = "delivered" /\ service.delivered[i] = expected
                 ELSE service.stage[i] = "silent" /\ service.delivered[i] = "none"
        ELSE service.delivered[i] = "none"

Complete ==
  /\ ended /\ calls = Limits
  /\ service.jobs = <<>> /\ service.waiting = <<>>
  /\ \A i \in Registrations : service.stage[i] \in {"delivered", "silent"}

\* @ref LLP 0278#b3
NormalService == <>Complete
ErrorPair ==
  /\ row < Len(Word)
  /\ Word[row + 1] = "E"
  /\ Len(service.waiting) = 2
  /\ \A i \in Registrations : Kind(i) = "native"
  /\ {Key(1), Key(2)} = {2, 3}

ErrorWakeStep ==
  (ErrorPair /\ row' = row + 1) =>
    LET first == IF Key(1) = 2 THEN 1 ELSE 2
    IN service.jobs' = service.jobs \o
      <<<<first, "J2", "reason">>, <<3 - first, "J2", "reason">>>>

\* @ref LLP 0278#b2
ErrorWakeOrder == [][ErrorWakeStep]_vars

ProbeErrorPair == FALSE

\* @ref LLP 0278#b2
ExcludeErrorPair == ~(ProbeErrorPair /\ ErrorPair)
=============================================================================
