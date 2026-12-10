---- MODULE RootFieldWrite ----
EXTENDS ReleaseValue

FieldId == prow[pi][2][2]
InitGuard == dpc = "P2821" => cs[FieldId] = "init"

\* The action has only these three branches. In particular, pending
\* cannot enter P2821, and the exact status is about the post-state cursor.
THEOREM InitAfter2695 ==
  ASSUME ClientStep, dpc = "P2695", FieldId \in DOMAIN cs,
         cs[FieldId] \in {"resolved", "init", "pending"}
  PROVE /\ UNCHANGED <<prow, pi>>
        /\ InitGuard'
        /\ (dpc' = "P2821") <=> (cs[FieldId] # "pending")
        /\ cs[FieldId] = "pending" => dpc' = "P2357"
<1>1. D!P2695 BY RvBy
<1>2. UNCHANGED <<prow, pi>> BY <1>1 DEF D!P2695, D!locals
<1>3. CASE cs[FieldId] = "resolved"
  BY <1>1, <1>2, <1>3 DEF D!P2695, FieldId, InitGuard
<1>4. CASE cs[FieldId] = "init"
  BY <1>1, <1>2, <1>4 DEF D!P2695, FieldId, InitGuard
<1>5. CASE cs[FieldId] = "pending"
  BY <1>1, <1>2, <1>5 DEF D!P2695, FieldId, InitGuard
<1>. QED BY <1>3, <1>4, <1>5

\* Lift only the status class test from the product. The driver's status
\* may differ from this run's exact status. RowP/FPRel/PosAt identify k,
\* and CsK supplies the class equality at that field, not InitGuard.
StatusClass(x) == IF x = "init" THEN "resolved" ELSE x

THEOREM AlignedEntry ==
  ASSUME NEW k, NEW driverStatus, pi = k, ClientStep, dpc = "P2695", RvVI,
         StatusClass(cs[FieldId]) = StatusClass(driverStatus)
  PROVE /\ pi' = k
        /\ (driverStatus = "pending" => dpc' = "P2357")
        /\ (driverStatus # "pending" => dpc' = "P2821" /\ cs'[prow'[k][2][2]] = "init")
<1>0. /\ FieldId \in DOMAIN cs
      /\ cs[FieldId] \in {"resolved", "init", "pending"}
  BY DEF RvVI, RvDom, RvRow, RvField, SymH, FieldId
<1>1. (cs[FieldId] = "pending") <=> (driverStatus = "pending") BY DEF StatusClass
<1>2. UNCHANGED <<prow, pi>> /\ InitGuard' /\
      ((dpc' = "P2821") <=> (cs[FieldId] # "pending")) /\
      (cs[FieldId] = "pending" => dpc' = "P2357") BY <1>0, InitAfter2695
<1>. QED BY <1>1, <1>2 DEF InitGuard, FieldId

THEOREM ClassDoesNotGiveInit ==
  StatusClass("resolved") = StatusClass("init") /\ "resolved" # "init"
BY DEF StatusClass

\* Between entry and write, stutter or a non-writing product step must
\* preserve the guard's inputs. Only the active field status is needed.
THEOREM InitFrame ==
  ASSUME InitGuard, UNCHANGED <<dpc, prow, pi>>,
         dpc = "P2821" => cs'[FieldId] = cs[FieldId]
  PROVE InitGuard'
BY DEF InitGuard, FieldId

\* Of the joint parse actions, only P2695 can establish the guard
\* nonvacuously. Dispatch is proved here without a second live instance.
THEOREM ParseGuardStep ==
  ASSUME ClientStep, RvVI, dpc \in {"P1344", "P6542"} \cup RvField
  PROVE InitGuard'
<1>1. CASE dpc = "P2695"
  <2>1. /\ FieldId \in DOMAIN cs
        /\ cs[FieldId] \in {"resolved", "init", "pending"}
    BY <1>1 DEF RvVI, RvDom, RvRow, RvField, SymH, FieldId
  <2>. QED BY <1>1, <2>1, InitAfter2695
<1>2. CASE dpc = "P6542"
  <2>1. D!P6542 BY <1>2, RvBy
  <2>2. ~(pi > Len(prow)) => prow[pi][2][1] = "$" BY <1>2 DEF RvVI, RvRow
  <2>. QED BY <2>1, <2>2 DEF D!P6542, InitGuard
<1>3. CASE dpc = "P2672"
  BY <1>3, RvBy DEF D!P2672, InitGuard
<1>4. CASE dpc \in {"P1344", "P2357", "P2821"}
  BY <1>4, RvP1344, RvP2357, RvP2821 DEF InitGuard
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF RvField

\* Instantiate k with the aligned cursor of a kept field. Membership in
\* DOMAIN pv is what makes the EXCEPT a write, rather than a no-op.
THEOREM KeptFieldWrite ==
  ASSUME NEW k, ClientStep, dpc = "P2821", InitGuard, RvVI,
         pi = k, k \in 1 .. NF
  PROVE /\ dpc' = "P6542" /\ pi' = k + 1
        /\ DOMAIN pv' = DOMAIN pv
        /\ pv'[k] = D!SymV(D!KeyOf(FieldId))
        /\ \A j \in DOMAIN pv \ {k} : pv'[j] = pv[j]
<1>1. pv' = [pv EXCEPT ![pi] = cval[FieldId]] /\ pi' = pi + 1 /\ dpc' = "P6542"
  BY RvP2821 DEF FieldId
<1>2. /\ cs[FieldId] = "init" /\ FieldId \in SymH /\ k \in DOMAIN pv
  BY DEF InitGuard, RvVI, RvDom, RvRow, RvField, FieldId
<1>3. cval[FieldId] = D!SymV(D!KeyOf(FieldId))
  BY <1>2 DEF RvVI, RvSym, D!KeyOf
<1>. QED BY <1>1, <1>2, <1>3
====
