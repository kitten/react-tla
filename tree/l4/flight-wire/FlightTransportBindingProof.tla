----------------------- MODULE FlightTransportBindingProof -----------------------
\* LLP 0176 B9: a checked TLAPS proof that, for every size, every state of
\* Spec of the live module FlightIteratorHintsFlush is a transport state
\* TOK(sub, NSub) of FlightEntryTransport, and each step is a transport step
\* with the live count NSub. RIds and NSub have the text of the live modules,
\* which the historical TLAPS runner pinned. The steps are those of
\* FlightIteratorFlushCore. Checked by the historical TLAPS runner.
EXTENDS FlightIteratorFlushCore, TLAPS

TR == INSTANCE FlightEntryTransportProof

RIds(s) == LET r == SelectSeq(s, LAMBDA c : c[1] \in {"R", "P"}) IN
             [k \in 1 .. Len(r) |-> r[k][2]]

NSub == Len(RIds(wire \o sub))

RTest(c) == c[1] \in {"R", "P"}

LEMMA SelType == ASSUME NEW S, NEW s \in Seq(S) PROVE SelectSeq(s, RTest) \in Seq(S)
OBVIOUS

LEMMA RCount == ASSUME NEW S, NEW s \in Seq(S) PROVE Len(RIds(s)) = Len(SelectSeq(s, RTest))
<1>1 SelectSeq(s, RTest) \in Seq(S) BY SelType
<1>2 SelectSeq(s, LAMBDA c : c[1] \in {"R", "P"}) = SelectSeq(s, RTest) BY DEF RTest
<1> QED BY <1>1, <1>2 DEF RIds

LEMMA RCountEmpty == Len(RIds(<<>>)) = 0
<1>1 <<>> \in Seq({}) OBVIOUS
<1> QED BY <1>1, RCount, SelType

\* A chunk adds one to the count when it starts a regular entry.
LEMMA RCountAppend == ASSUME NEW S, NEW s \in Seq(S), NEW c \in S
  PROVE Len(RIds(Append(s, c))) = IF RTest(c) THEN Len(RIds(s)) + 1 ELSE Len(RIds(s))
<1>1 SelectSeq(Append(s, c), RTest)
       = IF RTest(c) THEN Append(SelectSeq(s, RTest), c) ELSE SelectSeq(s, RTest)
  OBVIOUS
<1> QED BY <1>1, SelType, RCount

\* The queue of regular entries a + 1 .. b, in order: no hint chunk, each
\* entry is a pair exactly when it is in RPair, a header is followed by its
\* content and a content follows its header, and each chunk that starts an
\* entry has the ID after the ID of the chunk before it.
RqOK(q, a, b) ==
  /\ q \in Seq(TR!Chunk) /\ a \in Nat /\ b \in Nat
  /\ \A p \in 1 .. Len(q) :
       /\ q[p][1] # "H"
       /\ q[p][1] # "C" => ((q[p][1] = "P") = (q[p][2] \in RPair))
       /\ q[p][1] = "P" => p < Len(q) /\ q[p + 1] = <<"C", q[p][2]>>
       /\ q[p][1] = "C" => p > 1 /\ q[p - 1] = <<"P", q[p][2]>>
       /\ p < Len(q) /\ q[p + 1][1] # "C" => q[p + 1][2] = q[p][2] + 1
  /\ IF q = <<>> THEN b = a ELSE q[1][2] = a + 1 /\ q[Len(q)][2] = b

LEMMA ChunksType == ASSUME NEW k \in Nat
  PROVE /\ Chunks(k + 1) \in Seq(TR!Chunk)
        /\ Len(Chunks(k + 1)) = IF k + 1 \in RPair THEN 2 ELSE 1
        /\ Chunks(k + 1)[1] = IF k + 1 \in RPair THEN <<"P", k + 1>> ELSE <<"R", k + 1>>
        /\ k + 1 \in RPair => Chunks(k + 1)[2] = <<"C", k + 1>>
BY DEF Chunks, TR!Chunk, TR!Tags

\* The next entry pushed joins the end of the queue.
LEMMA QPush == ASSUME NEW q, NEW a, NEW b, RqOK(q, a, b)
  PROVE RqOK(q \o Chunks(b + 1), a, b + 1)
<1> DEFINE c == Chunks(b + 1)
           v == q \o c
<1>0 q \in Seq(TR!Chunk) /\ a \in Nat /\ b \in Nat BY DEF RqOK
<1>1 /\ c \in Seq(TR!Chunk)
     /\ Len(c) = IF b + 1 \in RPair THEN 2 ELSE 1
     /\ c[1] = IF b + 1 \in RPair THEN <<"P", b + 1>> ELSE <<"R", b + 1>>
     /\ b + 1 \in RPair => c[2] = <<"C", b + 1>>
  BY <1>0, ChunksType
<1>2 /\ v \in Seq(TR!Chunk) /\ Len(v) = Len(q) + Len(c)
     /\ \A p \in 1 .. Len(q) : v[p] = q[p]
     /\ \A i \in 1 .. Len(c) : v[Len(q) + i] = c[i]
  BY <1>0, <1>1
<1>3 q # <<>> => q[Len(q)][2] = b /\ q[Len(q)][1] # "P" /\ Len(q) \in 1 .. Len(q)
  BY <1>0 DEF RqOK
<1>4 \A p \in 1 .. Len(v) :
       /\ v[p][1] # "H"
       /\ v[p][1] # "C" => ((v[p][1] = "P") = (v[p][2] \in RPair))
       /\ v[p][1] = "P" => p < Len(v) /\ v[p + 1] = <<"C", v[p][2]>>
       /\ v[p][1] = "C" => p > 1 /\ v[p - 1] = <<"P", v[p][2]>>
       /\ p < Len(v) /\ v[p + 1][1] # "C" => v[p + 1][2] = v[p][2] + 1
  <2> SUFFICES ASSUME NEW p \in 1 .. Len(v)
        PROVE /\ v[p][1] # "H"
              /\ v[p][1] # "C" => ((v[p][1] = "P") = (v[p][2] \in RPair))
              /\ v[p][1] = "P" => p < Len(v) /\ v[p + 1] = <<"C", v[p][2]>>
              /\ v[p][1] = "C" => p > 1 /\ v[p - 1] = <<"P", v[p][2]>>
              /\ p < Len(v) /\ v[p + 1][1] # "C" => v[p + 1][2] = v[p][2] + 1
    OBVIOUS
  <2>1 CASE p < Len(q)
    <3>a /\ q[p][1] # "H"
         /\ q[p][1] # "C" => ((q[p][1] = "P") = (q[p][2] \in RPair))
         /\ q[p][1] = "P" => p < Len(q) /\ q[p + 1] = <<"C", q[p][2]>>
         /\ q[p][1] = "C" => p > 1 /\ q[p - 1] = <<"P", q[p][2]>>
         /\ p < Len(q) /\ q[p + 1][1] # "C" => q[p + 1][2] = q[p][2] + 1
      BY <2>1, <1>0 DEF RqOK
    <3>b v[p] = q[p] /\ v[p + 1] = q[p + 1] /\ (p > 1 => v[p - 1] = q[p - 1]) BY <1>0, <2>1, <1>2
    <3> QED BY <1>0, <1>1, <2>1, <3>a, <3>b, <1>2
  <2>2 CASE p = Len(q)
    <3>a /\ q[p][1] # "H"
         /\ q[p][1] # "C" => ((q[p][1] = "P") = (q[p][2] \in RPair))
         /\ q[p][1] # "P" /\ q[p][2] = b
         /\ q[p][1] = "C" => p > 1 /\ q[p - 1] = <<"P", q[p][2]>>
      BY <2>2, <1>0, <1>3 DEF RqOK
    <3>b v[p] = q[p] /\ v[p + 1] = c[1] /\ (p > 1 => v[p - 1] = q[p - 1]) BY <1>0, <2>2, <1>1, <1>2
    <3> QED BY <1>0, <2>2, <3>a, <3>b, <1>1, <1>2
  <2>3 CASE p > Len(q)
    <3> DEFINE i == p - Len(q)
    <3>a i \in 1 .. Len(c) /\ v[p] = c[i] BY <1>0, <2>3, <1>1, <1>2
    <3>b i = 1 /\ q # <<>> => v[p - 1] = q[Len(q)] BY <2>3, <1>0, <1>2
    <3>c i = 2 => v[p - 1] = c[1] BY <1>0, <2>3, <1>1, <1>2
    <3>d i = 1 /\ i < Len(c) => v[p + 1] = c[2] BY <1>0, <2>3, <1>1, <1>2
    <3> QED BY <1>0, <2>3, <3>a, <3>b, <3>c, <3>d, <1>1, <1>2
  <2> QED BY <1>0, <2>1, <2>2, <2>3
<1>5 IF v = <<>> THEN b + 1 = a ELSE v[1][2] = a + 1 /\ v[Len(v)][2] = b + 1
  <2>1 v # <<>> /\ v[Len(v)] = c[Len(c)] BY <1>0, <1>1, <1>2
  <2>2 c[Len(c)][2] = b + 1 BY <1>0, <1>1
  <2>3 q = <<>> => v[1] = c[1] /\ a = b BY <1>0, <1>1, <1>2 DEF RqOK
  <2>4 q # <<>> => v[1] = q[1] /\ q[1][2] = a + 1 BY <1>0, <1>2 DEF RqOK
  <2> QED BY <1>0, <1>1, <2>1, <2>2, <2>3, <2>4
<1> QED BY <1>0, <1>2, <1>4, <1>5 DEF RqOK

\* The regular loop takes the head entry of the queue: the entry a + 1.
LEMMA QPop == ASSUME NEW q, NEW a, NEW b, RqOK(q, a, b), q # <<>>,
                     NEW w, w = IF Head(q)[1] = "P" THEN 2 ELSE 1
  PROVE /\ w <= Len(q)
        /\ SubSeq(q, 1, w) = Chunks(a + 1)
        /\ RqOK(SubSeq(q, w + 1, Len(q)), a + 1, b)
<1>0 q \in Seq(TR!Chunk) /\ a \in Nat /\ b \in Nat /\ Len(q) >= 1 BY DEF RqOK
<1> DEFINE r == SubSeq(q, w + 1, Len(q))
<1>1 q[1][1] \in {"R", "P"} /\ q[1][2] = a + 1 /\ ((q[1][1] = "P") = (a + 1 \in RPair))
  BY <1>0 DEF RqOK, TR!Chunk, TR!Tags
<1>2 q[1][1] = "P" => Len(q) >= 2 /\ q[2] = <<"C", a + 1>> BY <1>0, <1>1 DEF RqOK
<1>3 w \in 1 .. Len(q) /\ (w = 2 <=> q[1][1] = "P") BY <1>0, <1>1, <1>2
<1>4 SubSeq(q, 1, w) = Chunks(a + 1)
  <2>1 CASE q[1][1] = "P"
    <3>1 SubSeq(q, 1, w) = <<q[1], q[2]>> BY <1>0, <1>3, <2>1
    <3>2 q[1] = <<"P", a + 1>> BY <1>0, <1>1, <2>1 DEF TR!Chunk
    <3> QED BY <1>0, <1>1, <1>2, <2>1, <3>1, <3>2 DEF Chunks
  <2>2 CASE q[1][1] # "P"
    <3>1 SubSeq(q, 1, w) = <<q[1]>> BY <1>0, <1>3, <2>2
    <3>2 q[1] = <<"R", a + 1>> BY <1>0, <1>1, <2>2 DEF TR!Chunk
    <3> QED BY <1>0, <1>1, <2>2, <3>1, <3>2 DEF Chunks
  <2> QED BY <1>0, <2>1, <2>2
<1>5 /\ r \in Seq(TR!Chunk) /\ Len(r) = Len(q) - w
     /\ \A i \in 1 .. Len(r) : r[i] = q[i + w]
  BY <1>0, <1>3
<1>6 q[w][2] = a + 1 BY <1>0, <1>1, <1>2, <1>3
<1>7 w < Len(q) => q[w + 1][1] # "C"
  <2>1 w < Len(q) /\ q[w + 1][1] = "C" => q[w][1] = "P" BY <1>0, <1>3 DEF RqOK
  <2>2 w = 2 => q[2][1] = "C" BY <1>0, <1>2, <1>3
  <2> QED BY <1>0, <1>1, <1>3, <2>1, <2>2
<1>8 \A i \in 1 .. Len(r) :
       /\ r[i][1] # "H"
       /\ r[i][1] # "C" => ((r[i][1] = "P") = (r[i][2] \in RPair))
       /\ r[i][1] = "P" => i < Len(r) /\ r[i + 1] = <<"C", r[i][2]>>
       /\ r[i][1] = "C" => i > 1 /\ r[i - 1] = <<"P", r[i][2]>>
       /\ i < Len(r) /\ r[i + 1][1] # "C" => r[i + 1][2] = r[i][2] + 1
  <2> SUFFICES ASSUME NEW i \in 1 .. Len(r)
        PROVE /\ r[i][1] # "H"
              /\ r[i][1] # "C" => ((r[i][1] = "P") = (r[i][2] \in RPair))
              /\ r[i][1] = "P" => i < Len(r) /\ r[i + 1] = <<"C", r[i][2]>>
              /\ r[i][1] = "C" => i > 1 /\ r[i - 1] = <<"P", r[i][2]>>
              /\ i < Len(r) /\ r[i + 1][1] # "C" => r[i + 1][2] = r[i][2] + 1
    OBVIOUS
  <2> DEFINE p == i + w
  <2>0 p \in 1 .. Len(q) /\ r[i] = q[p] BY <1>0, <1>3, <1>5
  <2>a /\ q[p][1] # "H"
       /\ q[p][1] # "C" => ((q[p][1] = "P") = (q[p][2] \in RPair))
       /\ q[p][1] = "P" => p < Len(q) /\ q[p + 1] = <<"C", q[p][2]>>
       /\ q[p][1] = "C" => p > 1 /\ q[p - 1] = <<"P", q[p][2]>>
       /\ p < Len(q) /\ q[p + 1][1] # "C" => q[p + 1][2] = q[p][2] + 1
    BY <2>0, <1>0 DEF RqOK
  <2>b i < Len(r) => r[i + 1] = q[p + 1] /\ p < Len(q) BY <1>0, <1>3, <1>5
  <2>c i > 1 => r[i - 1] = q[p - 1] BY <1>0, <1>3, <1>5
  <2>d i = 1 => q[p][1] # "C" BY <1>0, <1>3, <1>7
  <2> QED BY <1>0, <2>0, <2>a, <2>b, <2>c, <2>d, <1>5
<1>9 IF r = <<>> THEN b = a + 1 ELSE r[1][2] = a + 2 /\ r[Len(r)][2] = b
  <2>1 q[Len(q)][2] = b BY <1>0 DEF RqOK
  <2>2 r = <<>> => Len(q) = w BY <1>0, <1>3, <1>5
  <2>3 r # <<>> => r[1] = q[w + 1] /\ q[w + 1][2] = q[w][2] + 1 /\ r[Len(r)] = q[Len(q)]
    <3>1 r # <<>> => w < Len(q) BY <1>0, <1>3, <1>5
    <3>2 w < Len(q) => q[w + 1][2] = q[w][2] + 1 BY <1>0, <1>3, <1>7 DEF RqOK
    <3> QED BY <1>0, <1>3, <1>5, <3>1, <3>2
  <2> QED BY <1>6, <2>1, <2>2, <2>3, <1>0
<1> QED BY <1>0, <1>3, <1>4, <1>5, <1>8, <1>9 DEF RqOK

\* The binding: the live state is a transport state with the live count
\* NSub, and the queue holds the entries NSub + 1 .. reg.
BInv ==
  /\ TR!TOK(sub, NSub)
  /\ RqOK(rq, NSub, reg)
  /\ hq \in Seq(Nat \ {0}) /\ pc \in Nat \ {0}
  /\ Idle => sub = <<>>

THEOREM InitB == Init => BInv
<1> SUFFICES ASSUME Init PROVE BInv OBVIOUS
<1>1 wire \o sub = <<>> BY DEF Init
<1>2 NSub = 0 BY <1>1, RCountEmpty DEF NSub
<1>3 TR!TOK(<<>>, 0) BY TR!TInit DEF Init
<1>4 RqOK(<<>>, 0, 0) BY DEF RqOK
<1> QED BY <1>2, <1>3, <1>4 DEF Init, BInv, Idle

\* The facts of BInv that the steps use.
LEMMA BFacts == ASSUME BInv
  PROVE /\ wire \in Seq(TR!Chunk) /\ sub \in Seq(TR!Chunk) /\ wire \o sub \in Seq(TR!Chunk)
        /\ NSub \in Nat /\ RqOK(rq, NSub, reg) /\ reg \in Nat
        /\ hq \in Seq(Nat \ {0}) /\ pc \in Nat \ {0}
BY DEF BInv, TR!TOK, RqOK

\* A step that keeps wire, sub, rq and reg keeps the count and the queue.
LEMMA KeepB == ASSUME BInv, wire' = wire, sub' = sub, rd' = rd, dec' = dec, rq' = rq,
                      reg' = reg, hq' \in Seq(Nat \ {0}), pc' \in Nat \ {0},
                      Idle' => sub' = <<>>
  PROVE TR!TStep(sub, sub', NSub, NSub') /\ BInv'
<1>1 NSub' = NSub BY DEF NSub
<1>2 TR!TStep(sub, sub', NSub, NSub') BY <1>1 DEF TR!TStep
<1>3 TR!TOK(sub, NSub)' BY <1>1, <1>2, TR!TransportStep DEF BInv
<1> QED BY <1>1, <1>2, <1>3 DEF BInv

\* A step that queues the next entry keeps the count.
LEMMA QueueB == ASSUME BInv, QueueRow, wire' = wire, sub' = sub, rd' = rd, dec' = dec,
                       hq' = hq, pc' = pc, fl' = fl
  PROVE TR!TStep(sub, sub', NSub, NSub') /\ BInv'
<1>0 RqOK(rq, NSub, reg) BY BFacts
<1>1 NSub' = NSub BY DEF NSub
<1>2 TR!TStep(sub, sub', NSub, NSub') BY <1>1 DEF TR!TStep
<1>3 TR!TOK(sub, NSub)' BY <1>1, <1>2, TR!TransportStep DEF BInv
<1>4 RqOK(rq', NSub', reg') BY <1>0, <1>1, QPush DEF QueueRow
<1> QED BY <1>1, <1>2, <1>3, <1>4 DEF BInv, Idle

\* Each live step is a transport step with the live count.
THEOREM StepB == ASSUME BInv, [Next]_vars
  PROVE TR!TStep(sub, sub', NSub, NSub') /\ BInv'
<1> DEFINE w == wire \o sub
<1>0 /\ wire \in Seq(TR!Chunk) /\ sub \in Seq(TR!Chunk) /\ w \in Seq(TR!Chunk)
     /\ NSub \in Nat /\ RqOK(rq, NSub, reg) /\ reg \in Nat
     /\ hq \in Seq(Nat \ {0}) /\ pc \in Nat \ {0}
  BY BFacts
<1>1 CASE UNCHANGED vars BY <1>1, <1>0, KeepB DEF vars, BInv, Idle
<1>2 CASE StartRender BY <1>2, KeepB, <1>0 DEF StartRender, FlushVars, BInv, Idle
<1>3 CASE Call
  <2>1 hq' \in Seq(Nat \ {0}) /\ pc' \in Nat \ {0} BY <1>3, <1>0 DEF Call
  <2> QED BY <1>3, KeepB, <2>1 DEF Call, FlushVars, BInv, Idle
<1>4 CASE RootRow BY <1>4, QueueB DEF RootRow, FlushVars
<1>5 CASE Push BY <1>5, QueueB DEF Push, FlushVars
<1>6 CASE Pipe BY <1>6, KeepB, <1>0 DEF Pipe, FlushVars, BInv, Idle
<1>7 CASE Begin
  <2>1 sub = <<>> /\ sub' = <<>> BY <1>7 DEF Begin, BInv
  <2> QED BY <1>7, KeepB, <1>0, <2>1 DEF Begin, Idle
<1>8 CASE HintEntry
  <2> DEFINE h == <<"H", Head(hq)>>
  <2>1 hq # <<>> /\ Head(hq) \in Nat \ {0} /\ Tail(hq) \in Seq(Nat \ {0}) BY <1>8, <1>0 DEF HintEntry
  <2>2 h \in TR!Chunk /\ ~RTest(h) BY <2>1 DEF TR!Chunk, TR!Tags, RTest
  <2>3a sub' = sub \o <<h>> BY <1>8 DEF HintEntry, Entry
  <2>3b UNCHANGED <<wire, rd, dec, rq, reg, pc>> BY <1>8 DEF HintEntry
  <2>3c fl' # "idle" BY <1>8 DEF HintEntry, Entry
  <2>3 sub' = Append(sub, h) /\ UNCHANGED <<wire, rd, dec, rq, reg, pc>> /\ fl' # "idle"
    BY <1>0, <2>2, <2>3a, <2>3b, <2>3c
  <2>4 wire' \o sub' = Append(w, h) BY <1>0, <2>2, <2>3
  <2>5 NSub' = NSub BY <1>0, <2>2, <2>4, RCountAppend DEF NSub
  <2>6 TR!TStep(sub, sub', NSub, NSub')
    <3>1 sub' # <<>> /\ sub'[Len(sub')] = h BY <1>0, <2>3
    <3> QED BY <2>1, <2>3, <2>5, <3>1 DEF TR!TStep
  <2>7 TR!TOK(sub, NSub)' BY <2>6, TR!TransportStep DEF BInv
  <2> QED BY <1>0, <2>1, <2>3, <2>5, <2>6, <2>7, <1>8 DEF HintEntry, BInv, Idle
<1>9 CASE HintDone BY <1>9, KeepB, <1>0 DEF HintDone, BInv, Idle
<1>10 CASE RegEntry
  <2> DEFINE cs == SubSeq(rq, 1, Width)
  <2>1 rq # <<>> /\ Width = IF Head(rq)[1] = "P" THEN 2 ELSE 1 BY <1>10 DEF RegEntry, Width
  <2>2 /\ cs = Chunks(NSub + 1)
       /\ RqOK(SubSeq(rq, Width + 1, Len(rq)), NSub + 1, reg)
    BY <1>0, <2>1, QPop
  <2>3 /\ sub' = sub \o cs /\ rq' = SubSeq(rq, Width + 1, Len(rq))
       /\ UNCHANGED <<wire, rd, dec, reg, hq, pc>> /\ fl' # "idle"
    BY <1>10 DEF RegEntry, Entry
  <2>4 NSub' = NSub + 1
    <3>1 CASE NSub + 1 \in RPair
      <4>1 cs = <<<<"P", NSub + 1>>, <<"C", NSub + 1>>>> BY <2>2, <3>1 DEF Chunks
      <4>2 wire' \o sub' = Append(Append(w, <<"P", NSub + 1>>), <<"C", NSub + 1>>)
        <5>1 cs \in Seq(TR!Chunk) BY <1>0, <4>1 DEF TR!Chunk, TR!Tags
        <5>2 wire' \o sub' = w \o cs BY <1>0, <2>3, <5>1
        <5> QED BY <1>0, <4>1, <5>1, <5>2
      <4>3 <<"P", NSub + 1>> \in TR!Chunk /\ <<"C", NSub + 1>> \in TR!Chunk
           /\ Append(w, <<"P", NSub + 1>>) \in Seq(TR!Chunk)
        BY <1>0 DEF TR!Chunk, TR!Tags
      <4>4 Len(RIds(Append(w, <<"P", NSub + 1>>))) = NSub + 1
        BY <1>0, <4>3, RCountAppend DEF RTest, NSub
      <4> QED BY <4>2, <4>3, <4>4, RCountAppend DEF RTest, NSub
    <3>2 CASE NSub + 1 \notin RPair
      <4>1 cs = <<<<"R", NSub + 1>>>> BY <2>2, <3>2 DEF Chunks
      <4>2 wire' \o sub' = Append(w, <<"R", NSub + 1>>)
        <5>1 cs \in Seq(TR!Chunk) BY <1>0, <4>1 DEF TR!Chunk, TR!Tags
        <5>2 wire' \o sub' = w \o cs BY <1>0, <2>3, <5>1
        <5> QED BY <1>0, <4>1, <5>1, <5>2
      <4>3 <<"R", NSub + 1>> \in TR!Chunk BY <1>0 DEF TR!Chunk, TR!Tags
      <4> QED BY <1>0, <4>2, <4>3, RCountAppend DEF RTest, NSub
    <3> QED BY <3>1, <3>2
  <2>5 TR!TStep(sub, sub', NSub, NSub') BY <2>2, <2>3, <2>4 DEF TR!TStep, TR!Chunks, Chunks
  <2>6 TR!TOK(sub, NSub)' BY <2>5, TR!TransportStep DEF BInv
  <2> QED BY <1>0, <2>2, <2>3, <2>4, <2>5, <2>6 DEF BInv, Idle
<1>11 CASE RegDone BY <1>11, KeepB, <1>0 DEF RegDone, BInv, Idle
<1>12 CASE End
  <2>1 /\ wire' = wire \o sub /\ sub' = <<>> /\ UNCHANGED <<rd, dec, rq, reg, hq, pc>>
    BY <1>12 DEF End
  <2>2 wire' \o sub' = w BY <1>0, <2>1
  <2>3 NSub' = NSub BY <2>2 DEF NSub
  <2>4 TR!TStep(sub, sub', NSub, NSub') BY <2>1, <2>3 DEF TR!TStep
  <2>5 TR!TOK(sub, NSub)' BY <2>4, TR!TransportStep DEF BInv
  <2> QED BY <1>0, <2>1, <2>3, <2>4, <2>5 DEF BInv, Idle
<1>13 CASE Drain BY <1>13, KeepB, <1>0 DEF Drain, FlushVars, BInv, Idle
<1>14 CASE Read
  <2>1 TR!DRead /\ UNCHANGED <<wire, sub, rq, reg, hq, pc, fl>>
    BY <1>14 DEF Read, TR!DRead, Lead, TR!Lead, FlushVars
  <2>2 NSub' = NSub BY <2>1 DEF NSub
  <2>3 TR!TStep(sub, sub', NSub, NSub') BY <2>1, <2>2 DEF TR!TStep
  <2>4 TR!TOK(sub, NSub)' BY <2>3, TR!TransportStep DEF BInv
  <2> QED BY <1>0, <2>1, <2>2, <2>3, <2>4 DEF BInv, Idle
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10, <1>11,
  <1>12, <1>13, <1>14 DEF Next

\* The transport state of every live state has the live count NSub.
THEOREM SubmittedIndex == ASSUME BInv, NEW n, TR!TOK(sub, n) PROVE n = NSub
<1>1 TR!Last(wire \o sub, Len(wire \o sub), n) /\ TR!Last(wire \o sub, Len(wire \o sub), NSub)
     /\ Len(wire \o sub) \in Nat
  BY DEF TR!TOK, BInv
<1> QED BY <1>1, TR!LastUnique

THEOREM LiveBinding == Spec => /\ [](TR!TOK(sub, NSub))
                               /\ [][TR!TStep(sub, sub', NSub, NSub')]_vars
<1>1 Spec => []BInv
  <2>1 BInv /\ [Next]_vars => BInv' BY StepB
  <2> QED BY InitB, <2>1, PTL DEF Spec
<1>2 BInv /\ [Next]_vars => TR!TStep(sub, sub', NSub, NSub') BY StepB
<1>3 BInv => TR!TOK(sub, NSub) BY DEF BInv
<1> QED BY <1>1, <1>2, <1>3, PTL DEF Spec

\* Tie the submitted count to the actual ordered IDs, not just a prefix
\* of the same length. Only regular submissions extend this sequence.
LEMMA IdsAppend == ASSUME NEW w \in Seq(TR!Chunk), NEW c \in TR!Chunk
  PROVE RIds(Append(w, c)) = IF RTest(c) THEN Append(RIds(w), c[2]) ELSE RIds(w)
<1> DEFINE r == SelectSeq(w, RTest)
           t == SelectSeq(Append(w, c), RTest)
<1>1 r \in Seq(TR!Chunk) BY SelType
<1>2 t = IF RTest(c) THEN Append(r, c) ELSE r OBVIOUS
<1>3 RIds(w) = [k \in 1 .. Len(r) |-> r[k][2]]
     /\ RIds(Append(w, c)) = [k \in 1 .. Len(t) |-> t[k][2]]
  BY DEF RIds, RTest
<1>4 CASE ~RTest(c) BY <1>2, <1>3, <1>4
<1>5 CASE RTest(c)
  <2>1 Len(RIds(w)) = Len(r) BY <1>1, <1>3
  <2>2 Len(t) = Len(r) + 1 /\ t[Len(t)] = c
       /\ \A j \in 1 .. Len(r) : t[j] = r[j]
    BY <1>1, <1>2, <1>5
  <2> DEFINE v == Append(RIds(w), c[2])
  <2>3 RIds(w) \in Seq(Nat) BY <1>1, <1>3 DEF TR!Chunk, TR!Tags
  <2>4 c[2] \in Nat BY DEF TR!Chunk, TR!Tags
  <2>5 v \in Seq(Nat) /\ Len(v) = Len(t)
    /\ v[Len(t)] = c[2] /\ \A j \in 1 .. Len(r) : v[j] = RIds(w)[j]
    BY <2>1, <2>2, <2>3, <2>4
  <2>6 \A j \in 1 .. Len(t) : v[j] = t[j][2]
    BY <1>3, <2>2, <2>5
  <2> QED BY <1>3, <1>5, <2>5, <2>6
<1> QED BY <1>4, <1>5

LEMMA IdsEntry == ASSUME NEW w \in Seq(TR!Chunk), NEW m \in Nat
  PROVE RIds(w \o TR!Chunks(m + 1)) = Append(RIds(w), m + 1)
<1> DEFINE k == m + 1
<1>0 TR!Chunks(k) \in Seq(TR!Chunk) BY ChunksType DEF k, Chunks, TR!Chunks
<1>1 CASE k \in RPair
  <2> DEFINE p == <<"P", k>>
             c == <<"C", k>>
  <2>1 TR!Chunks(k) = <<p, c>> BY <1>1 DEF TR!Chunks, p, c
  <2>2 p \in TR!Chunk /\ c \in TR!Chunk BY <1>0, <2>1
  <2>3 RTest(p) /\ ~RTest(c) BY DEF p, c, RTest
  <2>4 w \o TR!Chunks(k) = Append(Append(w, p), c) /\ Append(w, p) \in Seq(TR!Chunk)
    BY <2>1, <2>2
  <2> QED BY <2>2, <2>3, <2>4, IdsAppend DEF p, k
<1>2 CASE k \notin RPair
  <2>1 TR!Chunks(k) = <<<<"R", k>>>> BY <1>2 DEF TR!Chunks
  <2>2 <<"R", k>> \in TR!Chunk BY <1>0, <2>1
  <2>3 RTest(<<"R", k>>) BY DEF RTest
  <2>4 w \o TR!Chunks(k) = Append(w, <<"R", k>>) BY <2>1, <2>2
  <2> QED BY <2>2, <2>3, <2>4, IdsAppend DEF k
<1> QED BY <1>1, <1>2

IdsInOrder == RIds(wire \o sub) = [k \in 1 .. NSub |-> k]

LEMMA StepIds == ASSUME TR!TOK(sub, NSub), TR!TStep(sub, sub', NSub, NSub'), IdsInOrder
  PROVE IdsInOrder'
<1> DEFINE w == wire \o sub
           v == wire' \o sub'
           n == NSub
<1>1 wire \in Seq(TR!Chunk) /\ sub \in Seq(TR!Chunk) /\ w \in Seq(TR!Chunk) /\ n \in Nat
  BY DEF TR!TOK
<1>2 CASE v = w BY <1>2 DEF IdsInOrder, NSub
<1>3 CASE /\ UNCHANGED wire /\ n' = n /\ sub' # <<>>
          /\ sub'[Len(sub')][2] \in Nat \ {0}
          /\ sub' = Append(sub, <<"H", sub'[Len(sub')][2]>>)
  <2> DEFINE h == <<"H", sub'[Len(sub')][2]>>
  <2>1 h \in TR!Chunk /\ ~RTest(h) BY <1>3 DEF TR!Chunk, TR!Tags, RTest
  <2>2 v = Append(w, h) BY <1>1, <1>3, <2>1
  <2> QED BY <1>3, <1>1, <2>1, <2>2, IdsAppend DEF IdsInOrder
<1>4 CASE UNCHANGED wire /\ sub' = sub \o TR!Chunks(n + 1) /\ n' = n + 1
  <2>1 TR!Chunks(n + 1) \in Seq(TR!Chunk) BY <1>1 DEF TR!Chunks, TR!Chunk, TR!Tags
  <2>2 v = w \o TR!Chunks(n + 1) BY <1>1, <1>4, <2>1
  <2> DEFINE d == [k \in 1 .. n |-> k]
  <2>3a d \in Seq(Nat) /\ Len(d) = n BY <1>1 DEF d
  <2>3 Append(d, n + 1) = [k \in 1 .. n + 1 |-> k] BY <2>3a, TR!AppendIds DEF d
  <2> QED BY <1>1, <1>4, <2>2, <2>3, IdsEntry DEF IdsInOrder, d
<1> QED BY <1>1, <1>2, <1>3, <1>4 DEF TR!TStep

THEOREM LiveSubmittedIds == Spec => []IdsInOrder
<1>1 Init => IdsInOrder
  <2>1 Init => wire \o sub = <<>> BY DEF Init
  <2>2 RIds(<<>>) = <<>>
    <3>1 SelectSeq(<<>>, LAMBDA c : c[1] \in {"R", "P"}) = <<>> OBVIOUS
    <3> QED BY <3>1 DEF RIds
  <2> QED BY <2>1, <2>2 DEF IdsInOrder, NSub
<1>2 TR!TOK(sub, NSub) /\ [TR!TStep(sub, sub', NSub, NSub')]_vars /\ IdsInOrder => IdsInOrder'
  BY StepIds DEF vars, IdsInOrder, NSub
<1> QED BY <1>1, <1>2, LiveBinding, PTL DEF Spec

=============================================================================
