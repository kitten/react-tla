---- MODULE RootAuthoredAllocation ----
EXTENDS ImportAllocatedRead

SourceSym(s) == C!B!Sym(in[s].c)
WrittenRef(s,t) == SourceSym(s) \in DOMAIN ws /\ t = C!B!ById(ws[SourceSym(s)])
SourcePair(s,i) == HasPair(i, in[s].c)

LEMMA SourceWrittenPair ==
  ASSUME NEW s, NEW i, WrittenRef(s, C!B!ById(i))
  PROVE SourcePair(s,i)
<1>1. i = ws[SourceSym(s)] BY DEF WrittenRef, C!B!ById
<1>2. SourceSym(s) \in DOMAIN ws BY DEF WrittenRef
<1>3. SourceSym(s).d = in[s].c BY DEF SourceSym, C!B!Sym
<1>. QED BY <1>1, <1>2, <1>3 DEF SourcePair, HasPair, Allocation, Written, WrittenOf

LEMMA HitReference ==
  ASSUME HP, C!SymStep, C!B!L5353, eid # C!B!Undef, v = SourceSym(A!Order[rcur])
  PROVE WrittenRef(A!Order[rcur], ret)'
BY DEF HP, C!SymStep, C!callerVars, C!B!L5353, WrittenRef, SourceSym, C!B!Sym

LEMMA PublishedReference ==
  ASSUME C!B!L5374, v = SourceSym(A!Order[rcur]), v \in DOMAIN ws, ws[v] = sid
  PROVE ret' = C!B!ById(ws[SourceSym(A!Order[rcur])])
BY DEF C!B!L5374

\* The branch actions alone do not frame the caller's source slot.
\* SymStep does, and SymRet passes its token to the root walk.
LEMMA WalkReference ==
  ASSUME C!SymRet, lab = "walk", WrittenRef(A!Order[rcur],ret)
  PROVE cpc' = "R3686" /\ WrittenRef(A!Order[rcur],tok)'
BY DEF C!SymRet, WrittenRef, SourceSym

LEMMA CaptureReference ==
  ASSUME C!R3686, WrittenRef(A!Order[rcur],tok)
  PROVE <<A!Order[rcur], C!B!ById(ws[SourceSym(A!Order[rcur])])>> \in rtoks'
BY OrderEq DEF C!R3686, WrittenRef

\* Encoding keeps the ID, not the source description. No uniqueness of
\* CHOOSE is needed: every token at this slot must encode the same ID.
LEMMA EncodeSourceReference ==
  ASSUME NEW r, NEW j \in 1 .. NF, NEW i,
         Keys(r.toks,NF),
         \A e \in r.toks : e[1] = A!Order[j] => e[2] = RefTok(i)
  PROVE EncRowH(r)[j] = <<A!Order[j], C!B!ById(i)>>
<1>1. \E e \in r.toks : e[1] = A!Order[j] BY DEF Keys
<1> DEFINE ch == CHOOSE e \in r.toks : e[1] = A!Order[j]
<1>2. ch \in r.toks /\ ch[1] = A!Order[j] BY <1>1
<1>3. D!TokAt(r,A!Order[j]) = RefTok(i) BY <1>2 DEF D!TokAt
<1>4. D!Enc(RefTok(i)) = C!B!ById(i)
  BY DEF D!Enc, RefTok, D!Ref, D!Txt, D!JNull, D!PRef, C!B!ById
<1>. QED BY <1>3, <1>4 DEF EncRowH

\* Row compatibility, not existence of an actual matching history.
\* BeginWalk snapshots ck for the committed caller projection. The walk
\* reads in and ws, then R3686 stores tok in rtoks. Root row delivery
\* encodes Head(rq), and the resolved-root demand reuses crow[Root].
\* Connecting those live sources to ReadOrigin is a separate induction.
AuthoredRow(r,j) ==
  /\ Keys(r.toks,NF)
  /\ SourceSym(A!Order[j]) \in DOMAIN ws
  /\ \A e \in r.toks : e[1] = A!Order[j] =>
        e[2] = RefTok(ws[SourceSym(A!Order[j])])

ReadOrigin == \E r : prow = EncRowH(r) /\ AuthoredRow(r,pi)

ReadBinding == WrittenRef(A!Order[pi], C!B!ById(FieldId))

LEMMA CapturedReadBinding ==
  ASSUME pi \in 1 .. NF, ReadOrigin
  PROVE ReadBinding
<1>0. PICK r : prow = EncRowH(r) /\ AuthoredRow(r,pi) BY DEF ReadOrigin
<1>a. EncRowH(r)[pi] = <<A!Order[pi], C!B!ById(ws[SourceSym(A!Order[pi])])>>
  BY <1>0, EncodeSourceReference DEF AuthoredRow
<1>1. FieldId = ws[SourceSym(A!Order[pi])]
  BY <1>0, <1>a DEF FieldId, C!B!ById
<1>. QED BY <1>0, <1>1 DEF ReadBinding, WrittenRef, AuthoredRow

LEMMA CapturedReadAllocation ==
  ASSUME dpc = "P2821", pi \in 1 .. NF, ReadOrigin
  PROVE SourcePair(A!Order[pi],FieldId)
<1>1. ReadBinding BY CapturedReadBinding
<1>. QED BY <1>1, SourceWrittenPair DEF ReadBinding

LEMMA SourcePairPersistence ==
  ASSUME CP, NEW s, NEW i, NEW k
  PROVE Spec => [](in[s].c = k /\ SourcePair(s,i) => []HasPair(i,k))
<1>1. in[s].c = k /\ SourcePair(s,i) => HasPair(i,k) BY DEF SourcePair
<1>. QED BY <1>1, LivePairPersistence, PTL

====
