---- MODULE RootInputDeletion ----
EXTENDS Integers

\* Independent of the paired runtime proof. For FlightScalarRunWake,
\* NP = 0, so A!Order[j] = Slot(j), A!Slots = Slots(NF), and
\* C!SymVals = SymVals(Pool). Take NFb = n, NFs = m, bin = input,
\* sin = Small(input,sel), kept = Keep(sel), pos = Pos(sel).
\* Pool is unchanged. This construction neither uses nor gives a cutoff.

\* Pure family H input construction. sel enumerates the retained original
\* indices, not the original slots or their allocated IDs.
Idx(n) == 1 .. n
Slot(j) == <<"f", j>>
Slots(n) == {Slot(j) : j \in Idx(n)}
SymVal(k) == [k |-> "sym", c |-> k]
SymVals(pool) == {SymVal(k) : k \in pool}
Desc(input,j) == input[Slot(j)].c
Input(n,pool,input) == input \in [Slots(n) -> SymVals(pool)]

Ordered(n,sel) ==
  /\ \E m \in Nat \ {0} : sel \in [Idx(m) -> Idx(n)]
  /\ \A a,b \in DOMAIN sel : a < b => sel[a] < sel[b]
Keep(sel) == {sel[a] : a \in DOMAIN sel}
At(sel,j) == CHOOSE a \in DOMAIN sel : sel[a] = j
Pos(sel) == [j \in Keep(sel) |-> At(sel,j)]
Small(input,sel) ==
  [s \in {Slot(a) : a \in DOMAIN sel} |-> input[Slot(sel[s[2]])]]

LEMMA OrderReflects ==
  ASSUME NEW n, NEW sel, Ordered(n,sel), NEW a \in DOMAIN sel, NEW b \in DOMAIN sel
  PROVE /\ a < b <=> sel[a] < sel[b]
        /\ a = b <=> sel[a] = sel[b]
<1>1. PICK m \in Nat \ {0} : sel \in [Idx(m) -> Idx(n)] BY DEF Ordered
<1>2. a \in Int /\ b \in Int /\ sel[a] \in Int /\ sel[b] \in Int
  BY <1>1 DEF Idx
<1>3. /\ a < b => sel[a] < sel[b]
      /\ b < a => sel[b] < sel[a]
  BY DEF Ordered
<1>. QED BY <1>2, <1>3

LEMMA Position ==
  ASSUME NEW n, NEW sel, Ordered(n,sel)
  PROVE /\ \A a \in DOMAIN sel : Pos(sel)[sel[a]] = a
        /\ \A j \in Keep(sel) :
              /\ Pos(sel)[j] \in DOMAIN sel
              /\ sel[Pos(sel)[j]] = j
        /\ \A i,j \in Keep(sel) : i < j => Pos(sel)[i] < Pos(sel)[j]
<1>1. \A a,b \in DOMAIN sel : sel[a] = sel[b] => a = b BY OrderReflects
<1>2. \A j \in Keep(sel) : At(sel,j) \in DOMAIN sel /\ sel[At(sel,j)] = j
  BY DEF Keep, At
<1>3. \A a \in DOMAIN sel : sel[a] \in Keep(sel) BY DEF Keep
<1>4. \A a \in DOMAIN sel : Pos(sel)[sel[a]] = a
  BY <1>1, <1>2, <1>3 DEF Pos
<1>5. ASSUME NEW i \in Keep(sel), NEW j \in Keep(sel), i < j
      PROVE Pos(sel)[i] < Pos(sel)[j]
  <2>1. /\ Pos(sel)[i] \in DOMAIN sel /\ Pos(sel)[j] \in DOMAIN sel
        /\ sel[Pos(sel)[i]] = i /\ sel[Pos(sel)[j]] = j
    BY <1>2 DEF Pos
  <2>. QED BY <1>5, <2>1, OrderReflects
<1>. QED BY <1>2, <1>4, <1>5 DEF Pos

LEMMA PositionMap ==
  ASSUME NEW n, NEW m, NEW sel, Ordered(n,sel), DOMAIN sel = Idx(m)
  PROVE /\ Keep(sel) \subseteq Idx(n)
        /\ Pos(sel) \in [Keep(sel) -> Idx(m)]
        /\ \A a \in Idx(m) : \E j \in Keep(sel) : Pos(sel)[j] = a
<1>1. Keep(sel) \subseteq Idx(n) BY DEF Ordered, Keep
<1>2. \A j \in Keep(sel) : Pos(sel)[j] \in Idx(m) BY Position
<1>3. Pos(sel) \in [Keep(sel) -> Idx(m)] BY <1>2 DEF Pos
<1>4. ASSUME NEW a \in Idx(m) PROVE \E j \in Keep(sel) : Pos(sel)[j] = a
  <2>1. sel[a] \in Keep(sel) BY DEF Keep
  <2>2. Pos(sel)[sel[a]] = a BY Position
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>3, <1>4

LEMMA ExactInput ==
  ASSUME NEW n, NEW m, NEW pool, NEW input, NEW sel, Ordered(n,sel),
         DOMAIN sel = Idx(m), Input(n,pool,input)
  PROVE /\ Input(m,pool,Small(input,sel))
        /\ \A a \in DOMAIN sel : Small(input,sel)[Slot(a)] = input[Slot(sel[a])]
        /\ \A j \in Keep(sel) :
               Small(input,sel)[Slot(Pos(sel)[j])] = input[Slot(j)]
<1>1. \A a \in DOMAIN sel : Small(input,sel)[Slot(a)] = input[Slot(sel[a])]
  BY DEF Small, Slot
<1>2. \A a \in DOMAIN sel : input[Slot(sel[a])] \in SymVals(pool)
  BY DEF Ordered, Input, Slots
<1>3. DOMAIN Small(input,sel) = Slots(m) BY DEF Small, Slots
<1>4. ASSUME NEW s \in Slots(m) PROVE Small(input,sel)[s] \in SymVals(pool)
  <2>1. PICK a \in Idx(m) : s = Slot(a) BY DEF Slots
  <2>. QED BY <2>1, <1>1, <1>2
<1>5. \A j \in Keep(sel) :
        Pos(sel)[j] \in DOMAIN sel /\ sel[Pos(sel)[j]] = j
  BY Position
<1>6. Input(m,pool,Small(input,sel))
  BY <1>3, <1>4 DEF Input, Small
<1>7. ASSUME NEW j \in Keep(sel)
      PROVE Small(input,sel)[Slot(Pos(sel)[j])] = input[Slot(j)]
  <2>1. Pos(sel)[j] \in DOMAIN sel /\ sel[Pos(sel)[j]] = j BY <1>5
  <2>. QED BY <1>1, <2>1
<1>. QED BY <1>1, <1>6, <1>7

\* This gives KeptSources with vr the identity on the pool, without
\* identifying positional selectors, field slots and reference IDs.
LEMMA ExactDescription ==
  ASSUME NEW n, NEW m, NEW pool, NEW input, NEW sel, Ordered(n,sel),
         DOMAIN sel = Idx(m), Input(n,pool,input)
  PROVE \A j \in Keep(sel) :
    Desc(Small(input,sel),Pos(sel)[j]) = [k \in pool |-> k][Desc(input,j)]
<1>1. \A j \in Keep(sel) : j \in Idx(n)
  BY DEF Keep, Ordered
<1>2. \A j \in Keep(sel) : Desc(input,j) \in pool
  BY <1>1 DEF Input, Slots, SymVals, Desc, SymVal
<1>3. \A j \in Keep(sel) :
    Small(input,sel)[Slot(Pos(sel)[j])] = input[Slot(j)]
  BY ExactInput
<1>. QED BY <1>2, <1>3 DEF Desc

FirstAt(input,j,indices) ==
  j \in indices /\ \A i \in indices : i < j => Desc(input,i) # Desc(input,j)
FirstClosed(n,input,sel) ==
  \A j \in Keep(sel) :
    \E i \in Keep(sel) : i <= j /\ Desc(input,i) = Desc(input,j)
                         /\ FirstAt(input,i,Idx(n))

\* The first retained occurrence maps to the first small occurrence
\* without K2. Only with K2 can it stand for the original first.
LEMMA FirstKept ==
  ASSUME NEW n, NEW m, NEW pool, NEW input, NEW sel, Ordered(n,sel),
         DOMAIN sel = Idx(m), Input(n,pool,input), NEW a \in DOMAIN sel
  PROVE FirstAt(Small(input,sel),a,DOMAIN sel) <=>
        FirstAt(input,sel[a],Keep(sel))
<1>1. \A b \in DOMAIN sel : Desc(Small(input,sel),b) = Desc(input,sel[b])
  <2>1. \A b \in DOMAIN sel : Small(input,sel)[Slot(b)] = input[Slot(sel[b])]
    BY ExactInput
  <2>. QED BY <2>1 DEF Desc
<1>2. \A b \in DOMAIN sel : b < a <=> sel[b] < sel[a] BY OrderReflects
<1>3. sel[a] \in Keep(sel) BY DEF Keep
<1>4. ASSUME FirstAt(Small(input,sel),a,DOMAIN sel)
      PROVE FirstAt(input,sel[a],Keep(sel))
  <2>1. ASSUME NEW j \in Keep(sel), j < sel[a]
        PROVE Desc(input,j) # Desc(input,sel[a])
    <3>1. PICK b \in DOMAIN sel : sel[b] = j BY DEF Keep
    <3>2. b < a BY <2>1, <3>1, <1>2
    <3>. QED BY <1>1, <1>4, <3>1, <3>2 DEF FirstAt
  <2>. QED BY <1>3, <2>1 DEF FirstAt
<1>5. ASSUME FirstAt(input,sel[a],Keep(sel))
      PROVE FirstAt(Small(input,sel),a,DOMAIN sel)
  <2>1. ASSUME NEW b \in DOMAIN sel, b < a
        PROVE Desc(Small(input,sel),b) # Desc(Small(input,sel),a)
    <3>1. sel[b] \in Keep(sel) /\ sel[b] < sel[a] BY <1>2, <2>1 DEF Keep
    <3>. QED BY <1>1, <1>5, <3>1 DEF FirstAt
  <2>. QED BY <2>1 DEF FirstAt
<1>. QED BY <1>4, <1>5

LEMMA FirstOriginal ==
  ASSUME NEW n, NEW input, NEW sel, Ordered(n,sel), FirstClosed(n,input,sel),
         NEW j \in Keep(sel)
  PROVE FirstAt(input,j,Keep(sel)) <=> FirstAt(input,j,Idx(n))
<1>1. Keep(sel) \subseteq Idx(n) BY DEF Keep, Ordered
<1>2. PICK i \in Keep(sel) : i <= j /\ Desc(input,i) = Desc(input,j)
       /\ FirstAt(input,i,Idx(n)) BY DEF FirstClosed
<1>3. FirstAt(input,j,Keep(sel)) => j = i BY <1>2 DEF FirstAt
<1>. QED BY <1>1, <1>2, <1>3 DEF FirstAt

\* Static authored-row witness. A is a supplied ID function indexed by
\* physical descriptions, NOT a map generated by the allocator here.
SourceSym(k) == [d |-> k, reg |-> TRUE]
RefTok(i) == [t |-> "ref", k |-> "sym", c |-> 0, id |-> i]
Written(A) == [s \in {SourceSym(k) : k \in DOMAIN A} |-> A[s.d]]
Tokens(indices,input,A) ==
  {<<Slot(j),RefTok(A[Desc(input,j)])>> : j \in indices}
Authored(indices,input,ws,toks,j) ==
  /\ \A i \in indices : \E e \in toks : e[1] = Slot(i)
  /\ SourceSym(Desc(input,j)) \in DOMAIN ws
  /\ \A e \in toks : e[1] = Slot(j) =>
       e[2] = RefTok(ws[SourceSym(Desc(input,j))])
Row(indices,input,A) == [j \in indices |-> <<Slot(j),<<"$",A[Desc(input,j)]>>>>]

LEMMA StaticAuthored ==
  ASSUME NEW indices, NEW input, NEW A, NEW j \in indices,
         \A i \in indices : Desc(input,i) \in DOMAIN A
  PROVE Authored(indices,input,Written(A),Tokens(indices,input,A),j)
<1>1. ASSUME NEW i \in indices
      PROVE \E e \in Tokens(indices,input,A) : e[1] = Slot(i)
  <2>1. <<Slot(i),RefTok(A[Desc(input,i)])>> \in Tokens(indices,input,A)
    BY DEF Tokens
  <2>. QED BY <2>1
<1>2. SourceSym(Desc(input,j)) \in DOMAIN Written(A) /\
      Written(A)[SourceSym(Desc(input,j))] = A[Desc(input,j)]
  BY DEF Written, SourceSym
<1>3. ASSUME NEW e \in Tokens(indices,input,A), e[1] = Slot(j)
      PROVE e[2] = RefTok(A[Desc(input,j)])
  <2>1. PICK i \in indices : e = <<Slot(i),RefTok(A[Desc(input,i)])>>
    BY DEF Tokens
  <2>2. i = j BY <1>3, <2>1 DEF Slot
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>2, <1>3 DEF Authored

KeptDescriptions(input,sel) == {Desc(input,j) : j \in Keep(sel)}
SmallIds(input,sel,A,sg) == [k \in KeptDescriptions(input,sel) |-> sg[A[k]]]

LEMMA StaticRowAlignment ==
  ASSUME NEW n, NEW m, NEW pool, NEW input, NEW sel, Ordered(n,sel),
         DOMAIN sel = Idx(m), Input(n,pool,input), NEW A, NEW sg,
         \A j \in Keep(sel) : Desc(input,j) \in DOMAIN A
  PROVE \A j \in Keep(sel) :
    Row(Idx(m),Small(input,sel),SmallIds(input,sel,A,sg))[Pos(sel)[j]]
      = <<Slot(Pos(sel)[j]),<<"$",sg[A[Desc(input,j)]]>>>>
<1>1. \A j \in Keep(sel) : Pos(sel)[j] \in Idx(m) BY Position
<1>2. \A j \in Keep(sel) :
  Small(input,sel)[Slot(Pos(sel)[j])] = input[Slot(j)] BY ExactInput
<1>3. \A j \in Keep(sel) : Desc(input,j) \in KeptDescriptions(input,sel)
  BY DEF KeptDescriptions
<1>. QED BY <1>1, <1>2, <1>3 DEF Row, Desc, SmallIds

\* K2 in RowP is phrased in IDs, not descriptions. It follows
\* for the static row only with equality-reflecting ID assignment.
LEMMA StaticRowK2 ==
  ASSUME NEW n, NEW input, NEW sel, Ordered(n,sel), FirstClosed(n,input,sel),
         NEW A, \A j \in Idx(n) : Desc(input,j) \in DOMAIN A,
         \A k,l \in DOMAIN A : A[k] = A[l] => k = l
  PROVE \A j \in Idx(n) :
    Row(Idx(n),input,A)[j][2][2] \in
      {Row(Idx(n),input,A)[i][2][2] : i \in Keep(sel)}
    => \E i \in Keep(sel) :
         i <= j /\ Row(Idx(n),input,A)[i][2][2] = Row(Idx(n),input,A)[j][2][2]
<1>1. Keep(sel) \subseteq Idx(n) BY DEF Keep, Ordered
<1>2. \A i \in Idx(n) : Row(Idx(n),input,A)[i][2][2] = A[Desc(input,i)]
  BY DEF Row
<1>3. ASSUME NEW j \in Idx(n),
        Row(Idx(n),input,A)[j][2][2] \in
          {Row(Idx(n),input,A)[i][2][2] : i \in Keep(sel)}
      PROVE \E i \in Keep(sel) :
        i <= j /\ Row(Idx(n),input,A)[i][2][2] = Row(Idx(n),input,A)[j][2][2]
  <2>1. PICK k \in Keep(sel) :
    Row(Idx(n),input,A)[j][2][2] = Row(Idx(n),input,A)[k][2][2] BY <1>3
  <2>2. Desc(input,j) = Desc(input,k) BY <1>1, <1>2, <2>1
  <2>3. PICK i \in Keep(sel) : i <= k /\ Desc(input,i) = Desc(input,k)
                  /\ FirstAt(input,i,Idx(n))
    BY <2>1 DEF FirstClosed
  <2>4. i \in Idx(n) BY <1>1, <2>3
  <2>5. i \in Int /\ j \in Int BY <2>4 DEF Idx
  <2>6. j < i => Desc(input,j) # Desc(input,i) BY <2>3 DEF FirstAt
  <2>7. i <= j BY <2>2, <2>3, <2>5, <2>6
  <2>. QED BY <1>1, <1>2, <2>2, <2>3, <2>7
<1>. QED BY <1>3

\* Stage a root row of abstract tokens. At a covered slot the CHOOSE
\* need not select a unique pair: all eligible pairs carry this ID.
TokAt(toks,s) == (CHOOSE e \in toks : e[1] = s)[2]
LEMMA ChosenReference ==
  ASSUME NEW indices, NEW input, NEW A, NEW j \in indices,
         \A i \in indices : Desc(input,i) \in DOMAIN A
  PROVE TokAt(Tokens(indices,input,A),Slot(j)) = RefTok(A[Desc(input,j)])
<1>1. Authored(indices,input,Written(A),Tokens(indices,input,A),j) BY StaticAuthored
<1>2. \E e \in Tokens(indices,input,A) : e[1] = Slot(j)
  BY <1>1 DEF Authored
<1> DEFINE pick == CHOOSE e \in Tokens(indices,input,A) : e[1] = Slot(j)
<1>3. pick \in Tokens(indices,input,A) /\ pick[1] = Slot(j) BY <1>2
<1>4. Written(A)[SourceSym(Desc(input,j))] = A[Desc(input,j)]
  BY DEF Written, SourceSym
<1>. QED BY <1>1, <1>3, <1>4 DEF TokAt, pick, Authored

\* Ref branch of D!Enc in EncRowH. ChosenReference justifies using
\* this branch for every slot of the staged root row.
ReferenceRow(indices,toks) ==
  [j \in indices |-> <<Slot(j),<<"$",TokAt(toks,Slot(j)).id>>>>]
LEMMA StaticEncoding ==
  ASSUME NEW indices, NEW input, NEW A,
         \A i \in indices : Desc(input,i) \in DOMAIN A
  PROVE ReferenceRow(indices,Tokens(indices,input,A)) = Row(indices,input,A)
<1>1. \A j \in indices : TokAt(Tokens(indices,input,A),Slot(j)) =
                       RefTok(A[Desc(input,j)]) BY ChosenReference
<1>. QED BY <1>1 DEF ReferenceRow, Row, RefTok

LEMMA StaticSmallAuthored ==
  ASSUME NEW n, NEW m, NEW pool, NEW input, NEW sel, Ordered(n,sel),
         DOMAIN sel = Idx(m), Input(n,pool,input), NEW A, NEW sg,
         \A k \in KeptDescriptions(input,sel) : k \in DOMAIN A /\ A[k] \in DOMAIN sg,
         NEW j \in Idx(m)
  PROVE Authored(Idx(m),Small(input,sel),Written(SmallIds(input,sel,A,sg)),
                 Tokens(Idx(m),Small(input,sel),SmallIds(input,sel,A,sg)),j)
<1>1. \A a \in Idx(m) : Small(input,sel)[Slot(a)] = input[Slot(sel[a])] BY ExactInput
<1>2. \A a \in Idx(m) : sel[a] \in Keep(sel) BY DEF Keep
<1>3. \A a \in Idx(m) : Desc(Small(input,sel),a) \in DOMAIN SmallIds(input,sel,A,sg)
  BY <1>1, <1>2 DEF Desc, SmallIds, KeptDescriptions
<1>. QED BY <1>3, StaticAuthored

\* Even with K2, exact description preservation does not imply copying
\* the ID: deleting a leading distinct key changes its successor's rank.
RankInput == [s \in Slots(2) |-> SymVal(s[2])]
KeepSecond == <<2>>
OrdinalBig == [k \in {1,2} |-> k]
OrdinalSmall == [k \in {2} |-> 1]

LEMMA DescriptionNotId ==
  /\ Desc(Small(RankInput,KeepSecond),1) = Desc(RankInput,2)
  /\ FirstClosed(2,RankInput,KeepSecond)
  /\ Row(Idx(1),Small(RankInput,KeepSecond),OrdinalSmall)[1][2] = <<"$",1>>
  /\ Row(Idx(2),RankInput,OrdinalBig)[2][2] = <<"$",2>>
<1>1. DOMAIN KeepSecond = {1} /\ KeepSecond[1] = 2 BY DEF KeepSecond
<1>2. RankInput[Slot(1)] = SymVal(1) /\ RankInput[Slot(2)] = SymVal(2)
  BY DEF RankInput, Slots, Slot, Idx
<1>3. Desc(RankInput,1) = 1 /\ Desc(RankInput,2) = 2
  BY <1>2 DEF Desc, SymVal
<1>4. Desc(Small(RankInput,KeepSecond),1) = 2
  BY <1>1, <1>2 DEF Desc, Small, Slot, SymVal
<1>5. Keep(KeepSecond) = {2} BY <1>1 DEF Keep
<1>6. FirstAt(RankInput,2,Idx(2)) BY <1>3 DEF FirstAt, Idx
<1>7. FirstClosed(2,RankInput,KeepSecond) BY <1>5, <1>6 DEF FirstClosed
<1>. QED BY <1>3, <1>4, <1>7 DEF Row, OrdinalSmall, OrdinalBig, Idx


\* Authored, ChosenReference and StaticEncoding give the clauses of
\* AuthoredRow/EncRowH on r.toks = Tokens(...) and ws = Written(A).
\* The small witness uses Written(SmallIds(...)); this is a construction,
\* not a statement about the live bws/sws, reservation or publication.
\* If actual maps are supplied, their retained ID agreement with sg is
\* extra evidence, as are the ID bounds and the full injective sg.
\* FirstClosed supplies only K2. Selecting the K3 last waiter or K4
\* backpressure key requires run evidence. So do IKp/IKq, K4W, and
\* tying prow (or the received/captured row) to this authored witness.
====
