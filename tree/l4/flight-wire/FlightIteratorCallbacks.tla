----------------------- MODULE FlightIteratorCallbacks -----------------------
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS Profile, Focus
TextYieldWord == Profile \in {"text-yield-scalar", "text-yield-record", "text-yield-text"}
ReturnWord == TextYieldWord \/ Profile \in {"scalar", "record-inline", "record-long", "text"}
HasReturnDef == Profile \in {"record-long", "text", "text-yield-text"}
Items == CASE TextYieldWord -> <<"long-item", "empty">>
           [] ReturnWord -> <<"record-item">>
           [] Profile = "zero" -> <<>>
           [] Profile = "hint" -> <<"empty">>
           [] OTHER -> <<"array", "empty", "utf8">>
Terminal == Len(Items) + 1
Want == Terminal + IF Profile = "hint" THEN 1 ELSE 2
Outcome == IF Focus < Terminal THEN Items[Focus] ELSE IF ReturnWord /\ Focus = Terminal THEN Profile ELSE "done"
\* Two item dispatches (definition + item or two direct texts),
\* then optional return definition, writer U and C.
CloseAt == IF ReturnWord THEN 4 + (IF HasReturnDef THEN 1 ELSE 0) ELSE Terminal
WriteAt == IF ReturnWord
           THEN CloseAt
           ELSE IF Focus < Terminal THEN Focus ELSE Terminal
ASSUME Focus \in 1..Want /\ (ReturnWord => Focus = Terminal)

VARIABLES front, issued, eof, phase, regs, waiting, calls, grants, native, jobEOF
vars == <<front, issued, eof, phase, regs, waiting, calls, grants, native, jobEOF>>

Init ==
  /\ front = -1
  /\ issued = 0
  /\ eof = FALSE
  /\ phase = "absent"
  /\ regs = <<>>
  /\ waiting = <<>>
  /\ calls = <<>>
  /\ grants = <<>>
  /\ native = "unused"
  /\ jobEOF = FALSE

Event(id) == <<id, Outcome>>
\* The first and last direct registrations use the same function.
Grant(id) ==
  CASE id = 1 -> <<Event(1), Event(3), Event(0)>>
    [] id = 4 -> <<>>
    [] OTHER -> <<Event(id)>>

RECURSIVE Wake(_)
Wake(list) ==
  IF list = <<>> THEN <<>>
  ELSE Grant(Head(list)) \o Wake(Tail(list))

Resolve(ids) == IF 4 \in {ids[i] : i \in 1..Len(ids)}
                THEN "react" ELSE native

Root ==
  /\ front = -1
  /\ front' = 0
  /\ UNCHANGED <<issued, eof, phase, regs, waiting, calls, grants, native, jobEOF>>

Issue ==
  /\ front >= 0
  /\ issued < Want
  /\ issued' = issued + 1
  /\ phase' = IF issued' # Focus THEN phase
               ELSE IF front < WriteAt THEN "pending"
               ELSE IF Focus > Terminal \/ Outcome \in {"empty", "utf8"}
                    THEN "ready" ELSE "recipe"
  /\ UNCHANGED <<front, eof, regs, waiting, calls, grants, native, jobEOF>>

Fill ==
  /\ front \in 0..(CloseAt - 1)
  /\ front' = front + 1
  /\ IF front' = WriteAt /\ phase = "pending"
        THEN /\ phase' = IF waiting # <<>> \/ Outcome \in {"empty", "utf8"}
                         THEN "ready" ELSE "recipe"
             /\ waiting' = <<>>
             /\ calls' = calls \o Wake(waiting)
             /\ grants' = grants \o waiting
             /\ native' = Resolve(waiting)
        ELSE UNCHANGED <<phase, waiting, calls, grants, native, jobEOF>>
  /\ UNCHANGED <<issued, eof, regs, jobEOF>>

Attach(id) ==
  /\ issued >= Focus
  /\ regs' = Append(regs, id)
  /\ IF phase = "pending"
        THEN /\ waiting' = Append(waiting, id)
             /\ UNCHANGED <<calls, grants>>
             /\ native' = IF id = 4 THEN "waiting" ELSE native
             /\ phase' = phase
        ELSE /\ calls' = calls \o Grant(id)
             /\ grants' = Append(grants, id)
             /\ native' = IF id = 4 THEN "react" ELSE native
             /\ phase' = "ready"
             /\ UNCHANGED waiting
  /\ UNCHANGED <<front, issued, eof, jobEOF>>

First == 1 \notin {regs[i] : i \in 1..Len(regs)} /\ Attach(1)
Marker == 1 \in {regs[i] : i \in 1..Len(regs)}
          /\ 6 \notin {regs[i] : i \in 1..Len(regs)} /\ Attach(6)
Second == 6 \in {regs[i] : i \in 1..Len(regs)}
          /\ 2 \notin {regs[i] : i \in 1..Len(regs)} /\ Attach(2)

Subscribe ==
  /\ issued >= Focus
  /\ native = "unused"
  /\ native' = "assimilate"
  /\ UNCHANGED <<front, issued, eof, phase, regs, waiting, calls, grants, jobEOF>>
Assimilate == native = "assimilate" /\ Attach(4)
Reaction ==
  /\ native = "react"
  /\ native' = "done"
  /\ jobEOF' = eof
  /\ calls' = Append(calls, Event(5))
  /\ UNCHANGED <<front, issued, eof, phase, regs, waiting, grants>>

End ==
  /\ front = CloseAt
  /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<front, issued, phase, regs, waiting, calls, grants, native, jobEOF>>

Next == Root \/ Issue \/ Fill \/ First \/ Marker \/ Second
        \/ Subscribe \/ Assimilate \/ Reaction \/ End
Spec == Init /\ [][Next]_vars
Fair == Spec /\ WF_vars(Root) /\ WF_vars(Issue) /\ WF_vars(Fill)
        /\ WF_vars(First) /\ WF_vars(Marker) /\ WF_vars(Second) /\ WF_vars(Subscribe)
        /\ WF_vars(Assimilate) /\ WF_vars(Reaction) /\ WF_vars(End)

Direct == SelectSeq(calls, LAMBDA e : e[1] \in {1, 2, 6})
Ids == {calls[i][1] : i \in 1..Len(calls)}

\* @ref LLP 0126#b13 @invariant INV-FLIGHTITERATORCALLBACKS
Delivery ==
  /\ phase = "ready" => front >= WriteAt /\ issued >= Focus
  /\ IF phase = "ready"
        THEN /\ grants = regs
             /\ waiting = <<>>
        ELSE /\ calls = <<>> /\ grants = <<>> /\ waiting = regs
  /\ LET direct == SelectSeq(grants, LAMBDA id : id \in {1, 2, 6})
     IN Direct = [i \in 1..Len(direct) |-> Event(direct[i])]
  /\ \A i \in 1..Len(calls) : calls[i][2] = Outcome

\* @ref LLP 0126#b13
Order ==
  /\ \A i \in 1..Len(calls) :
        calls[i][1] = 1 => /\ i + 2 <= Len(calls)
                            /\ calls[i+1] = Event(3)
                            /\ calls[i+2] = Event(0)
  /\ ((3 \in Ids) = (1 \in Ids)) /\ ((0 \in Ids) = (1 \in Ids))
  /\ Cardinality(Ids) = Len(calls)
  /\ (5 \in Ids) = (native = "done")
  /\ (5 \in Ids => 4 \in {grants[i] : i \in 1..Len(grants)})

\* @ref LLP 0126#b13
OwedCallbacks == <>(native = "done" /\ {0, 1, 2, 3, 5, 6} = Ids)

NoPendingList == ~(phase = "pending" /\ regs = <<1, 6, 2>>)
NoUnattachedWrite == ~(phase = "recipe" /\ issued >= Focus /\ regs = <<>>)
NoJobAfterEOF == ~jobEOF
NoNativeBetween == ~(calls = <<Event(1), Event(3), Event(0), Event(5), Event(6), Event(2)>>)
=============================================================================
