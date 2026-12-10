---- MODULE ImportQueueHead ----
EXTENDS ImportAllocation

AllocatedImports ==
  \A j \in DOMAIN iq : <<iq[j].id, iq[j].key>> \in Allocation

\* The match is for this entry only. AllocatedImports is a precondition,
\* not an invariant established from Init for every delivered import.
LEMMA ImportHeadTail ==
  ASSUME HI, ClientStep, E3745, dlab = "imp",
         IsSq(iq), iq # <<>>, chead = Head(iq), drid = chead.id,
         AllocatedImports
  PROVE /\ iq' = Tail(iq) /\ IsSq(iq') /\ Len(iq') = Len(iq) - 1
        /\ \A j \in DOMAIN iq' : iq'[j] = iq[j+1]
        /\ Allocation' = Allocation /\ AllocatedImports'
        /\ <<drid, chead.key>> \in Allocation
        /\ IF cs[drid] = "none"
           THEN crow'[drid] = D!SymRowJ(chead.key)
           ELSE prow' = D!SymRowJ(chead.key)
<1>1. iq' = Tail(iq) BY DEF E3745
<1>2. UNCHANGED <<ws, pc, sid, v>> BY DEF ClientStep, callerV
<1>3. Allocation' = Allocation BY <1>2 DEF Allocation, Written, WrittenOf, Reserved
<1>4. /\ IsSq(iq') /\ Len(iq') = Len(iq) - 1
      /\ Len(iq) \in Nat \ {0} /\ DOMAIN iq = 1 .. Len(iq)
      /\ DOMAIN iq' = 1 .. Len(iq) - 1
      /\ \A j \in DOMAIN iq' : iq'[j] = iq[j+1]
      /\ Head(iq) = iq[1]
  BY <1>1, TailSq, SqLen
<1>5. ASSUME NEW j \in DOMAIN iq'
      PROVE <<iq'[j].id, iq'[j].key>> \in Allocation'
  <2>1. j+1 \in DOMAIN iq /\ iq'[j] = iq[j+1] BY <1>4
  <2>. QED BY <2>1, <1>3 DEF AllocatedImports
<1>6. 1 \in DOMAIN iq /\ chead = iq[1] BY <1>4
<1>7. <<drid, chead.key>> \in Allocation BY <1>6 DEF AllocatedImports
<1>8. RowH = D!SymRowJ(chead.key) BY DEF RowH
<1>c. drid \in DOMAIN crow BY DEF E3745, HI, HC, SymH
<1>9. IF cs[drid] = "none"
      THEN crow'[drid] = RowH
      ELSE prow' = RowH
  BY <1>c DEF E3745
<1>10. AllocatedImports' BY <1>5 DEF AllocatedImports
<1>11. IF cs[drid] = "none"
       THEN crow'[drid] = D!SymRowJ(chead.key)
       ELSE prow' = D!SymRowJ(chead.key)
  BY <1>8, <1>9
<1>. QED BY <1>1, <1>3, <1>4, <1>7, <1>10, <1>11
====
