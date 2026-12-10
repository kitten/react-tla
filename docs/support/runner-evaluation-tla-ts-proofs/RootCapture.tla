---- MODULE RootCapture ----
EXTENDS IdpClient

\* The reference is the row authored by the caller, not an input row
\* guessed from its ID. After the last slot, the live tokens are frozen.
Authored == C!ObjRow(rid, rtoks)
Captured == A!Row("model", rid, C!AbsToks(rtoks), 0)
Text == EncRowH(Captured)
Raw == RegJ(Authored)
Complete == rcur > NF

Writing == cpc \in {"sym", "R3686"}
CursorOK == Writing => ~Complete

RegCaptured(r) == Complete /\ r = Authored
RqCaptured(r) == Complete /\ r = Captured
WireCaptured(w) == w.tag = "reg" => Complete /\ w.json = Raw
RegQueue(q) == \A r \in Range(q) : RegCaptured(r)
RqQueue(q) == \A r \in Range(q) : RqCaptured(r)
WireQueue(q) == \A w \in Range(q) : WireCaptured(w)
Capture == CursorOK /\ RegQueue(reg) /\ RqQueue(rq) /\ WireQueue(wire)

LEMMA RangeAppend ==
  ASSUME NEW q, NEW x, IsSq(q)
  PROVE Range(Append(q,x)) = Range(q) \cup {x}
<1>1. /\ DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat
      /\ DOMAIN Append(q,x) = 1 .. Len(q)+1
      /\ Append(q,x)[Len(q)+1] = x
      /\ \A j \in 1 .. Len(q) : Append(q,x)[j] = q[j]
  BY SqLen, AppendSq
<1>2. DOMAIN Append(q,x) = DOMAIN q \cup {Len(q)+1} BY <1>1
<1>. QED BY <1>1, <1>2 DEF Range

LEMMA RangeTail ==
  ASSUME NEW q, IsSq(q), q # <<>>
  PROVE Head(q) \in Range(q) /\ Range(Tail(q)) \subseteq Range(q)
<1>1. /\ DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat \ {0}
      /\ Head(q) = q[1] /\ DOMAIN Tail(q) = 1 .. Len(q)-1
      /\ \A j \in DOMAIN Tail(q) : Tail(q)[j] = q[j+1]
  BY TailSq, SqLen
<1>2. \A j \in DOMAIN Tail(q) : j+1 \in DOMAIN q BY <1>1
<1>. QED BY <1>1, <1>2 DEF Range

LEMMA CallerShape ==
  ASSUME CP, CallerStep
  PROVE /\ UNCHANGED <<rid, rq, wire>>
        /\ (Writing' => Writing \/ ~Complete)
        /\ (C!R3686 \/ UNCHANGED <<rcur, rtoks>>)
        /\ (C!E7687 \/ UNCHANGED reg)
<1>1. \/ C!R3668 \/ C!R3686 \/ C!E7687 \/ C!E7821 \/ C!SymStep \/ C!SymRet
  BY DEF CallerStep
<1>2. CASE C!R3668
  BY <1>2 DEF CP, C!R3668, C!Enter, Writing, Complete, CallerStep, clientV, joinV
<1>3. CASE C!R3686
  BY <1>3 DEF C!R3686, Writing, CallerStep, clientV, joinV
<1>4. CASE C!E7687
  BY <1>4 DEF C!E7687, Writing, CallerStep, clientV, joinV
<1>5. CASE C!E7821
  BY <1>5 DEF C!E7821, Writing, CallerStep, clientV, joinV
<1>6. CASE C!SymStep
  BY <1>6 DEF C!SymStep, C!callerVars, Writing, CallerStep, clientV, joinV
<1>7. CASE C!SymRet
  BY <1>7 DEF C!SymRet, Writing, CallerStep, clientV, joinV
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7

LEMMA CallerCapture ==
  ASSUME CP, HI, Capture, CallerStep
  PROVE Capture'
<1>1. /\ UNCHANGED <<rid, rq, wire>>
      /\ (Writing' => Writing \/ ~Complete)
  BY CallerShape
<1>2. CASE C!R3686
  <2>1. /\ Writing /\ ~Writing' /\ UNCHANGED reg BY <1>2 DEF C!R3686, Writing
  <2>2. ~Complete BY <2>1 DEF Capture, CursorOK
  <2>. QED BY <1>1, <2>1, <2>2 DEF Capture, CursorOK, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured
<1>3. CASE ~C!R3686
  <2>0. UNCHANGED <<rcur, rtoks, rid>> BY <1>1, <1>3, CallerShape
  <2>1. UNCHANGED <<Complete, Authored, Captured, Raw>> BY <2>0 DEF Complete, Authored, Captured, Raw
  <2>2. CursorOK' BY <1>1, <2>1 DEF Capture, CursorOK
  <2>3. CASE C!E7687
    <3>1. reg' = Append(reg, Authored) /\ Complete BY <2>3 DEF C!E7687, HI, HP, Authored, Complete
    <3>2. IsSq(reg) /\ RegQueue(reg) /\ RegCaptured(Authored)
      BY <3>1 DEF HI, HP, Capture, RegCaptured
    <3>3. RegQueue(reg') BY <3>1, <3>2, RangeAppend DEF RegQueue
    <3>. QED BY <1>1, <2>1, <2>2, <3>3 DEF Capture, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured
  <2>4. CASE ~C!E7687
    <3>1. UNCHANGED reg BY <2>4, CallerShape
    <3>. QED BY <1>1, <2>1, <2>2, <3>1 DEF Capture, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured
  <2>. QED BY <2>3, <2>4
<1>. QED BY <1>2, <1>3

LEMMA TransportCapture ==
  ASSUME HI, Capture, FlushImp \/ FlushReg \/ BeginRow \/ ClientStep
  PROVE Capture'
<1>1. /\ IsSq(reg) /\ IsSq(rq) /\ IsSq(wire)
      /\ RegQueue(reg) /\ RqQueue(rq) /\ WireQueue(wire)
  BY DEF HI, HP, HT, Capture
<1>0. UNCHANGED <<cpc, rcur, rid, rtoks>>
  BY DEF FlushImp, FlushReg, BeginRow, ClientStep, callerV
<1>2. UNCHANGED <<CursorOK, Complete, Authored, Captured, Raw>>
  BY <1>0 DEF CursorOK, Writing, Complete, Authored, Captured, Raw
<1>3. CASE FlushReg
  <2>1. /\ reg # <<>> /\ reg' = Tail(reg)
        /\ rq' = Append(rq, C!AbsRow(Head(reg)))
        /\ wire' = Append(wire, [tag |-> "reg", json |-> RegJ(Head(reg))])
    BY <1>3 DEF FlushReg, Write
  <2>2. RegCaptured(Head(reg)) /\ RegQueue(reg') BY <2>1, <1>1, RangeTail DEF RegQueue
  <2>a. Complete /\ Head(reg) = Authored BY <2>2 DEF RegCaptured
  <2>b. C!AbsRow(Authored) = Captured
    BY DEF Captured, Authored, C!AbsRow, C!ObjRow, C!A!Row, A!Row
  <2>3. RqCaptured(C!AbsRow(Head(reg))) /\ WireCaptured([tag |-> "reg", json |-> RegJ(Head(reg))])
    BY <2>a, <2>b DEF RqCaptured, WireCaptured, Raw
  <2>4. RqQueue(rq') /\ WireQueue(wire') BY <1>1, <2>1, <2>3, RangeAppend DEF RqQueue, WireQueue
  <2>. QED BY <1>2, <2>2, <2>4 DEF Capture, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured
<1>4. CASE FlushImp
  <2>1. UNCHANGED <<reg, rq>> /\ wire' = Append(wire, [tag |-> "imp", json |-> ImpJ(Head(imp))])
    BY <1>4 DEF FlushImp, Write
  <2>2. WireCaptured([tag |-> "imp", json |-> ImpJ(Head(imp))]) BY DEF WireCaptured
  <2>3. WireQueue(wire') BY <1>1, <2>1, <2>2, RangeAppend DEF WireQueue
  <2>. QED BY <1>1, <1>2, <2>1, <2>3 DEF Capture, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured
<1>5. CASE BeginRow
  <2>1. UNCHANGED <<reg,rq>> /\ wire # <<>> /\ wire' = Tail(wire)
    BY <1>5 DEF BeginRow, callerV
  <2>2. WireQueue(wire') BY <1>1, <2>1, RangeTail DEF WireQueue
  <2>. QED BY <1>1, <1>2, <2>1, <2>2 DEF Capture, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured
<1>6. CASE ClientStep
  <2>0. /\ UNCHANGED <<reg,wire>>
        /\ \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
           \/ D!T325 \/ D!T370 \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
           \/ P2357 \/ P1237
    BY <1>6 DEF ClientStep, callerV, joinV
  <2>1. UNCHANGED rq \/ (dpc = "start" /\ dlab = "reg" /\ rq' = Tail(rq))
    BY <2>0, WakeStepKeep, WakeRetStep, D1019Step, D1028Step, RetSteps, T325Step,
      P1344Step, P6542Step, P2672Step, P2695Step, FieldSteps, P1237Step DEF HI, E3745
  <2>2. dpc = "start" /\ dlab = "reg" => rq # <<>>
    BY TagFinite, EmptySq DEF HI, HT, Starting
  <2>3. RqQueue(rq') BY <1>1, <2>1, <2>2, RangeTail DEF RqQueue
  <2>. QED BY <1>1, <1>2, <2>0, <2>3 DEF Capture, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured
<1>. QED BY <1>3, <1>4, <1>5, <1>6

LEMMA CaptureInit == Init => Capture
BY DEF Init, Capture, CursorOK, Writing, RegQueue, RqQueue, WireQueue, Range

LEMMA CaptureStep ==
  ASSUME CP, HI, Capture, [Next]_vars
  PROVE Capture'
<1>1. CASE CallerStep BY <1>1, CallerCapture
<1>2. CASE FlushImp \/ FlushReg \/ BeginRow \/ ClientStep BY <1>2, TransportCapture
<1>3. CASE Sched \/ EndClient \/ BeginRead \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<cpc,rcur,rid,rtoks,reg,rq,wire>>
    BY <1>3 DEF Sched, EndClient, BeginRead, Finished, vars, callerV, clientV, joinV
  <2>. QED BY <2>1 DEF Capture, CursorOK, Writing, RegQueue, RqQueue, WireQueue, Range, RegCaptured, RqCaptured,
    WireCaptured, Complete, Authored, Captured, Raw
<1>4. CASE BeginWalk \/ EndWalk
  <2>1. /\ ~Writing' /\ UNCHANGED <<rcur,rid,rtoks,reg,rq,wire>>
    BY <1>4 DEF BeginWalk, Begin, EndWalk, clientV, joinV, Writing
  <2>. QED BY <2>1 DEF Capture, CursorOK, RegQueue, RqQueue, WireQueue, RegCaptured, RqCaptured, WireCaptured,
    Complete, Authored, Captured, Raw
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF Next, Producer, Client

LEMMA Frozen ==
  ASSUME CP, Capture, Complete, [Next]_vars
  PROVE Complete' /\ UNCHANGED <<Authored, Captured, Text, Raw>>
<1>1. CASE CallerStep
  <2>1. ~C!R3686 BY DEF C!R3686, Writing, CursorOK, Capture
  <2>2. UNCHANGED <<rcur, rid, rtoks>> BY <1>1, <2>1, CallerShape
  <2>. QED BY <2>2 DEF Complete, Authored, Captured, Text, Raw
<1>2. CASE ~CallerStep
  <2>1. UNCHANGED <<rcur, rid, rtoks>>
    BY <1>2 DEF Next, Producer, Client, Sched, BeginWalk, Begin, EndWalk, FlushImp, FlushReg,
      BeginRow, ClientStep, EndClient, BeginRead, Finished, vars, callerV
  <2>. QED BY <2>1 DEF Complete, Authored, Captured, Text, Raw
<1>. QED BY <1>1, <1>2

LEMMA Enqueue ==
  ASSUME HI, CallerStep, C!E7687
  PROVE Complete /\ reg'[Len(reg)+1] = Authored /\ Authored.id = Root
        /\ Captured = C!AbsRow(Authored)
<1>1. reg' = Append(reg, Authored) /\ Complete /\ Authored.id = Root
  BY DEF C!E7687, HI, HP, Authored, C!ObjRow, Complete
<1>2. Captured = C!AbsRow(Authored) BY DEF Captured, Authored, C!AbsRow, C!ObjRow, C!A!Row, A!Row
<1>. QED BY <1>1, <1>2, AppendSq DEF HI, HP

LEMMA RegularBegin ==
  ASSUME HI, Capture, BeginRow, Head(wire).tag = "reg"
  PROVE Complete /\ chead' = Captured /\ drid' = Root /\ EncRowH(chead') = Text /\ craw' = Raw
<1>0. /\ wire # <<>> /\ dpc = "idle" /\ chead' = Head(rq)
      /\ drid' = chead'.id /\ craw' = Head(wire).json
  BY DEF BeginRow
<1>1. /\ wire # <<>> /\ IsSq(wire) /\ IsSq(rq) /\ Len(rq) = NT(wire,"reg")
  BY <1>0, TagFinite DEF HI, HT, Starting
<1>2. NT(wire,"reg") = NT(Tail(wire),"reg") + 1 /\ NT(Tail(wire),"reg") \in Nat
  BY <1>1, TagTail, TagFinite, TailSq DEF HI, HT
<1>3. rq # <<>> BY <1>1, <1>2, EmptySq
<1>4. RqCaptured(Head(rq)) /\ WireCaptured(Head(wire))
  BY <1>1, <1>3, RangeTail DEF Capture, RqQueue, WireQueue
<1>5. drid' = Root BY <1>0, <1>4 DEF RqCaptured, Captured, A!Row, HI, HP
<1>. QED BY <1>0, <1>4, <1>5 DEF RqCaptured, WireCaptured, Text

THEOREM CaptureSpec ==
  ASSUME CP
  PROVE Spec => [](HI /\ Capture)
<1>1. Spec => []HI BY HSpec
<1>2. Init => Capture BY CaptureInit
<1>3. HI /\ Capture /\ [Next]_vars => Capture' BY CaptureStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec
====
