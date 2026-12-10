---- MODULE RootLiveAllocation ----
EXTENDS RootRowLive, RootTokenProvenance

\* Match the source slot to its allocated ID before encoding.
\* The witness for ReadOrigin is the actual frozen row.
SourceToken(j) ==
  /\ SourceSym(A!Order[j]) \in DOMAIN ws
  /\ \A e \in Captured.toks : e[1] = A!Order[j] =>
       e[2] = RefTok(ws[SourceSym(A!Order[j])])

LEMMA CapturedKeys ==
  ASSUME CP, HI, Complete
  PROVE Keys(Captured.toks, NF)
<1>1. rcur \in Nat \ {0} /\ rcur > NF /\ Keys(rtoks, rcur - 1)
  BY DEF HI, HP, Complete
<1>2. Keys(rtoks, NF)
  <2>1. ASSUME NEW k \in 1 .. NF PROVE \E e \in rtoks : e[1] = A!Order[k]
    <3>1. k \in 1 .. rcur - 1 BY <1>1 DEF CP
    <3>. QED BY <1>1, <3>1 DEF Keys
  <2>. QED BY <2>1 DEF Keys
<1>3. RegOK(Authored) BY <1>2 DEF HI, HP, RegOK, Authored, C!ObjRow
<1>4. Captured = C!AbsRow(Authored)
  BY DEF Captured, Authored, C!AbsRow, C!ObjRow, C!A!Row, A!Row
<1>. QED BY <1>3, <1>4, AbsRowOK DEF AbsOK

LEMMA LiveReadOrigin ==
  ASSUME CP, HI, RowIdentity, dpc = "P2821", SourceToken(pi)
  PROVE pi \in 1 .. NF /\ ReadOrigin
<1>1. Complete /\ prow = EncRowH(Captured)
  BY DEF RowIdentity, ParseS, Text
<1>2. pi \in 1 .. NF BY <1>1 DEF HI, HC, EncRowH
<1>3. AuthoredRow(Captured, pi) BY <1>1, CapturedKeys DEF AuthoredRow, SourceToken
<1>4. \E r : prow = EncRowH(r) /\ AuthoredRow(r, pi) BY <1>1, <1>3
<1>. QED BY <1>2, <1>4 DEF ReadOrigin

THEOREM LiveReadAllocation ==
  ASSUME CP
  PROVE Spec => [](dpc = "P2821" /\ SourceToken(pi) => SourcePair(A!Order[pi], FieldId))
<1>1. Spec => []HI /\ []RowIdentity BY HSpec, LiveRowIdentity
<1>2. HI /\ RowIdentity /\ dpc = "P2821" /\ SourceToken(pi) =>
      SourcePair(A!Order[pi], FieldId)
  BY LiveReadOrigin, CapturedReadAllocation
<1>. QED BY <1>1, <1>2, PTL
LEMMA CapturedSourceToken ==
  ASSUME CP, HI, Complete, StoredSource, NEW j \in 1 .. NF
  PROVE SourceToken(j)
<1>1. \E e \in Captured.toks : e[1] = A!Order[j]
  BY CapturedKeys DEF Keys
<1>2. Captured.toks = C!AbsToks(rtoks) BY DEF Captured, A!Row
<1>3. \E e \in rtoks : e[1] = A!Order[j] BY <1>1, <1>2 DEF C!AbsToks
<1>4. SourceSym(A!Order[j]) \in DOMAIN ws BY <1>3 DEF StoredSource, WrittenRef
<1>5. ASSUME NEW e \in rtoks, e[1] = A!Order[j]
      PROVE C!AbsTok(e[2]) = RefTok(ws[SourceSym(A!Order[j])])
  <2>1. e[2] = C!B!ById(ws[SourceSym(A!Order[j])])
    BY <1>5 DEF StoredSource, WrittenRef
  <2>. QED BY <2>1 DEF C!AbsTok, C!B!AbsTok, C!B!ById, C!B!A!Tok, RefTok
<1>6. ASSUME NEW e \in Captured.toks, e[1] = A!Order[j]
      PROVE e[2] = RefTok(ws[SourceSym(A!Order[j])])
  <2>1. \E raw \in rtoks : e = <<raw[1], C!AbsTok(raw[2])>>
    BY <1>2, <1>6 DEF C!AbsToks
  <2>. QED BY <1>5, <1>6, <2>1
<1>. QED BY <1>4, <1>6 DEF SourceToken

LEMMA LiveSourceToken ==
  ASSUME CP, HI, RowIdentity, StoredSource, dpc = "P2821"
  PROVE SourceToken(pi)
<1>1. Complete /\ prow = EncRowH(Captured)
  BY DEF RowIdentity, ParseS, Text
<1>2. pi \in 1 .. NF BY <1>1 DEF HI, HC, EncRowH
<1>. QED BY <1>1, <1>2, CapturedSourceToken

THEOREM LiveStoredReadAllocation ==
  ASSUME CP
  PROVE Spec => [](dpc = "P2821" => SourcePair(A!Order[pi], FieldId))
<1>1. Spec => [](HI /\ RowIdentity /\ StoredSource)
  BY HSpec, LiveRowIdentity, TokenSourceSpec, PTL DEF TokenSource
<1>2. HI /\ RowIdentity /\ StoredSource /\ dpc = "P2821" => SourceToken(pi)
  BY LiveSourceToken
<1>3. Spec => [](dpc = "P2821" /\ SourceToken(pi) => SourcePair(A!Order[pi], FieldId))
  BY LiveReadAllocation
<1>. QED BY <1>1, <1>2, <1>3, PTL

StoredReadFacts ==
  /\ dpc = "P2821" => SourcePair(A!Order[pi], FieldId)
  /\ InitGuard /\ RvVI /\ InstalledAllocation /\ Unique

THEOREM StoredReadFactsSpec ==
  ASSUME CP
  PROVE Spec => []StoredReadFacts
BY LiveStoredReadAllocation, LiveReadGuard, RvSpec, LiveInstalledAllocation,
   LiveAllocation, PTL DEF StoredReadFacts

====
