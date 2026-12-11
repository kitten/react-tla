---- MODULE FlightObjectCancel ----
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLES published, queue, reads, closed, tailRelease, tail, eof, cancel

vars == <<published, queue, reads, closed, tailRelease, tail, eof, cancel>>
First == [done |-> FALSE, value |-> "first"]
Second == [done |-> FALSE, value |-> "second"]
Done == [done |-> TRUE, value |-> "undefined"]

Init ==
  /\ published = 0
  /\ queue = <<>>
  /\ reads = <<>>
  /\ closed = FALSE
  /\ tailRelease = "pending"
  /\ tail = "pending"
  /\ eof = "pending"
  /\ cancel = "pending"

PublishFirst ==
  /\ published = 0
  /\ published' = 1
  /\ reads' = <<First>>
  /\ UNCHANGED <<queue, closed, tailRelease, tail, eof, cancel>>

PublishSecond ==
  /\ published = 1
  /\ published' = 2
  /\ queue' = <<Second>>
  /\ UNCHANGED <<reads, closed, tailRelease, tail, eof, cancel>>

Close ==
  /\ published = 2 /\ ~closed
  /\ closed' = TRUE
  /\ UNCHANGED <<published, queue, reads, tailRelease, tail, eof, cancel>>

ReleaseTail ==
  /\ published >= 1 /\ tailRelease = "pending"
  /\ tailRelease' = IF closed THEN "after close" ELSE "before close"
  /\ UNCHANGED <<published, queue, reads, closed, tail, eof, cancel>>

FulfillTail ==
  /\ closed /\ tailRelease # "pending" /\ tail = "pending"
  /\ tail' = "independent tail"
  /\ UNCHANGED <<published, queue, reads, closed, tailRelease, eof, cancel>>

End ==
  /\ tail = "independent tail" \/ Fault = "early EOF"
  /\ eof = "pending"
  /\ eof' = "normal EOF"
  /\ UNCHANGED <<published, queue, reads, closed, tailRelease, tail, cancel>>

Cancel ==
  /\ closed /\ queue = <<Second>> /\ cancel = "pending"
  /\ eof = "normal EOF" \/ Fault = "cancel before EOF"
  /\ cancel' = "fulfilled undefined"
  /\ queue' = IF Fault = "retain unread" THEN queue ELSE <<>>
  /\ reads' = IF Fault = "erase delivered" THEN <<>> ELSE reads
  /\ UNCHANGED <<published, closed, tailRelease, tail, eof>>

ReadAfterCancel ==
  /\ cancel = "fulfilled undefined" /\ Len(reads) = 1
  /\ reads' = Append(reads, IF Fault = "wrong done value" THEN [done |-> TRUE, value |-> "second"]
                    ELSE IF queue = <<>> THEN Done ELSE Head(queue))
  /\ queue' = IF queue = <<>> THEN queue ELSE Tail(queue)
  /\ UNCHANGED <<published, closed, tailRelease, tail, eof, cancel>>

Next == PublishFirst \/ PublishSecond \/ Close \/ ReleaseTail \/ FulfillTail
        \/ End \/ Cancel \/ ReadAfterCancel
Spec == Init /\ [][Next]_vars

\* @ref LLP 0286#b1
LocalDiscard ==
  /\ IF published = 0 THEN reads = <<>>
     ELSE reads \in {<<First>>, <<First, Done>>}
  /\ IF cancel = "pending"
     THEN /\ queue = IF published = 2 THEN <<Second>> ELSE <<>>
          /\ Len(reads) <= 1
     ELSE /\ closed /\ queue = <<>>

\* @ref LLP 0286#b2
TailAndEOF ==
  /\ (tail # "pending" => closed /\ tailRelease # "pending" /\ tail = "independent tail")
  /\ (eof # "pending" => tail = "independent tail" /\ eof = "normal EOF")
  /\ (cancel # "pending" => eof = "normal EOF")

Complete == Len(reads) = 2
Observation == <<reads, tail, eof, cancel>>

\* @ref LLP 0286#b3
CompletedProgram ==
  Complete => Observation = <<<<First, Done>>, "independent tail",
                               "normal EOF", "fulfilled undefined">>

Witness == "off"

\* @ref LLP 0286#b3
ExcludeWitness == ~(Complete /\ tailRelease = Witness)

====
