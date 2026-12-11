------------------------ MODULE FlightRootBlobOwed ---------------------------
EXTENDS Naturals, Sequences
CONSTANTS Items, Windows
ASSUME Items \in 1..2 /\ Windows \in 1..2

VARIABLES queued, sent, received, closed, eof, item, terminal, promise, readCount,
          qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
          qroot, qbad, qwobj
wire == <<queued, sent, received, closed, eof, item, terminal, promise, readCount>>
client == <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
            qroot, qbad, qwobj>>
vars == <<wire, client>>

Blobs == {"direct", "result"}
Start == <<"X", 0>>
Root == <<"root", 0>>
PromiseRow == <<"q", 0>>
CloseRow == <<"C", 0>>
Def(b, i) == <<b, i>>
Model(b) == <<b, 0>>
Block(b) == [i \in 1..Windows |-> Def(b, i)] \o <<Model(b)>>
Yield(i) == <<"Y", i>>
Seen(r, n) == r \in {queued[i] : i \in 1..n}
ResultReady == Seen(PromiseRow, received) /\ Seen(Model("result"), received)
Calls == Items + 3
AsRow(r) == [id |-> 1, k |-> r[1], refs |-> {}, job |-> r[2], u |-> 0]
ClientRows == [i \in 1..received |-> AsRow(queued[i])]
SC == INSTANCE FlightSurplusClient WITH
        drows <- ClientRows, M <- Items, Recs <- {}, Ret <- "none",
        RefHasDefs <- FALSE, K <- Calls, WitnessKind <- "off"

Init ==
  /\ queued = <<>> /\ sent = 0 /\ received = 0 /\ closed = FALSE /\ eof = FALSE
  /\ item = 0 /\ terminal = FALSE /\ promise = "waiting"
  /\ readCount = [b \in Blobs |-> 0] /\ SC!QInit

RootJob ==
  /\ queued = <<>> /\ queued' = <<Start, Root>>
  /\ UNCHANGED <<sent, received, closed, eof, item, terminal, promise, readCount, client>>
ProduceIterator ==
  /\ queued # <<>> /\ ~terminal
  /\ IF item < Items
      THEN /\ queued' = Append(queued, Yield(item + 1))
           /\ item' = item + 1 /\ UNCHANGED terminal
      ELSE /\ queued' = Append(queued, CloseRow) /\ terminal' = TRUE /\ UNCHANGED item
  /\ UNCHANGED <<sent, received, closed, eof, promise, readCount, client>>
Fulfill ==
  /\ queued # <<>> /\ promise = "waiting" /\ promise' = "pinged"
  /\ UNCHANGED <<queued, sent, received, closed, eof, item, terminal, readCount, client>>
RetryPromise ==
  /\ promise = "pinged" /\ promise' = "retried"
  /\ queued' = Append(queued, PromiseRow)
  /\ UNCHANGED <<sent, received, closed, eof, item, terminal, readCount, client>>
\* Positive read windows followed by one done read, which pings the task.
ReadBlob(b) ==
  /\ IF b = "direct" THEN queued # <<>> ELSE promise = "retried"
  /\ (readCount[b] <= Windows)
  /\ readCount' = [readCount EXCEPT ![b] = @ + 1]
  /\ UNCHANGED <<queued, sent, received, closed, eof, item, terminal, promise, client>>
RetryBlob(b) ==
  /\ readCount[b] = Windows + 1 /\ ~Seen(Model(b), Len(queued))
  /\ queued' = queued \o Block(b)
  /\ UNCHANGED <<sent, received, closed, eof, item, terminal, promise, readCount, client>>

Flush ==
  /\ sent < Len(queued) /\ sent' = sent + 1
  /\ UNCHANGED <<queued, received, closed, eof, item, terminal, promise, readCount, client>>
NoTasks == terminal /\ promise = "retried" /\ \A b \in Blobs : Seen(Model(b), Len(queued))
CloseWritable ==
  /\ ~closed /\ sent = Len(queued) /\ NoTasks /\ closed' = TRUE
  /\ UNCHANGED <<queued, sent, received, eof, item, terminal, promise, readCount, client>>

Receive ==
  /\ SC!Idle /\ received < sent /\ received' = received + 1
  /\ LET r == queued[received + 1] IN
       CASE r = Model("direct") -> SC!Dispatch(AsRow(<<"M0", 0>>))
         [] r[1] \in {"Y", "C"} -> SC!Dispatch(AsRow(r))
         [] OTHER -> UNCHANGED client
  /\ UNCHANGED <<queued, sent, closed, eof, item, terminal, promise, readCount>>
ReceiveEOF ==
  /\ closed /\ received = sent /\ SC!Idle /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<queued, sent, received, closed, item, terminal, promise, readCount, client>>

Demand == SC!Idle /\ SC!QCall /\ UNCHANGED wire
Attach(k) == SC!Idle /\ k <= Len(qsites) /\ SC!QThen(k) /\ UNCHANGED wire
Loop == SC!QLoop /\ UNCHANGED wire
EndWake == SC!QEndWake /\ UNCHANGED wire
Next ==
  \/ RootJob \/ ProduceIterator \/ Fulfill \/ RetryPromise
  \/ (\E b \in Blobs : ReadBlob(b) \/ RetryBlob(b))
  \/ Flush \/ CloseWritable \/ Receive \/ ReceiveEOF
  \/ Demand \/ Loop \/ EndWake \/ \E k \in 1..Calls : Attach(k)
Spec == Init /\ [][Next]_vars
Fair == Spec
  /\ WF_vars(RootJob) /\ WF_vars(ProduceIterator) /\ WF_vars(Fulfill) /\ WF_vars(RetryPromise)
  /\ \A b \in Blobs : WF_vars(ReadBlob(b)) /\ WF_vars(RetryBlob(b))
  /\ WF_vars(Flush) /\ WF_vars(CloseWritable) /\ WF_vars(Receive) /\ WF_vars(ReceiveEOF)
  /\ WF_vars(Loop) /\ WF_vars(EndWake) /\ WF_vars(Demand)
  /\ \A k \in 1..Calls : WF_vars(Attach(k))

Settled(k) == qsites[k].cell < 0 \/ qbuf[qsites[k].cell + 1].st = "init"
Ready(k) == IF k <= Items THEN Seen(Yield(k), received) ELSE Seen(CloseRow, received)

\* @ref LLP 0159#b37
HolderSafety ==
  /\ received <= sent /\ sent <= Len(queued)
  /\ closed => NoTasks /\ sent = Len(queued)
  /\ eof => closed /\ received = sent
  /\ qroot = Seen(Model("direct"), received)
  /\ qroot => Seen(Root, received)
  /\ \A b \in Blobs :
       Seen(Model(b), received) =>
         /\ \A i \in 1..Windows : Seen(Def(b, i), received - 1)
         /\ Seen(IF b = "direct" THEN Root ELSE PromiseRow, received - 1)

\* @ref LLP 0159#b37
TerminalSafety ==
  /\ ~qbad /\ qlatch = Seen(CloseRow, received)
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!OutcomeLaw /\ SC!SN!WriteOnce
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!WriterObject
  /\ \A k \in 1..Len(qsites) :
       /\ qroot /\ (Settled(k) => Ready(k))
       /\ k <= Items + 1 => qsites[k].cell = k - 1

\* @ref LLP 0159#b37
SurplusSafety ==
  /\ SC!SN!SurplusSplit /\ SC!SN!DistinctSites /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep
  /\ \A k \in (Items + 2)..Len(qsites) :
       IF qsites[k].cell < 0 THEN qsites[k].fin
       ELSE qbuf[qsites[k].cell + 1].st = "init" =>
              qbuf[qsites[k].cell + 1].row = SC!UndefRow

Complete ==
  /\ eof /\ ResultReady /\ qroot /\ SC!Finished
  /\ Len(qsites) = Calls /\ \A k \in 1..Calls : Settled(k)

\* @ref LLP 0159#b37
OwedCompletion == <>Complete

SettledIfCalled == Len(qsites) >= Items + 1 /\ Settled(Items + 1)
Witness == "off"

\* @ref LLP 0159#b37
ExcludeWitness ==
  CASE Witness = "mixed" ->
         ~(Complete /\ qsites[Items + 2].early /\ qsites[Items + 3].fin
           /\ qsites[Items + 3].cell < 0
           /\ qbuf[Items + 2].by = "early" /\ qbuf[Items + 2].lis)
    [] Witness = "late" -> ~(qlatch /\ ~qroot)
    [] Witness = "promise" -> ~(qroot /\ ~ResultReady /\ SettledIfCalled)
    [] OTHER -> TRUE
=============================================================================
