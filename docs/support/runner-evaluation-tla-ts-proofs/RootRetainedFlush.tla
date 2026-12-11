---- MODULE RootRetainedFlush ----
EXTENDS RootRetainedEnqueue

\* The root tail has reached position one. Exposure alone does not give
\* this premise, or the local flush guard (which does not test imp).
RootAtHead == Len(reg) = 1
RegReady == cpc = "idle" /\ ph = "reg" /\ fd /\ reg # <<>>

RegCapacity(keep) ==
  /\ keep \in Results /\ ncap' = keep
  /\ dest' = (IF keep THEN dest ELSE FALSE)
  /\ ph' = (IF keep THEN ph ELSE "end")
  /\ wres' = Append(wres, <<"reg", keep>>)

RegChanges ==
  /\ reg' = Tail(reg) /\ pend' = pend - 1
  /\ wire' = Append(wire, [tag |-> "reg", json |-> RegJ(Head(reg))])
  /\ rq' = Append(rq, C!AbsRow(Head(reg)))
  /\ early' = early \cup (Reads(Head(reg)) \cap skip)

RegFrame ==
  /\ UNCHANGED <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, imp, tid, tok,
                 pc, ws, nci, v, eid, sid, name, ret, a0, p0>>
  /\ UNCHANGED <<st, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, model, mode, resd>>
  /\ UNCHANGED <<dlab, dpc, dstate, iq, dlocals, dwake, ck, ckc, chead, craw, dem0,
                 skip, seen, flowBy, drainW, held>>

\* Both returns use the same dequeue and append. TRUE is selectable
\* only with a true latch, while FALSE is always selectable.
THEOREM RegWriteEquations ==
  ASSUME NEW keep
  PROVE (FlushReg /\ ncap' = keep)
    <=> (RegReady /\ RegCapacity(keep) /\ RegChanges /\ RegFrame)
BY DEF FlushReg, Write, RegReady, RegCapacity, RegChanges, RegFrame

THEOREM RegWriteAdmission ==
  /\ (RegReady /\ FALSE \in Results) <=> RegReady
  /\ (RegReady /\ TRUE \in Results) <=> (RegReady /\ ncap)
BY DEF Results

\* The token-shape premise is supplied by the enqueue. At completion
\* and exposure the regular queue is framed, so the same tail keeps it.
LEMMA EnqueuedRootTokens ==
  ASSUME Sq(reg), EnqueueResult, Completed(NF+1,rtoks)
  PROVE Completed(NF+1,QueuedRoot'.toks)
<1>1. QueuedRoot' = Authored
  BY SqIs, WG!AppSeq DEF EnqueueResult, QueuedRoot
<1>. QED BY <1>1 DEF EnqueueResult, Authored, C!ObjRow

\* Completed supplies a unique reference token for each slot, so the
\* producer and abstract-client choices encode the same cell.
LEMMA CompletedRowJson ==
  ASSUME NF \in Nat, NEW r, r.obj = TRUE, Completed(NF+1,r.toks)
  PROVE RegJ(r) = EncRowH(C!AbsRow(r))
<1>1. ASSUME NEW j \in 1 .. NF
      PROVE RegJ(r)[j] = EncRowH(C!AbsRow(r))[j]
  <2> DEFINE e == TokenCell(r.toks,j)
             i == e[2][2]
             s == Ord!Slot(j)
  <2>1. e \in r.toks /\ e[1] = s
        /\ \A f \in r.toks : f[1] = s => f = e
    BY CellAt DEF e,s
  <2>2. e = <<s,C!B!ById(i)>> BY <2>1 DEF Completed,i
  <2>3. A!Order[j] = s BY DEF A!Order,Ord!Slot,s
  <2>4. TokIn(r.toks,s) = C!B!ById(i) BY <2>1, <2>2 DEF TokenCell,TokIn,e,s
  <2>5. C!AbsTok(C!B!ById(i)) = RefTok(i)
    BY DEF C!AbsTok,C!B!AbsTok,C!B!ById,C!B!A!Tok,RefTok
  <2>6. /\ <<s,RefTok(i)>> \in C!AbsRow(r).toks
        /\ \A x \in C!AbsRow(r).toks : x[1] = s => x = <<s,RefTok(i)>>
    BY <2>1, <2>2, <2>5 DEF C!AbsRow,C!A!Row,C!AbsToks
  <2>7. D!TokAt(C!AbsRow(r),s) = RefTok(i) BY <2>6 DEF D!TokAt
  <2>8. JTok(C!B!ById(i)) = C!B!ById(i)
        /\ D!Enc(RefTok(i)) = C!B!ById(i)
    BY DEF JTok,D!Enc,RefTok,D!Ref,D!Txt,D!JNull,D!PRef,C!B!ById
  <2>. QED BY <2>3, <2>4, <2>7, <2>8 DEF RegJ,EncRowH
<1>. QED BY <1>1 DEF RegJ,EncRowH

RootWrite == wire'[Len(wire)+1]

RootFlushResult ==
  /\ RegCapacity(ncap') /\ RegFrame
  /\ reg' = <<>> /\ pend' = pend - 1
  /\ Sq(reg') /\ SchedulePending'
  /\ K(pend, "pend")' = pend' /\ SI' = Len(imp) /\ SR' = <<>>
  /\ pend' = (IF rdone THEN 0 ELSE 1) + Len(imp)
  /\ wire' = Append(wire, [tag |-> "reg", json |-> QueuedText])
  /\ RootWrite = [tag |-> "reg", json |-> QueuedText]
  /\ rq' = Append(rq, C!AbsRow(QueuedRoot))
  /\ early' = early \cup (Reads(QueuedRoot) \cap skip)

THEOREM LiveRetainedRootFlush ==
  ASSUME NF \in Nat, RootTail, RootAtHead, RegReady, FlushReg,
         Completed(NF+1,QueuedRoot.toks),
         Sq(imp), Sq(reg), Sq(wire), SchedulePending, rdone <=> rs = "done"
  PROVE RootFlushResult
<1>1. RegCapacity(ncap') /\ RegFrame /\ RegChanges BY RegWriteEquations
<1>2. Head(reg) = QueuedRoot /\ reg' = <<>>
  BY <1>1, SqIs, WG!SeqFacts DEF RootAtHead, QueuedRoot, RegReady, RegChanges, WG!Idx
<1>3. RegJ(QueuedRoot) = QueuedText BY CompletedRowJson DEF RootTail, QueuedText
<1>4. /\ wire' = Append(wire, [tag |-> "reg", json |-> QueuedText])
      /\ rq' = Append(rq, C!AbsRow(QueuedRoot))
      /\ early' = early \cup (Reads(QueuedRoot) \cap skip)
  BY <1>1, <1>2, <1>3 DEF RegChanges
<1>5. RootWrite = [tag |-> "reg", json |-> QueuedText]
  BY <1>4, SqIs, WG!AppSeq DEF RootWrite
<1>6. SchedulePending' /\ Sq(reg') BY SchedulerPendingStep, FlushRegPendingDelta
<1>7. UNCHANGED <<rdone, imp, rs>> /\ cpc' = "idle"
  BY <1>1 DEF RegFrame, RegReady
<1>8. K(pend, "pend")' = pend' /\ SI' = Len(imp) /\ SR' = <<>>
  BY <1>2, <1>7, EmptySq DEF K, SI, SR
<1>a. K(pend, "pend")' = (IF rs' = "done" THEN 0 ELSE 1) + SI' + Len(SR')
  BY <1>6 DEF SchedulePending
<1>b. Len(imp) \in Nat /\ Len(SR') = 0 BY <1>8, SqIs, WG!SeqFacts, EmptySq
<1>c. rdone <=> rs' = "done" BY <1>7
<1>9. pend' = (IF rdone THEN 0 ELSE 1) + Len(imp)
  BY ONLY <1>a, <1>b, <1>8, <1>c
<1>. QED BY <1>1, <1>2, <1>4, <1>5, <1>6, <1>8, <1>9 DEF RootFlushResult, RegChanges

\* A receipt is a value taken from the appended cell at the write edge.
\* The suffix preserves its content, not membership or position in the FIFO.
WrittenRootCell(cell) ==
  Complete /\ cell = [tag |-> "reg", json |-> Raw] /\ Raw = Text

THEOREM RootWriteReceipt ==
  ASSUME CP, HI, Capture, RootTail, RootAtHead, RegReady, FlushReg,
         Completed(NF+1,QueuedRoot.toks),
         Sq(imp), Sq(reg), Sq(wire), SchedulePending, rdone <=> rs = "done"
  PROVE Complete' /\ RootWrite = [tag |-> "reg", json |-> Raw'] /\ Raw' = Text'
<1>1. NF \in Nat BY DEF CP
<1>2. RootFlushResult BY <1>1, LiveRetainedRootFlush
<1>3. IsSq(reg) /\ reg # <<>> BY ONLY HI, RegReady DEF HI, HP, RegReady
<1>4. Head(reg) = QueuedRoot
  BY <1>3, TailSq DEF QueuedRoot, RootAtHead
<1>5. Complete /\ QueuedRoot = Authored
  BY <1>3, <1>4, RangeTail DEF Capture, RegQueue, RegCaptured
<1>6. C!AbsRow(Authored) = Captured
  BY DEF Captured, Authored, C!AbsRow, C!ObjRow, C!A!Row, A!Row
<1>7. Raw = Text
  BY <1>1, <1>5, <1>6, CompletedRowJson DEF Raw, Text, RootTail
<1>8. Complete' /\ UNCHANGED <<Raw, Text>>
  BY <1>5, Frozen DEF Next, Producer
<1>. QED BY <1>2, <1>5, <1>6, <1>7, <1>8
  DEF RootFlushResult, QueuedText, Text

THEOREM RootWriteReceiptSuffix ==
  ASSUME CP, NEW CONSTANT cell
  PROVE WrittenRootCell(cell) /\ []Capture /\ [][Next]_vars
        => []WrittenRootCell(cell)
<1>1. Capture /\ WrittenRootCell(cell) /\ [Next]_vars => WrittenRootCell(cell)'
  BY Frozen DEF WrittenRootCell
<1>. QED BY <1>1, PTL

\* This is a separate BeginRow edge at the supplied read sample.
\* The selected head is supplied, not inferred from the old append.
RootReadCapture(cell) ==
  /\ dpc' = "start" /\ dlab' = "reg" /\ drid' = Root
  /\ chead' = Head(rq) /\ craw' = cell.json
  /\ chead' = Captured /\ EncRowH(chead') = cell.json
  /\ wire' = Tail(wire) /\ UNCHANGED <<rq, prow>>

THEOREM LiveRootReadCapture ==
  ASSUME HI, Capture, BeginRow, NEW cell,
         WrittenRootCell(cell), Head(wire) = cell
  PROVE RootReadCapture(cell)
<1>1. Head(wire).tag = "reg" /\ cell.json = Text BY DEF WrittenRootCell
<1>2. chead' = Captured /\ drid' = Root /\ EncRowH(chead') = Text
  BY <1>1, RegularBegin
<1>3. chead' = Head(rq) BY ONLY <1>1, BeginRow DEF BeginRow
<1>. QED BY <1>1, <1>2, <1>3 DEF RootReadCapture, BeginRow

THEOREM RootReadCaptureSpec ==
  ASSUME CP, NEW CONSTANT cell
  PROVE Spec => [](WrittenRootCell(cell) /\ Head(wire) = cell /\ BeginRow
                   => RootReadCapture(cell))
<1>1. Spec => [](HI /\ Capture) BY CaptureSpec
<1>2. HI /\ Capture /\ WrittenRootCell(cell) /\ Head(wire) = cell /\ BeginRow
      => RootReadCapture(cell)
  BY LiveRootReadCapture
<1>. QED BY <1>1, <1>2, PTL

====
