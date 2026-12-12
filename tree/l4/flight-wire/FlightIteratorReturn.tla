------------------------- MODULE FlightIteratorReturn -------------------------
\* LLP 0145: the loop machine of LLP 0143 with a non-undefined scalar return.
\* The done reaction queues the return writer row and then the done row C in
\* one job, with no flush between the two pushes (ReactFlightServer.js:2050,
\* line 2061). Writer is the second to last regular entry and C the last.
\* RetSpec allows only a push or a client read while the done job is between
\* its two pushes, so it is FairSpec of FlightIteratorHintsFlush with that
\* job made atomic.
\* WriterWithDone and WriterBeforeDone are checked in the six-entry profile.
\* LLP 0145 gives source guidance. R-109 records the checked bound.
EXTENDS FlightIteratorHintsFlush

Writer == NReg - 1
ASSUME Writer > NRoot /\ Writer \notin RPair /\ NReg \notin RPair

\* The done job has queued the writer row and not yet the done row.
InJob == reg = Writer

RetNext == Next /\ (InJob => Push \/ Read)
RetSpec == Init /\ [][RetNext]_vars
RetFairSpec ==
  /\ RetSpec
  /\ WF_vars(StartRender) /\ WF_vars(Call) /\ WF_vars(RootRow)
  /\ WF_vars(Push) /\ WF_vars(Pipe /\ ~InJob) /\ WF_vars(Begin /\ ~InJob)
  /\ WF_vars(HintEntry) /\ WF_vars(HintDone) /\ WF_vars(RegEntry)
  /\ WF_vars(RegDone) /\ WF_vars(End) /\ WF_vars(Drain /\ ~InJob)
  /\ WF_vars(Read)

Done == <<"R", NReg>>
WriterRow == <<"R", Writer>>
Out == wire \o sub

(* No flush submits the writer row before the done row is queued. So a cut
   between the two rows is a pressure cut, never an empty queue.
   @ref LLP 0145#b3
   @ref LLP 0145#b5 *)
WriterWithDone ==
  (\E j \in 1 .. Len(Out) : Out[j] = WriterRow) => reg = NReg

\* The client completes the writer row before the done row that reads it.
\* @ref LLP 0145#b4
WriterBeforeDone ==
  \A j \in 1 .. Len(dec) :
    dec[j] = NReg => \E i \in 1 .. j - 1 : dec[i] = Writer
=============================================================================
