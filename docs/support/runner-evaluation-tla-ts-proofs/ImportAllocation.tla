---- MODULE ImportAllocation ----
EXTENDS IdpClient

\* L5370 reserves the ID, before L5371 enqueues it and L5373 publishes
\* it in ws. Count the reservation in the same graph as the written map.
Reserved == pc \in {"L5371", "L5373"}
WrittenOf(w) == {<<w[s], s.d>> : s \in DOMAIN w}
Written == WrittenOf(ws)
Allocation == Written \cup (IF Reserved THEN {<<sid, v.d>>} ELSE {})

Rank ==
  /\ nci \in Nat
  /\ \A s \in DOMAIN ws : ws[s] < nci - Win
  /\ Reserved => sid = nci - 1
  /\ pc \in {"L5359", "L5369", "L5370", "L5371", "L5373"} => name = v.d
  /\ \A s,t \in DOMAIN ws : ws[s] = ws[t] => s = t

Unique == \A i,k,l : <<i,k>> \in Allocation /\ <<i,l>> \in Allocation => k = l

LEMMA UniqueKey ==
  ASSUME HP, Rank PROVE Unique
<1>1. \A s \in DOMAIN ws : ws[s] \in SymH /\ ws[s] < nci - Win
  BY DEF HP, Rank
<1>2. Reserved => /\ Win = 1 /\ sid = nci - 1
  BY DEF Reserved, Rank, Win
<1>3. ASSUME NEW i, NEW k, NEW l
      PROVE <<i,k>> \in Allocation /\ <<i,l>> \in Allocation => k = l
  <2>0. CASE <<i,k>> \in Allocation /\ <<i,l>> \in Allocation
    <3>1. <<i,k>> \in Written \/ (Reserved /\ i = sid /\ k = v.d)
      BY <2>0 DEF Allocation
    <3>2. <<i,l>> \in Written \/ (Reserved /\ i = sid /\ l = v.d)
      BY <2>0 DEF Allocation
    <3>3. CASE Reserved /\ i = sid
      <4>1. \A s \in DOMAIN ws : ws[s] # i BY <3>3, <1>1, <1>2
      <4>. QED BY <3>1, <3>2, <4>1 DEF Written, WrittenOf
    <3>4. CASE ~(Reserved /\ i = sid)
      <4>1. PICK s \in DOMAIN ws : i = ws[s] /\ k = s.d BY <3>1, <3>4 DEF Written, WrittenOf
      <4>2. PICK t \in DOMAIN ws : i = ws[t] /\ l = t.d BY <3>2, <3>4 DEF Written, WrittenOf
      <4>3. s = t BY <4>1, <4>2 DEF Rank
      <4>. QED BY <4>1, <4>2, <4>3
    <3>. QED BY <3>3, <3>4
  <2>. QED BY <2>0
<1>. QED BY <1>3 DEF Unique

LEMMA WrittenExtend ==
  ASSUME NEW w, NEW t, NEW v0, NEW i,
    v0 \notin DOMAIN w, DOMAIN t = DOMAIN w \cup {v0}, t[v0] = i,
    \A s \in DOMAIN w : t[s] = w[s]
  PROVE WrittenOf(t) = WrittenOf(w) \cup {<<i,v0.d>>}
<1>1. ASSUME NEW p \in WrittenOf(t) PROVE p \in WrittenOf(w) \cup {<<i,v0.d>>}
  BY DEF WrittenOf
<1>2. ASSUME NEW s \in DOMAIN w PROVE <<w[s],s.d>> \in WrittenOf(t)
<2>1. s \in DOMAIN t /\ t[s] = w[s] OBVIOUS
<2>. QED BY <2>1 DEF WrittenOf
<1>3. v0 \in DOMAIN t OBVIOUS
<1>4. <<i,v0.d>> \in WrittenOf(t) BY <1>3 DEF WrittenOf
<1>. QED BY <1>1, <1>2, <1>4 DEF WrittenOf

LEMMA CallerAllocation ==
  ASSUME HP, Rank, CallerStep
  PROVE /\ Rank' /\ Allocation \subseteq Allocation'
        /\ (imp' = imp \/ \E r : imp' = Append(imp,r)
                            /\ <<r.id,r.ref[2]>> \in Allocation')
<1>0. \/ C!R3668 \/ C!R3686 \/ C!E7687 \/ C!E7821 \/ C!SymRet
       \/ C!B!L5352 \/ C!B!L5353 \/ C!B!L5357 \/ C!B!L5359 \/ C!B!L5369
       \/ C!B!L5370 \/ C!B!L5371 \/ C!B!L5373 \/ C!B!L5374
  BY DEF CallerStep, C!SymStep
<1>1. CASE C!B!L5370
  <2>1. /\ Rank' /\ ~Reserved /\ Reserved'
        /\ ws' = ws /\ imp' = imp
    BY <1>1 DEF C!B!L5370, Rank, Reserved, Win
  <2>. QED BY <2>1 DEF Allocation, Written, WrittenOf
<1>2. CASE C!B!L5371
  <2>1. /\ Rank' /\ Allocation' = Allocation
        /\ imp' = Append(imp, C!B!SymRow(sid,name))
        /\ <<sid,name>> \in Allocation'
    BY <1>2 DEF C!B!L5371, Rank, Reserved, Win, Allocation, Written, WrittenOf
  <2>. QED BY <2>1 DEF C!B!SymRow
<1>3. CASE C!B!L5373
  <2>1. /\ v \notin DOMAIN ws /\ sid = nci - 1
        /\ \A s \in DOMAIN ws : ws[s] \in SymH /\ ws[s] < nci - 1
    BY <1>3 DEF C!B!L5373, HP, Rank, Reserved, Win
  <2>2. /\ DOMAIN ws' = DOMAIN ws \cup {v} /\ ws'[v] = sid
        /\ \A s \in DOMAIN ws : ws'[s] = ws[s]
    BY <1>3, <2>1 DEF C!B!L5373
  <2>a. nci' = nci /\ nci \in Nat /\ pc' = "L5374"
    BY <1>3 DEF C!B!L5373, Rank
  <2>b. ASSUME NEW s \in DOMAIN ws PROVE ws'[s] # sid /\ ws'[s] < nci'
    <3>1. ws'[s] = ws[s] BY <2>2
    <3>2. ws[s] \in Int /\ ws[s] < nci - 1 BY <2>1, SymHEnum
    <3>. QED BY <3>1, <3>2, <2>1, <2>a
  <2>c. \A s \in DOMAIN ws' : ws'[s] < nci'
    BY <2>1, <2>2, <2>a, <2>b
  <2>d. \A s,t \in DOMAIN ws' : ws'[s] = ws'[t] => s = t
    <3>1. \A s,t \in DOMAIN ws : ws'[s] = ws'[t] => s = t
      BY <2>2 DEF Rank
    <3>. QED BY <3>1, <2>2, <2>b
  <2>3. Rank' BY <2>a, <2>c, <2>d DEF Rank, Win, Reserved
  <2>4. WrittenOf(ws') = WrittenOf(ws) \cup {<<sid,v.d>>}
    BY <2>1, <2>2, WrittenExtend
  <2>5. Allocation' = Allocation
    BY <1>3, <2>4 DEF C!B!L5373, Allocation, Written, Reserved
  <2>. QED BY <2>3, <2>5, <1>3 DEF C!B!L5373
<1>4. CASE C!R3668 \/ C!R3686 \/ C!E7687 \/ C!E7821 \/ C!SymRet
       \/ C!B!L5352 \/ C!B!L5353 \/ C!B!L5357 \/ C!B!L5359 \/ C!B!L5369 \/ C!B!L5374
  <2>1. /\ UNCHANGED <<ws, nci, imp>>
        /\ ~Reserved /\ ~Reserved'
        /\ (pc' \in {"L5359", "L5369", "L5370", "L5371", "L5373"} => name' = v'.d)
    BY <1>4 DEF HP, Rank, Reserved, C!R3668, C!Enter, C!R3686, C!E7687,
        C!E7821, C!SymRet, C!symVars, C!B!L5352, C!B!L5353, C!B!L5357,
        C!B!L5359, C!B!L5369, C!B!L5374
  <2>. QED BY <2>1 DEF Allocation, Written, WrittenOf, Rank, Win, Reserved
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4

LEMMA AllocationFrame ==
  ASSUME [Next]_vars, ~CallerStep
  PROVE UNCHANGED <<ws,nci,pc,sid,v,name>>
BY DEF Next, Producer, Client, Sched, BeginWalk, Begin, EndWalk, FlushImp,
       FlushReg, BeginRow, BeginRead, ClientStep, EndClient, Finished, vars, callerV

LEMMA RankInit == Init => Rank
BY DEF Init, Rank, Reserved, Win, C!NoMap

LEMMA RankStep ==
  ASSUME HI, Rank, [Next]_vars
  PROVE Rank' /\ Allocation \subseteq Allocation'
<1>1. CASE CallerStep BY <1>1, CallerAllocation DEF HI
<1>2. CASE ~CallerStep
  <2>1. UNCHANGED <<ws,nci,pc,sid,v,name>> BY <1>2, AllocationFrame
  <2>. QED BY <2>1 DEF Rank, Allocation, Written, WrittenOf, Win, Reserved
<1>. QED BY <1>1, <1>2

THEOREM LiveAllocation ==
  ASSUME CP
  PROVE Spec => [](Rank /\ Unique) /\ [](Allocation \subseteq Allocation')
<1>1. Spec => []HI BY HSpec
<1>2. Init => Rank BY RankInit
<1>3. Rank /\ HI /\ [Next]_vars => Rank' /\ Allocation \subseteq Allocation' BY RankStep
<1>4. Rank /\ HI => Unique BY UniqueKey DEF HI
<1>. QED BY <1>1, <1>2, <1>3, <1>4, PTL DEF Spec
====
