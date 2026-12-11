---- MODULE RootRetainedEnqueue ----
EXTENDS RootRetainedPrefix, RootCallerPending, RootRowLive

\* A slot-indexed view of a completed token set, not a wire queue.
TokenCell(t,j) == CHOOSE e \in t : e[1] = Ord!Slot(j)
TokenRow(n,t) == [j \in 1 .. n |-> TokenCell(t,j)]

LEMMA CellAt ==
  ASSUME NEW n \in Nat, NEW t, Completed(n+1,t), NEW j \in 1 .. n
  PROVE /\ TokenCell(t,j) \in t /\ TokenCell(t,j)[1] = Ord!Slot(j)
        /\ \A e \in t : e[1] = Ord!Slot(j) => e = TokenCell(t,j)
<1>1. Ord!Slot(j) \in CompletedSlots(n+1) BY DEF CompletedSlots
<1>2. \E e \in t : e[1] = Ord!Slot(j) BY <1>1 DEF Completed
<1>3. TokenCell(t,j) \in t /\ TokenCell(t,j)[1] = Ord!Slot(j)
  BY <1>2 DEF TokenCell
<1>. QED BY <1>3 DEF Completed

LEMMA ExhaustedProjection ==
  ASSUME NEW n \in Nat, NEW m \in Nat \ {0}, NEW input, NEW sel, NEW t, NEW small,
         Ord!Ordered(n,sel), DOMAIN sel = 1 .. m,
         RetainedPrefix(n,input,sel,n+1,t,small)
  PROVE /\ small[2] = m+1
        /\ \A j \in Ord!Keep(sel) :
             LET g == Ord!Sg(n,input,sel)
                 e == TokenRow(n,t)[j]
                 a == Ord!Pos(sel)[j]
             IN /\ e[2][2] \in DOMAIN g
                /\ TokenRow(m,small[3])[a] = <<Ord!Slot(a),C!B!ById(g[e[2][2]])>>
<1>1. \A a \in DOMAIN sel : sel[a] \in 1 .. n BY DEF Ord!Ordered, Ord!Idx
<1>2. {a \in DOMAIN sel : sel[a] < n+1} = 1 .. m BY <1>1
<1>3. small[2] \in Nat \ {0} /\ 1 .. (small[2]-1) = 1 .. m
  BY <1>2 DEF RetainedPrefix
<1>a. m \in 1 .. m OBVIOUS
<1>b. m \in 1 .. (small[2]-1) BY <1>3, <1>a
<1>c. small[2]-1 \in 1 .. (small[2]-1) BY <1>3, <1>b
<1>d. small[2]-1 \in 1 .. m BY <1>3, <1>c
<1>e. m <= small[2]-1 BY <1>b
<1>f. small[2]-1 <= m BY <1>d
<1>4. small[2] = m+1 BY <1>3, <1>e, <1>f
<1>5. Completed(n+1,t) /\ Completed(m+1,small[3]) BY <1>4 DEF RetainedPrefix
<1>6. ASSUME NEW j \in Ord!Keep(sel)
      PROVE LET g == Ord!Sg(n,input,sel)
                e == TokenRow(n,t)[j]
                a == Ord!Pos(sel)[j]
            IN /\ e[2][2] \in DOMAIN g
               /\ TokenRow(m,small[3])[a] = <<Ord!Slot(a),C!B!ById(g[e[2][2]])>>
  <2> DEFINE g == Ord!Sg(n,input,sel)
             a == Ord!Pos(sel)[j]
             e == TokenCell(t,j)
             f == <<Ord!Slot(a),C!B!ById(g[e[2][2]])>>
  <2>1. j \in 1 .. n /\ a \in 1 .. m BY <1>1, Ord!Position DEF Ord!Keep,a
  <2>2. e \in t /\ e[1] = Ord!Slot(j) BY <1>5, <2>1, CellAt DEF e
  <2>3. e \in KeptTokens(sel,t) BY <2>2 DEF KeptTokens
  <2>4. e[2][2] \in DOMAIN g /\ small[3] = Renamed(sel,g,KeptTokens(sel,t))
    BY <2>3 DEF RetainedPrefix,g
  <2>5. f \in small[3] BY <2>2, <2>3, <2>4 DEF Renamed,f,a,Ord!Slot
  <2>6. TokenCell(small[3],a) = f BY <1>5, <2>1, <2>5, CellAt DEF f
  <2>. QED BY <2>1, <2>4, <2>6 DEF TokenRow,e,f,g,a
<1>. QED BY <1>4, <1>6

LEMMA AuthoredTokenRow ==
  ASSUME CP, Completed(NF+1,rtoks)
  PROVE Text = TokenRow(NF,rtoks)
<1>1. NF \in Nat BY DEF CP
<1>2. ASSUME NEW j \in 1 .. NF PROVE Text[j] = TokenCell(rtoks,j)
  <2> DEFINE e == TokenCell(rtoks,j)
             i == e[2][2]
  <2>1. e \in rtoks /\ e[1] = Ord!Slot(j)
        /\ \A f \in rtoks : f[1] = Ord!Slot(j) => f = e
    BY <1>1, CellAt DEF e
  <2>2. e = <<Ord!Slot(j),C!B!ById(i)>> BY <2>1 DEF Completed,i
  <2>3. A!Order[j] = Ord!Slot(j) BY DEF A!Order,Ord!Slot,CP
  <2>4. C!AbsTok(C!B!ById(i)) = RefTok(i)
    BY DEF C!AbsTok,C!B!AbsTok,C!B!ById,C!B!A!Tok,RefTok
  <2>5. /\ <<A!Order[j],RefTok(i)>> \in Captured.toks
        /\ \A x \in Captured.toks : x[1] = A!Order[j] => x[2] = RefTok(i)
    BY <2>1, <2>2, <2>3, <2>4 DEF Captured,A!Row,C!AbsToks
  <2>6. D!TokAt(Captured,A!Order[j]) = RefTok(i) BY <2>5 DEF D!TokAt
  <2>7. D!Enc(RefTok(i)) = C!B!ById(i)
    BY DEF D!Enc,RefTok,D!Ref,D!Txt,D!JNull,D!PRef,C!B!ById
  <2>. QED BY <2>2, <2>3, <2>6, <2>7 DEF Text,EncRowH,e
<1>. QED BY <1>2 DEF Text,EncRowH,TokenRow

\* The producer-side row appended at this edge, before any flush.
AppendedRoot == reg'[Len(reg)+1]
AppendedText == EncRowH(C!AbsRow(AppendedRoot))

\* The tail index is local to each run and need not agree across runs.
QueuedRoot == reg[Len(reg)]
QueuedText == EncRowH(C!AbsRow(QueuedRoot))
RootTail ==
  /\ Len(reg) \in 1 .. Len(reg)
  /\ QueuedRoot.id = Root /\ QueuedRoot.obj = TRUE

EnqueueResult ==
  /\ reg' = Append(reg, Authored) /\ Len(reg') = Len(reg)+1
  /\ AppendedRoot.id = Root /\ C!AbsRow(AppendedRoot) = Captured
  /\ UNCHANGED <<pend,imp,rdone,in,rcur,rtoks>>
  /\ ~rdone' /\ cpc' = "E7821" /\ RootDebt = 1 /\ RootDebt' = 0
  /\ CallerLedger' /\ WalkSync' /\ Sq(imp') /\ Sq(reg')
  /\ RootTail' /\ QueuedText' = AppendedText

LEMMA EnqueueCursor ==
  ASSUME CP, HI, C!E7687, CursorBound
  PROVE rcur = NF+1
BY DEF CP,HI,HP,C!E7687,CursorBound

\* E7687 pays the root debt with a regular row. E7821 is still ahead.
LEMMA LiveRootEnqueue ==
  ASSUME CP, HI, CallerStep, C!E7687, WalkSync, CallerLedger,
         Sq(imp), Sq(reg), CursorBound, Completed(rcur,rtoks)
  PROVE /\ EnqueueResult /\ rcur = NF+1
        /\ AppendedText = TokenRow(NF,rtoks)
<1>1. /\ reg' = Append(reg, Authored) /\ UNCHANGED <<pend,imp,rdone,in,rcur,rtoks>>
       /\ ~rdone' /\ cpc' = "E7821" /\ RootDebt = 1 /\ RootDebt' = 0
  BY DEF C!E7687,C!symVars,Authored,WalkSync,RootDebt
<1>2. Len(reg') = Len(reg)+1 BY <1>1, AppendLength
<1>3. AppendedRoot = Authored /\ Authored.id = Root /\ Captured = C!AbsRow(Authored)
  BY Enqueue DEF AppendedRoot
<1>4. rcur = NF+1 BY EnqueueCursor
<1>5. CallerLedger' /\ Sq(imp') /\ Sq(reg') BY LiveCallerPending
<1>6. NF \in Nat BY DEF CP
<1>7. WalkSync' BY <1>6, CallerSync
<1>8. Text = TokenRow(NF,rtoks) BY <1>4, AuthoredTokenRow
<1>9. Len(reg) \in Nat BY SqIs, WG!SeqFacts
<1>a. Len(reg') \in 1 .. Len(reg') BY ONLY <1>2, <1>9
<1>b. QueuedRoot' = AppendedRoot BY ONLY <1>2 DEF QueuedRoot, AppendedRoot
<1>c. AppendedRoot.obj = TRUE BY ONLY <1>3 DEF Authored, C!ObjRow
<1>10. RootTail' /\ QueuedText' = AppendedText
  BY ONLY <1>a, <1>b, <1>c, <1>3 DEF RootTail, QueuedRoot, QueuedText, AppendedText, EncRowH, C!AbsRow
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>7, <1>8, <1>10
  DEF EnqueueResult, AppendedText, Text

\* Only the driver enqueue is asserted. The smaller boundary supplies
\* completed tokens, not an action, root ID, or transport state.
THEOREM RetainedRootEnqueue ==
  ASSUME CP, HI, CallerStep, C!E7687, WalkSync, CallerLedger,
         Sq(imp), Sq(reg), CursorBound,
         NEW m \in Nat \ {0}, NEW sel, NEW small,
         Ord!Ordered(NF,sel), DOMAIN sel = 1 .. m,
         RetainedPrefix(NF,in,sel,rcur,rtoks,small)
  PROVE /\ reg' = Append(reg, Authored) /\ Len(reg') = Len(reg)+1
        /\ reg'[Len(reg)+1].id = Root /\ EncRowH(C!AbsRow(reg'[Len(reg)+1])) = Text
        /\ UNCHANGED <<pend,imp,rdone,in,rcur,rtoks>>
        /\ ~rdone' /\ cpc' = "E7821" /\ RootDebt = 1 /\ RootDebt' = 0
        /\ CallerLedger' /\ WalkSync'
        /\ RetainedPrefix(NF,in',sel,rcur',rtoks',small)
        /\ rcur = NF+1 /\ small[2] = m+1
        /\ \A j \in Ord!Keep(sel) :
             LET g == Ord!Sg(NF,in,sel)
                 a == Ord!Pos(sel)[j]
             IN /\ Text[j][2][2] \in DOMAIN g
                /\ TokenRow(m,small[3])[a] =
                     <<Ord!Slot(a),C!B!ById(g[Text[j][2][2]])>>
<1>1. Completed(rcur,rtoks) BY DEF RetainedPrefix
<1>2. EnqueueResult /\ rcur = NF+1 /\ AppendedText = TokenRow(NF,rtoks)
  BY <1>1, LiveRootEnqueue
<1>3. NF \in Nat BY DEF CP
<1>4. /\ small[2] = m+1
       /\ \A j \in Ord!Keep(sel) :
            LET g == Ord!Sg(NF,in,sel)
                a == Ord!Pos(sel)[j]
            IN /\ AppendedText[j][2][2] \in DOMAIN g
               /\ TokenRow(m,small[3])[a] =
                    <<Ord!Slot(a),C!B!ById(g[AppendedText[j][2][2]])>>
  BY <1>2, <1>3, ExhaustedProjection
<1>5. RetainedPrefix(NF,in',sel,rcur',rtoks',small) BY <1>2 DEF EnqueueResult
<1>. QED BY <1>2, <1>4, <1>5 DEF EnqueueResult, AppendedRoot, AppendedText, Text

\* The raw task completes, but K still selects the walk snapshot.
CompleteResult ==
  /\ ~rdone /\ rdone' /\ cpc' = "ret" /\ ph' = "walk" /\ rs' # "done"
  /\ ck'.rcur > NF
  /\ UNCHANGED <<pend,imp,reg,in,rcur,rtoks,ck,rs,ph,QueuedText>>
  /\ K(reg, "reg") = ck.reg /\ K(reg, "reg")' = ck.reg
  /\ UNCHANGED <<SR,SI,K(pend, "pend")>>
  /\ pend' = Len(imp') + Len(reg')
  /\ CallerLedger' /\ WalkSync' /\ Sq(imp') /\ Sq(reg') /\ RootTail'

LEMMA LiveRootComplete ==
  ASSUME NF \in Nat, WalkSync, CallerLedger, Sq(imp), Sq(reg), RootTail,
         CallerStep, C!E7821
  PROVE CompleteResult
<1>1. /\ cpc = "E7821" /\ cpc' = "ret" /\ rdone'
       /\ UNCHANGED <<pend,imp,reg,in,rcur,rtoks,ck,rs,ph>>
  BY DEF CallerStep, schedV, joinV, C!E7821, C!symVars
<1>2. ~rdone /\ ph' = "walk" /\ rs' # "done" /\ ck'.rcur > NF
  BY <1>1 DEF WalkSync
<1>3. /\ K(reg, "reg") = ck.reg /\ K(reg, "reg")' = ck.reg
       /\ UNCHANGED <<SR, SI, K(pend, "pend")>>
  BY <1>1 DEF K, SI, SR
<1>4. CallerLedger' /\ Sq(imp') /\ Sq(reg') BY LiveCallerPending
<1>5. WalkSync' BY CallerSync
<1>a. RootDebt' = 0 /\ PendingReservation' = 0
  BY ONLY <1>1 DEF RootDebt, PendingReservation
<1>b. Len(imp') \in Nat /\ Len(reg') \in Nat BY <1>4, SqIs, WG!SeqFacts
<1>c. RawPending' BY ONLY <1>4 DEF CallerLedger
<1>6. pend' = Len(imp') + Len(reg')
  BY ONLY <1>a, <1>b, <1>c DEF RawPending
<1>d. reg' = reg BY ONLY <1>1
<1>7. RootTail' /\ UNCHANGED QueuedText
  BY ONLY <1>d, RootTail DEF RootTail, QueuedText, QueuedRoot, EncRowH, C!AbsRow
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF CompleteResult

\* EndWalk uses the saved cursor to commit status, but K now selects
\* the live queues. Only the root tail's projected tag is singled out.
ExposeResult ==
  /\ rdone /\ rdone' /\ rs # "done" /\ rs' = "done"
  /\ cpc' = "idle" /\ ph' = "retry"
  /\ UNCHANGED <<pend,imp,reg,in,rcur,rtoks,ck,QueuedText>>
  /\ K(reg, "reg") = ck.reg /\ K(reg, "reg")' = reg'
  /\ SI' = Len(imp') /\ K(pend, "pend")' = pend'
  /\ SR'[Len(reg')] = 0
  /\ pend' = Len(imp') + Len(reg')
  /\ CallerLedger' /\ WalkSync' /\ Sq(imp') /\ Sq(reg') /\ RootTail'

LEMMA LiveRootExpose ==
  ASSUME rdone, WalkSync, CallerLedger, Sq(imp), Sq(reg), RootTail, EndWalk
  PROVE ExposeResult
<1>1. /\ cpc = "ret" /\ cpc' = "idle"
       /\ UNCHANGED <<rdone,pend,imp,reg,in,rcur,rtoks,ck>>
  BY DEF EndWalk, joinV
<1>2. ck.rcur > NF /\ rs # "done" BY <1>1 DEF WalkSync
<1>3. rs' = "done" /\ ph' = "retry" BY <1>2 DEF EndWalk
<1>4. WalkSync' /\ CallerLedger' BY ReturnSync, ReturnPending DEF CallerLedger
<1>a. RootDebt' = 0 /\ PendingReservation' = 0
  BY ONLY rdone, <1>1 DEF RootDebt, PendingReservation
<1>b. Len(imp') \in Nat /\ Len(reg') \in Nat BY <1>1, SqIs, WG!SeqFacts
<1>c. RawPending' BY ONLY <1>4 DEF CallerLedger
<1>5. pend' = Len(imp') + Len(reg')
  BY ONLY <1>a, <1>b, <1>c DEF RawPending
<1>6. RootTail' /\ UNCHANGED QueuedText
  BY <1>1 DEF RootTail, QueuedText, QueuedRoot, EncRowH, C!AbsRow
<1>7. /\ K(reg, "reg") = ck.reg /\ K(reg, "reg")' = reg'
       /\ SI' = Len(imp') /\ K(pend, "pend")' = pend'
       /\ SR'[Len(reg')] = 0
  BY <1>1, <1>6 DEF K, SI, SR, RootTail, QueuedRoot
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF ExposeResult

====
