----------------------- MODULE FlightIteratorCallbacks -----------------------
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS Profile, Focus
RootBlobWord == Profile = "root-blob-two"
TextYieldWord == Profile \in {"text-yield-scalar", "text-yield-record", "text-yield-text"}
RecordYieldWord == Profile \in {"one-record", "adjacent-records", "record-text"}
LongFieldsWord == Profile \in {"long-fields-one", "long-fields-distinct", "long-fields-equal"}
BlobWord == Profile \in {"blob-1-early", "blob-1-yu", "blob-1-uy",
                         "blob-2-early", "blob-2-yu", "blob-2-uy"}
BlobDefs == IF Profile \in {"blob-1-early", "blob-1-yu", "blob-1-uy"} THEN 1 ELSE 2
BlobBlock(b) == [i \in 1..(BlobDefs + 1) |-> <<b, i>>]
BlobRows ==
  LET y == <<"Y", 0>>
      r == <<<<"U", 0>>, <<"close", 0>>>>
      yb == BlobBlock("Y")
      ub == BlobBlock("U")
  IN CASE Profile \in {"blob-1-early", "blob-2-early"} -> <<y>> \o yb \o r \o ub
       [] Profile \in {"blob-1-yu", "blob-2-yu"} -> <<y>> \o r \o yb \o ub
       [] OTHER -> <<y>> \o r \o ub \o yb
BlobOwner == IF Focus = 1 THEN "Y" ELSE "U"
BlobAt(row) == CHOOSE i \in 1..Len(BlobRows) : BlobRows[i] = row
BlobWriteAt == IF Focus = 1 THEN 1 ELSE BlobAt(<<"close", 0>>)
ModelAt == IF BlobWord THEN BlobAt(<<BlobOwner, BlobDefs + 1>>) ELSE 0
CanInitialize(n) == n >= ModelAt
TwoFields == LongFieldsWord /\ Profile # "long-fields-one"
ReturnWord == TextYieldWord \/ LongFieldsWord \/ Profile \in {"scalar", "record-inline", "record-long", "text"}
HasReturnDef == Profile \in {"record-long", "text", "text-yield-text"}
Items == CASE RootBlobWord -> <<"n=0", "n=1">>
           [] BlobWord -> <<"Y">>
           [] TextYieldWord -> <<"long-item", "empty">>
           [] LongFieldsWord -> <<"item">>
           [] Profile = "one-record" -> <<"record-item">>
           [] Profile = "adjacent-records" -> <<"record-first", "record-second">>
           [] Profile = "record-text" -> <<"record-item", "utf8">>
           [] ReturnWord -> <<"record-item">>
           [] Profile = "zero" -> <<>>
           [] Profile = "hint" -> <<"empty">>
           [] OTHER -> <<"array", "empty", "utf8">>
Terminal == Len(Items) + 1
Want == IF RootBlobWord THEN 2 ELSE IF RecordYieldWord \/ BlobWord THEN 4 ELSE Terminal + IF Profile = "hint" \/ LongFieldsWord THEN 1 ELSE 2
\* Regular dispatches after the root: text item, definitions, writer 2, C"$2".
LongFieldsDefinitions ==
  IF TwoFields THEN <<"dollar-text", IF Profile = "long-fields-equal" THEN "dollar-text" ELSE "unicode-text">>
  ELSE <<"dollar-text">>
WriterSlots ==
  <<<<"first", 3>>, <<"middle", 0>>>> \o (IF TwoFields THEN <<<<"last", 4>>>> ELSE <<>>)
LongFieldsValue ==
  [i \in 1..Len(WriterSlots) |->
    LET slot == WriterSlots[i]
    IN <<slot[1], IF slot[2] = 0 THEN "null" ELSE LongFieldsDefinitions[slot[2] - 2]>>]
Outcome == CASE BlobWord -> <<Focus = Terminal, BlobOwner>>
             [] LongFieldsWord -> <<"done", LongFieldsValue>>
             [] Focus < Terminal -> Items[Focus]
             [] ReturnWord /\ Focus = Terminal -> Profile
             [] OTHER -> "done"
\* Older return words have two item dispatches and at most one return definition.
CloseAt == IF BlobWord THEN BlobAt(<<"close", 0>>)
           ELSE IF LongFieldsWord THEN 3 + Len(LongFieldsDefinitions)
           ELSE IF ReturnWord THEN 4 + (IF HasReturnDef THEN 1 ELSE 0) ELSE Terminal + (CASE Profile = "adjacent-records" -> 3
                                [] RecordYieldWord -> 1
                                [] OTHER -> 0)
DirectText == IF LongFieldsWord \/ BlobWord THEN FALSE ELSE Outcome \in {"empty", "utf8"}
RecordAt == IF Profile = "adjacent-records" THEN 5 ELSE 2
WriteAt == IF BlobWord THEN BlobWriteAt
           ELSE IF ReturnWord
           THEN CloseAt
           ELSE IF RecordYieldWord THEN RecordAt
           ELSE IF Focus < Terminal THEN Focus ELSE Terminal
EndAt == IF BlobWord THEN Len(BlobRows) ELSE CloseAt
ValidFocus == Focus \in 1..Want /\ (ReturnWord => Focus = Terminal)
ASSUME ValidFocus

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
               ELSE IF Focus > Terminal \/ DirectText
                    THEN "ready" ELSE "recipe"
  /\ UNCHANGED <<front, eof, regs, waiting, calls, grants, native, jobEOF>>

Fill ==
  /\ front \in 0..(EndAt - 1)
  /\ front' = front + 1
  /\ IF (front' = WriteAt /\ phase = "pending") \/
        (phase = "blocked" /\ CanInitialize(front'))
        THEN IF waiting = <<>> /\ ~DirectText
             THEN /\ phase' = "recipe"
                  /\ UNCHANGED <<waiting, calls, grants, native>>
             ELSE IF CanInitialize(front')
                  THEN /\ phase' = "ready"
                       /\ waiting' = <<>>
                       /\ calls' = calls \o Wake(waiting)
                       /\ grants' = grants \o waiting
                       /\ native' = Resolve(waiting)
                  ELSE /\ phase' = "blocked"
                       /\ UNCHANGED <<waiting, calls, grants, native>>
        ELSE UNCHANGED <<phase, waiting, calls, grants, native, jobEOF>>
  /\ UNCHANGED <<issued, eof, regs, jobEOF>>

Attach(id) ==
  /\ issued >= Focus
  /\ regs' = Append(regs, id)
  /\ IF phase \in {"pending", "blocked"} \/ (phase = "recipe" /\ ~CanInitialize(front))
        THEN /\ waiting' = Append(waiting, id)
             /\ UNCHANGED <<calls, grants>>
             /\ native' = IF id = 4 THEN "waiting" ELSE native
             /\ phase' = IF phase = "recipe" THEN "blocked" ELSE phase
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
  /\ front = EndAt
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
