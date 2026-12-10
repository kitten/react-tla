---- MODULE IdpProducer ----
EXTENDS IdpProvenance

---- \* The caller and the symbol branch

\* The caller fields that a symbol statement does not change.
CallerKeep == UNCHANGED <<in, cpc, rcur, rtoks, rid, reg, tok>>

LEMMA SymKeep ==
  ASSUME HP, cpc = "sym", CallerKeep,
         UNCHANGED <<ws, nci, imp, v>>,
         pc' # "idle",
         Win' = Win,
         pc' = "L5353" => eid' = (IF v \in DOMAIN ws THEN ws[v] ELSE C!B!Undef),
         pc' \in {"L5357", "L5359", "L5369", "L5370", "L5371", "L5373"} => v \notin DOMAIN ws,
         pc' \in {"L5371", "L5373", "L5374"} => sid' \in SymH,
         pc' = "ret" => GoodRef(ret')
  PROVE  HP'
<1>1. /\ in' = in /\ cpc' = cpc /\ rcur' = rcur /\ rtoks' = rtoks /\ rid' = rid /\ reg' = reg
      /\ tok' = tok /\ ws' = ws /\ nci' = nci /\ imp' = imp /\ v' = v
  BY DEF CallerKeep
<1>2. /\ in' \in InputsH
      /\ DOMAIN ws' \subseteq Syms0 /\ \A s \in DOMAIN ws' : ws'[s] \in SymH
      /\ nci' = 1 + Cardinality(DOMAIN ws') + Win'
  BY <1>1 DEF HP
<1>3. /\ cpc' # "sym" => pc' = "idle"
      /\ cpc' = "sym" => v' \in Syms0
  BY <1>1 DEF HP
<1>4. /\ pc' = "L5353" => eid' = (IF v' \in DOMAIN ws' THEN ws'[v'] ELSE C!B!Undef)
      /\ pc' \in {"L5357", "L5359", "L5369", "L5370", "L5371", "L5373"} => v' \notin DOMAIN ws'
      /\ pc' \in {"L5371", "L5373", "L5374"} => sid' \in SymH
      /\ pc' = "ret" => GoodRef(ret')
  BY <1>1
<1>5. /\ cpc' = "R3686" => GoodRef(tok')
      /\ rcur' \in Nat \ {0}
      /\ cpc' = "E7687" => rcur' > NF
      /\ rid' = Root
  BY <1>1 DEF HP
<1>6. /\ \A e \in rtoks' : GoodRef(e[2])
      /\ Keys(rtoks', rcur' - 1)
  BY <1>1 DEF HP, Keys
<1>7. /\ IsSq(imp') /\ \A j \in DOMAIN imp' : imp'[j].id \in SymH
      /\ IsSq(reg') /\ \A j \in DOMAIN reg' : RegOK(reg'[j])
  BY <1>1 DEF HP, RegOK, IsSq, Range
<1>. QED BY <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF HP

LEMMA SymSteps ==
  ASSUME CP, HP, C!SymStep
  PROVE  HP'
<1>0. /\ cpc = "sym" /\ CallerKeep
      /\ \/ C!B!L5352 \/ C!B!L5353 \/ C!B!L5357 \/ C!B!L5359 \/ C!B!L5369
         \/ C!B!L5370 \/ C!B!L5371 \/ C!B!L5373 \/ C!B!L5374
  BY DEF C!SymStep, C!callerVars, CallerKeep
<1>1. CASE C!B!L5352
  <2>1. /\ pc = "L5352" /\ pc' = "L5353" /\ UNCHANGED <<ws, nci, imp, v>>
        /\ eid' = (IF v \in DOMAIN ws THEN ws[v] ELSE C!B!Undef)
    BY <1>1 DEF C!B!L5352
  <2>. QED BY <1>0, <2>1, SymKeep DEF Win
<1>2. CASE C!B!L5353
  <2>1. /\ pc = "L5353" /\ UNCHANGED <<ws, nci, imp, v, eid, sid>>
        /\ IF eid # C!B!Undef THEN pc' = "ret" /\ ret' = C!B!ById(eid) ELSE pc' = "L5357"
    BY <1>2 DEF C!B!L5353
  <2>2. eid = (IF v \in DOMAIN ws THEN ws[v] ELSE C!B!Undef) BY <2>1 DEF HP
  <2>3. CASE v \in DOMAIN ws
    <3>1. eid \in SymH /\ eid # C!B!Undef BY <2>2, <2>3, SymHEnum DEF HP, C!B!Undef
    <3>2. pc' = "ret" /\ GoodRef(ret') BY <2>1, <3>1 DEF C!B!ById, GoodRef
    <3>. QED BY <1>0, <2>1, <3>2, SymKeep DEF Win
  <2>4. CASE v \notin DOMAIN ws
    <3>1. pc' = "L5357" BY <2>1, <2>2, <2>4
    <3>. QED BY <1>0, <2>1, <2>4, <3>1, SymKeep DEF Win
  <2>. QED BY <2>3, <2>4
<1>3. CASE C!B!L5357
  <2>1. pc = "L5357" /\ pc' = "L5359" /\ UNCHANGED <<ws, nci, imp, v>> BY <1>3 DEF C!B!L5357
  <2>. QED BY <1>0, <2>1, SymKeep DEF Win, HP
<1>4. CASE C!B!L5359
  <2>1. pc = "L5359" /\ pc' \in {"throw", "L5369"} /\ UNCHANGED <<ws, nci, imp, v>> BY <1>4 DEF C!B!L5359
  <2>. QED BY <1>0, <2>1, SymKeep DEF Win, HP
<1>5. CASE C!B!L5369
  <2>1. pc = "L5369" /\ pc' = "L5370" /\ UNCHANGED <<ws, nci, imp, v>> BY <1>5 DEF C!B!L5369
  <2>. QED BY <1>0, <2>1, SymKeep DEF Win, HP
<1>6. CASE C!B!L5370
  <2>1. /\ pc = "L5370" /\ pc' = "L5371" /\ sid' = nci /\ nci' = nci + 1
        /\ UNCHANGED <<ws, imp, v, eid, ret>>
    BY <1>6 DEF C!B!L5370
  <2>a. v \notin DOMAIN ws /\ v \in Syms0 /\ DOMAIN ws \subseteq Syms0 BY <1>0, <2>1 DEF HP
  <2>3. /\ IsFiniteSet(DOMAIN ws) /\ Cardinality(DOMAIN ws) \in Nat
        /\ Cardinality(DOMAIN ws \cup {v}) <= 3
    BY <2>a, SymsBound
  <2>b. Win = 0 BY <2>1 DEF Win
  <2>2. v \notin DOMAIN ws /\ v \in Syms0 /\ DOMAIN ws \subseteq Syms0
        /\ nci = 1 + Cardinality(DOMAIN ws)
    BY <2>a, <2>b, <2>3 DEF HP
  <2>4. Cardinality(DOMAIN ws \cup {v}) = Cardinality(DOMAIN ws) + 1 BY <2>2, <2>3, FS_AddElement
  <2>5. sid' \in SymH BY <2>1, <2>2, <2>3, <2>4, SymHEnum
  <2>6. /\ DOMAIN ws' \subseteq Syms0 /\ \A s \in DOMAIN ws' : ws'[s] \in SymH
        /\ nci' = 1 + Cardinality(DOMAIN ws') + Win'
    BY <2>1, <2>2 DEF HP, Win
  <2>. QED BY <1>0, <2>1, <2>2, <2>5, <2>6 DEF HP, CallerKeep, Keys, RegOK, Win
<1>7. CASE C!B!L5371
  <2>1. /\ pc = "L5371" /\ pc' = "L5373" /\ UNCHANGED <<ws, nci, v, eid, sid, ret>>
        /\ imp' = Append(imp, C!B!SymRow(sid, name))
    BY <1>7 DEF C!B!L5371
  <2>2. sid \in SymH /\ IsSq(imp) /\ \A j \in DOMAIN imp : imp[j].id \in SymH BY <2>1 DEF HP
  <2>3. /\ IsSq(imp')
        /\ \A j \in DOMAIN imp' : imp'[j].id \in SymH
    <3>1. /\ IsSq(Append(imp, C!B!SymRow(sid, name)))
          /\ DOMAIN Append(imp, C!B!SymRow(sid, name)) = 1 .. Len(imp) + 1
          /\ Append(imp, C!B!SymRow(sid, name))[Len(imp) + 1] = C!B!SymRow(sid, name)
          /\ \A j \in 1 .. Len(imp) : Append(imp, C!B!SymRow(sid, name))[j] = imp[j]
          /\ DOMAIN imp = 1 .. Len(imp) /\ Len(imp) \in Nat
      BY <2>2, AppendSq, SqLen
    <3>2. C!B!SymRow(sid, name).id = sid BY DEF C!B!SymRow
    <3>. QED BY <2>1, <2>2, <3>1, <3>2
  <2>. QED BY <1>0, <2>1, <2>3 DEF HP, CallerKeep, Keys, RegOK, Win
<1>8. CASE C!B!L5373
  <2>1. /\ pc = "L5373" /\ pc' = "L5374" /\ UNCHANGED <<nci, imp, v, eid, sid, ret>>
        /\ ws' = [s \in DOMAIN ws \cup {v} |-> IF s = v THEN sid ELSE ws[s]]
    BY <1>8 DEF C!B!L5373
  <2>2. /\ v \notin DOMAIN ws /\ v \in Syms0 /\ DOMAIN ws \subseteq Syms0 /\ sid \in SymH
        /\ \A s \in DOMAIN ws : ws[s] \in SymH
        /\ nci = 1 + Cardinality(DOMAIN ws) + 1
    BY <1>0, <2>1 DEF HP, Win
  <2>3. IsFiniteSet(DOMAIN ws) /\ Cardinality(DOMAIN ws) \in Nat BY <2>2, SymsBound
  <2>4. Cardinality(DOMAIN ws \cup {v}) = Cardinality(DOMAIN ws) + 1 BY <2>2, <2>3, FS_AddElement
  <2>c. Win' = 0 BY <2>1 DEF Win
  <2>5. /\ DOMAIN ws' = DOMAIN ws \cup {v}
        /\ DOMAIN ws' \subseteq Syms0 /\ \A s \in DOMAIN ws' : ws'[s] \in SymH
    BY <2>1, <2>2
  <2>6. nci' = 1 + Cardinality(DOMAIN ws') + Win' BY <2>1, <2>2, <2>3, <2>4, <2>5, <2>c
  <2>. QED BY <1>0, <2>1, <2>2, <2>5, <2>6 DEF HP, CallerKeep, Keys, RegOK, Win
<1>9. CASE C!B!L5374
  <2>1. /\ pc = "L5374" /\ pc' = "ret" /\ ret' = C!B!ById(sid) /\ UNCHANGED <<ws, nci, imp, v>>
    BY <1>9 DEF C!B!L5374
  <2>2. GoodRef(ret') BY <2>1 DEF HP, C!B!ById, GoodRef
  <2>. QED BY <1>0, <2>1, <2>2, SymKeep DEF Win
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9

\* A caller step that changes only cpc and the symbol locals.
LEMMA CpcStep ==
  ASSUME HP, UNCHANGED <<in, ws, nci, rcur, rtoks, rid, reg, imp>>,
         cpc' # "sym" => pc' = "idle",
         cpc' = "sym" => v' \in Syms0,
         Win' = Win,
         pc' = "L5353" => eid' = (IF v' \in DOMAIN ws THEN ws[v'] ELSE C!B!Undef),
         pc' \in {"L5357", "L5359", "L5369", "L5370", "L5371", "L5373"} => v' \notin DOMAIN ws,
         pc' \in {"L5371", "L5373", "L5374"} => sid' \in SymH,
         pc' = "ret" => GoodRef(ret'),
         cpc' = "R3686" => GoodRef(tok'),
         cpc' = "E7687" => rcur > NF
  PROVE  HP'
<1>1. /\ in' = in /\ ws' = ws /\ nci' = nci /\ rcur' = rcur /\ rtoks' = rtoks /\ rid' = rid
      /\ reg' = reg /\ imp' = imp
  OBVIOUS
<1>2. /\ in' \in InputsH
      /\ DOMAIN ws' \subseteq Syms0 /\ \A s \in DOMAIN ws' : ws'[s] \in SymH
      /\ nci' = 1 + Cardinality(DOMAIN ws') + Win'
  BY <1>1 DEF HP
<1>5. rcur' \in Nat \ {0} /\ rid' = Root BY <1>1 DEF HP
<1>6. /\ \A e \in rtoks' : GoodRef(e[2])
      /\ Keys(rtoks', rcur' - 1)
  BY <1>1 DEF HP, Keys
<1>7. /\ IsSq(imp') /\ \A j \in DOMAIN imp' : imp'[j].id \in SymH
      /\ IsSq(reg') /\ \A j \in DOMAIN reg' : RegOK(reg'[j])
  BY <1>1 DEF HP, RegOK, IsSq, Range
<1>. QED BY <1>1, <1>2, <1>5, <1>6, <1>7 DEF HP

LEMMA R3668Step ==
  ASSUME CP, HP, C!R3668
  PROVE  HP'
<1>0. /\ cpc = "R3668" /\ pc = "idle"
      /\ UNCHANGED <<in, ws, nci, rcur, rtoks, rid, reg, imp>>
  BY DEF C!R3668, HP
<1>1. CASE rcur > NF
  <2>1. cpc' = "E7687" /\ UNCHANGED <<pc, v, eid, sid, ret, tok>> BY <1>1 DEF C!R3668, CP
  <2>. QED BY <1>0, <1>1, <2>1, CpcStep DEF Win
<1>2. CASE ~(rcur > NF)
  <2>0. rcur \in 1 .. NF BY <1>2 DEF HP, CP
  <2>1. C!A!Order[rcur] = <<"f", rcur>> BY <2>0 DEF C!A!Order, CP
  <2>2. in[<<"f", rcur>>] \in C!SymVals BY <2>0 DEF HP, InputsH, A!Slots, A!FSlots, A!PSlots
  <2>3. \E c \in Pool : in[<<"f", rcur>>] = [k |-> "sym", c |-> c] BY <2>2 DEF C!SymVals
  <2>4. in[<<"f", rcur>>].k = "sym" /\ in[<<"f", rcur>>].c \in Pool BY <2>3
  <2>a. ~(rcur > NF + 0) BY <1>2 DEF CP
  <2>5. C!Enter(in[<<"f", rcur>>].c) BY <2>a, <2>1, <2>4 DEF C!R3668
  <2>6. /\ cpc' = "sym" /\ pc' = "L5352" /\ v' \in Syms0
        /\ UNCHANGED <<eid, sid, ret, tok>>
    BY <2>4, <2>5 DEF C!Enter, Syms0
  <2>. QED BY <1>0, <2>6, CpcStep DEF Win
<1>. QED BY <1>1, <1>2

LEMMA R3686Step ==
  ASSUME HP, C!R3686
  PROVE  HP'
<1>0. /\ cpc = "R3686" /\ cpc' = "ret"
      /\ rtoks' = rtoks \cup {<<C!A!Order[rcur], tok>>} /\ rcur' = rcur + 1
      /\ UNCHANGED <<in, rid, reg, tok, pc, ws, nci, imp, v, eid, sid, ret>>
  BY DEF C!R3686, C!symVars
<1>1. pc = "idle" /\ GoodRef(tok) /\ rcur \in Nat \ {0} BY <1>0 DEF HP
<1>2. \A e \in rtoks' : GoodRef(e[2]) BY <1>0, <1>1 DEF HP
<1>3. Keys(rtoks', rcur' - 1)
  <2>1. ASSUME NEW k \in 1 .. rcur PROVE \E e \in rtoks' : e[1] = A!Order[k]
    <3>1. CASE k = rcur BY <1>0, <3>1, OrderEq
    <3>2. CASE k # rcur
      <4>1. k \in 1 .. rcur - 1 BY <1>1, <3>2
      <4>. QED BY <1>0, <4>1 DEF HP, Keys
    <3>. QED BY <3>1, <3>2
  <2>. QED BY <1>0, <1>1, <2>1 DEF Keys
<1>4. /\ in' \in InputsH
      /\ DOMAIN ws' \subseteq Syms0 /\ \A s \in DOMAIN ws' : ws'[s] \in SymH
      /\ nci' = 1 + Cardinality(DOMAIN ws') + Win'
      /\ cpc' # "sym" => pc' = "idle"
      /\ rcur' \in Nat \ {0} /\ rid' = Root
      /\ IsSq(imp') /\ \A j \in DOMAIN imp' : imp'[j].id \in SymH
      /\ IsSq(reg') /\ \A j \in DOMAIN reg' : RegOK(reg'[j])
  BY <1>0, <1>1 DEF HP, Win, RegOK, IsSq, Range
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4 DEF HP

LEMMA E7687Step ==
  ASSUME CP, HP, C!E7687
  PROVE  HP'
<1>0. /\ cpc = "E7687" /\ cpc' = "E7821"
      /\ reg' = Append(reg, C!ObjRow(rid, rtoks))
      /\ UNCHANGED <<in, rcur, rtoks, rid, tok, pc, ws, nci, imp, v, eid, sid, ret>>
  BY DEF C!E7687, C!symVars
<1>1. rcur > NF /\ rcur \in Nat /\ rid = Root /\ pc = "idle" BY <1>0 DEF HP
<1>2. RegOK(C!ObjRow(rid, rtoks))
  <2>1. Keys(rtoks, NF)
    <3>1. ASSUME NEW k \in 1 .. NF PROVE \E e \in rtoks : e[1] = A!Order[k]
      <4>1. k \in 1 .. rcur - 1 BY <1>1 DEF CP
      <4>. QED BY <4>1 DEF HP, Keys
    <3>. QED BY <3>1 DEF Keys
  <2>. QED BY <1>1, <2>1 DEF RegOK, C!ObjRow, HP
<1>3. IsSq(reg') /\ \A j \in DOMAIN reg' : RegOK(reg'[j])
  <2>1. IsSq(reg) /\ \A j \in DOMAIN reg : RegOK(reg[j]) BY DEF HP
  <2>2. /\ IsSq(Append(reg, C!ObjRow(rid, rtoks)))
        /\ DOMAIN Append(reg, C!ObjRow(rid, rtoks)) = 1 .. Len(reg) + 1
        /\ Append(reg, C!ObjRow(rid, rtoks))[Len(reg) + 1] = C!ObjRow(rid, rtoks)
        /\ \A j \in 1 .. Len(reg) : Append(reg, C!ObjRow(rid, rtoks))[j] = reg[j]
        /\ DOMAIN reg = 1 .. Len(reg) /\ Len(reg) \in Nat
    BY <2>1, AppendSq, SqLen
  <2>. QED BY <1>0, <1>2, <2>1, <2>2
<1>4. /\ in' \in InputsH
      /\ DOMAIN ws' \subseteq Syms0 /\ \A s \in DOMAIN ws' : ws'[s] \in SymH
      /\ nci' = 1 + Cardinality(DOMAIN ws') + Win'
      /\ cpc' # "sym" => pc' = "idle"
      /\ rcur' \in Nat \ {0} /\ rid' = Root
      /\ \A e \in rtoks' : GoodRef(e[2])
      /\ Keys(rtoks', rcur' - 1)
      /\ IsSq(imp') /\ \A j \in DOMAIN imp' : imp'[j].id \in SymH
  BY <1>0, <1>1 DEF HP, Win, Keys, IsSq, Range
<1>. QED BY <1>0, <1>3, <1>4 DEF HP

LEMMA E7821Step ==
  ASSUME HP, C!E7821
  PROVE  HP'
<1>0. /\ cpc = "E7821" /\ cpc' = "ret"
      /\ UNCHANGED <<in, rcur, rtoks, rid, reg, tok, pc, ws, nci, imp, v, eid, sid, ret>>
  BY DEF C!E7821, C!symVars
<1>. QED BY <1>0, CpcStep DEF HP, Win

LEMMA SymRetStep ==
  ASSUME HP, C!SymRet
  PROVE  HP'
<1>0. /\ cpc = "sym" /\ pc = "ret" /\ tok' = ret /\ pc' = "idle"
      /\ cpc' \in {"R3686", "T7817"}
      /\ UNCHANGED <<in, rcur, rtoks, rid, reg, ws, nci, imp, v, eid, sid, ret>>
  BY DEF C!SymRet
<1>. QED BY <1>0, CpcStep DEF HP, Win

LEMMA CallerSteps ==
  ASSUME CP, HI, CallerStep
  PROVE  HI'
<1>0. /\ UNCHANGED <<CV, wire, iq, rq>>
      /\ \/ C!R3668 \/ C!R3686 \/ C!E7687 \/ C!E7821 \/ C!SymStep \/ C!SymRet
  BY DEF CallerStep, CV, clientV, dstate, dlocals, joinV
<1>1. HP' BY <1>0, R3668Step, R3686Step, E7687Step, E7821Step, SymSteps, SymRetStep DEF HI
<1>2. HC' BY <1>0, HCFrame DEF HI
<1>3. HT' BY <1>0, HTKeep DEF HI, CV, Starting
<1>. QED BY <1>1, <1>2, <1>3 DEF HI

LEMMA WalkEdges ==
  ASSUME HI, BeginWalk \/ EndWalk
  PROVE  HI'
<1>0. /\ UNCHANGED <<CV, wire, iq, rq>>
      /\ UNCHANGED <<in, ws, nci, rcur, rtoks, rid, reg, imp, pc, v, eid, sid, ret, tok>>
      /\ cpc' \in {"R3668", "idle"} /\ cpc \in {"idle", "ret"}
  <2>1. CASE BeginWalk BY <2>1 DEF BeginWalk, Begin, CV, clientV, dstate, dlocals
  <2>2. CASE EndWalk BY <2>2 DEF EndWalk, CV, clientV, dstate, dlocals, joinV
  <2>. QED BY <2>1, <2>2
<1>1. HP' BY <1>0, CpcStep DEF HI, HP, Win
<1>2. HC' BY <1>0, HCFrame DEF HI
<1>3. HT' BY <1>0, HTKeep DEF HI, CV, Starting
<1>. QED BY <1>1, <1>2, <1>3 DEF HI

---- \* The flush writes

\* The import write: one wire entry tagged "imp" and one import row.
LEMMA FlushImpShape ==
  ASSUME FlushImp
  PROVE  /\ imp # <<>> /\ imp' = Tail(imp)
         /\ wire' = Append(wire, [tag |-> "imp", json |-> ImpJ(Head(imp))])
         /\ iq' = Append(iq, ImpRow(Head(imp))) /\ rq' = rq
         /\ UNCHANGED <<CV, in, ws, nci, pc, v, eid, sid, ret, tok, rcur, cpc, rid, rtoks, reg>>
BY DEF FlushImp, Write, CV, dstate, dlocals

LEMMA FlushImpStep ==
  ASSUME HI, FlushImp
  PROVE  HI'
<1>0. /\ imp # <<>> /\ imp' = Tail(imp)
      /\ wire' = Append(wire, [tag |-> "imp", json |-> ImpJ(Head(imp))])
      /\ iq' = Append(iq, ImpRow(Head(imp))) /\ rq' = rq
      /\ UNCHANGED <<CV, in, ws, nci, pc, v, eid, sid, ret, tok, rcur, cpc, rid, rtoks, reg>>
  BY FlushImpShape
<1>1. /\ IsSq(imp) /\ \A j \in DOMAIN imp : imp[j].id \in SymH
      /\ IsSq(wire) /\ \A j \in DOMAIN wire : wire[j].tag \in {"imp", "reg"}
      /\ IsSq(iq) /\ \A j \in DOMAIN iq : iq[j].id \in SymH
      /\ Len(iq) = NT(wire, "imp") + Starting("imp")
      /\ Len(rq) = NT(wire, "reg") + Starting("reg")
  BY DEF HI, HP, HT
<1>2. /\ IsSq(Tail(imp)) /\ DOMAIN Tail(imp) = 1 .. Len(imp) - 1
      /\ \A j \in 1 .. Len(imp) - 1 : Tail(imp)[j] = imp[j + 1]
      /\ Head(imp) = imp[1] /\ Len(imp) \in Nat \ {0} /\ DOMAIN imp = 1 .. Len(imp)
  BY <1>0, <1>1, TailSq, SqLen
<1>3. Head(imp).id \in SymH BY <1>1, <1>2
<1>4. HP'
  <2>1. IsSq(imp') /\ \A j \in DOMAIN imp' : imp'[j].id \in SymH BY <1>0, <1>1, <1>2
  <2>. QED BY <1>0, <2>1 DEF HI, HP, Win, Keys, RegOK, IsSq, Range
<1>5. HC' BY <1>0, HCFrame DEF HI
<1>6. HT'
  <2>1. /\ IsSq(wire') /\ DOMAIN wire' = 1 .. Len(wire) + 1
        /\ wire'[Len(wire) + 1] = [tag |-> "imp", json |-> ImpJ(Head(imp))]
        /\ \A j \in 1 .. Len(wire) : wire'[j] = wire[j]
        /\ DOMAIN wire = 1 .. Len(wire) /\ Len(wire) \in Nat
    BY <1>0, <1>1, AppendSq, SqLen
  <2>2. /\ IsSq(iq') /\ DOMAIN iq' = 1 .. Len(iq) + 1 /\ Len(iq') = Len(iq) + 1
        /\ iq'[Len(iq) + 1] = ImpRow(Head(imp))
        /\ \A j \in 1 .. Len(iq) : iq'[j] = iq[j]
        /\ DOMAIN iq = 1 .. Len(iq) /\ Len(iq) \in Nat
    BY <1>0, <1>1, AppendSq, SqLen
  <2>3. ImpRow(Head(imp)).id \in SymH BY <1>3 DEF ImpRow, A!Row
  <2>4. /\ NT(wire', "imp") = NT(wire, "imp") + 1
        /\ NT(wire', "reg") = NT(wire, "reg")
    BY <1>0, <1>1, TagAppend, TagFinite
  <2>5. Starting("imp")' = Starting("imp") /\ Starting("reg")' = Starting("reg")
    BY <1>0 DEF CV, Starting
  <2>6. /\ \A j \in DOMAIN wire' : wire'[j].tag \in {"imp", "reg"}
        /\ \A j \in DOMAIN iq' : iq'[j].id \in SymH
    BY <1>1, <2>1, <2>2, <2>3
  <2>7. Len(iq') = NT(wire', "imp") + Starting("imp")' BY <1>1, <2>2, <2>4, <2>5, TagFinite DEF Starting
  <2>8. Len(rq') = NT(wire', "reg") + Starting("reg")' BY <1>0, <1>1, <2>4, <2>5
  <2>. QED BY <1>0, <2>1, <2>2, <2>6, <2>7, <2>8 DEF HI, HT, AbsOK, IsSq, Range
<1>. QED BY <1>4, <1>5, <1>6 DEF HI

LEMMA FlushRegStep ==
  ASSUME HI, FlushReg
  PROVE  HI'
<1>0. /\ reg # <<>> /\ reg' = Tail(reg)
      /\ wire' = Append(wire, [tag |-> "reg", json |-> RegJ(Head(reg))])
      /\ rq' = Append(rq, C!AbsRow(Head(reg))) /\ iq' = iq
      /\ UNCHANGED <<CV, in, ws, nci, pc, v, eid, sid, ret, tok, rcur, cpc, rid, rtoks, imp>>
  BY DEF FlushReg, Write, CV, dstate, dlocals
<1>1. /\ IsSq(reg) /\ \A j \in DOMAIN reg : RegOK(reg[j])
      /\ IsSq(wire) /\ \A j \in DOMAIN wire : wire[j].tag \in {"imp", "reg"}
      /\ IsSq(rq) /\ \A j \in DOMAIN rq : AbsOK(rq[j])
      /\ Len(iq) = NT(wire, "imp") + Starting("imp")
      /\ Len(rq) = NT(wire, "reg") + Starting("reg")
  BY DEF HI, HP, HT
<1>2. /\ IsSq(Tail(reg)) /\ DOMAIN Tail(reg) = 1 .. Len(reg) - 1
      /\ \A j \in 1 .. Len(reg) - 1 : Tail(reg)[j] = reg[j + 1]
      /\ Head(reg) = reg[1] /\ Len(reg) \in Nat \ {0} /\ DOMAIN reg = 1 .. Len(reg)
  BY <1>0, <1>1, TailSq, SqLen
<1>3. AbsOK(C!AbsRow(Head(reg))) BY <1>1, <1>2, AbsRowOK
<1>4. HP'
  <2>1. IsSq(reg') /\ \A j \in DOMAIN reg' : RegOK(reg'[j]) BY <1>0, <1>1, <1>2
  <2>. QED BY <1>0, <2>1 DEF HI, HP, Win, Keys, IsSq, Range
<1>5. HC' BY <1>0, HCFrame DEF HI
<1>6. HT'
  <2>1. /\ IsSq(wire') /\ DOMAIN wire' = 1 .. Len(wire) + 1
        /\ wire'[Len(wire) + 1] = [tag |-> "reg", json |-> RegJ(Head(reg))]
        /\ \A j \in 1 .. Len(wire) : wire'[j] = wire[j]
        /\ DOMAIN wire = 1 .. Len(wire) /\ Len(wire) \in Nat
    BY <1>0, <1>1, AppendSq, SqLen
  <2>2. /\ IsSq(rq') /\ DOMAIN rq' = 1 .. Len(rq) + 1 /\ Len(rq') = Len(rq) + 1
        /\ rq'[Len(rq) + 1] = C!AbsRow(Head(reg))
        /\ \A j \in 1 .. Len(rq) : rq'[j] = rq[j]
        /\ DOMAIN rq = 1 .. Len(rq) /\ Len(rq) \in Nat
    BY <1>0, <1>1, AppendSq, SqLen
  <2>4. /\ NT(wire', "reg") = NT(wire, "reg") + 1
        /\ NT(wire', "imp") = NT(wire, "imp")
    BY <1>0, <1>1, TagAppend, TagFinite
  <2>5. Starting("imp")' = Starting("imp") /\ Starting("reg")' = Starting("reg")
    BY <1>0 DEF CV, Starting
  <2>6. /\ \A j \in DOMAIN wire' : wire'[j].tag \in {"imp", "reg"}
        /\ \A j \in DOMAIN rq' : AbsOK(rq'[j])
    BY <1>1, <1>3, <2>1, <2>2
  <2>7. Len(rq') = NT(wire', "reg") + Starting("reg")' BY <1>1, <2>2, <2>4, <2>5, TagFinite DEF Starting
  <2>8. Len(iq') = NT(wire', "imp") + Starting("imp")' BY <1>0, <1>1, <2>4, <2>5
  <2>. QED BY <1>0, <2>1, <2>2, <2>6, <2>7, <2>8 DEF HI, HT, IsSq, Range
<1>. QED BY <1>4, <1>5, <1>6 DEF HI
====
