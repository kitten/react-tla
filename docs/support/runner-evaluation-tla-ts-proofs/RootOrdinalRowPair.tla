---- MODULE RootOrdinalRowPair ----
EXTENDS RootListProj, RootOrdinalStatic

\* The two supplied snapshots can come from different points on different
\* behaviors. This is symbolic on the existing H domain, with no Q60
\* cutoff and no execution of the product required.
THEOREM SuppliedOrdinalRowP ==
  ASSUME NEW sel, NFb \in Nat, NFs \in Nat, IsFiniteSet(Pool),
         Input(NFb,Pool,bin), Ordered(NFb,sel), DOMAIN sel = Idx(NFs),
         FirstClosed(NFb,bin,sel), sin = Small(bin,sel),
         B!IsList(bprow), B!IsList(sprow), Len(bprow) = NFb, Len(sprow) = NFs,
         OrdinalRow(bin,bws,NFb,bprow), OrdinalRow(sin,sws,NFs,sprow),
         MapIds(bws), MapIds(sws)
  PROVE \E g : RowPOf(Keep(sel), Pos(sel), g,
                         {bprow[j][2][2] : j \in Keep(sel)}, bprow, sprow)
<1> DEFINE kp == Keep(sel)
           ps == Pos(sel)
           ki == {bprow[j][2][2] : j \in kp}
<1>2. /\ kp \subseteq 1 .. Len(bprow)
      /\ ps \in [kp -> 1 .. Len(sprow)]
      /\ \A i,j \in kp : i < j => ps[i] < ps[j]
      /\ \A j \in 1 .. Len(sprow) : \E i \in kp : ps[i] = j
  BY Position, PositionMap DEF kp, ps, Idx
<1>4. PICK g : g \in [RankIds -> RankIds] /\ g[0] = 0 /\
         (\A i,j \in RankIds : i # j => g[i] # g[j]) /\
         \A j \in kp : sprow[ps[j]] = <<Slot(ps[j]), <<"$", g[bprow[j][2][2]]>>>>
  BY ExtendRowMap DEF kp, ps
<1>5. /\ g \in [Ids -> Ids] /\ g[Root] = Root
      /\ \A i,j \in Ids : i # j => g[i] # g[j]
  BY <1>4 DEF RankIds, Ids, Root
<1>6. \A j \in 1 .. Len(bprow) :
        bprow[j][1] = <<"f", j>> /\ bprow[j][2][1] = "$" /\ bprow[j][2][2] \in Ids \ {Root}
  BY OrdinalRowKeys DEF Idx, Slot, MapIds, Ids, Root
<1>7. \A j \in 1 .. Len(bprow) : bprow[j][2][2] \in ki =>
        \E i \in kp : i <= j /\ bprow[i][2][2] = bprow[j][2][2]
  BY OrdinalRowK2 DEF kp, ki, Idx
<1>8. \A j \in kp :
        sprow[ps[j]][1] = <<"f", ps[j]>> /\ sprow[ps[j]][2][1] = "$" /\
        sprow[ps[j]][2][2] = g[bprow[j][2][2]]
  BY <1>4 DEF Slot
<1>9. RowPOf(kp,ps,g,ki,bprow,sprow)
  BY <1>2, <1>5, <1>6, <1>7, <1>8 DEF RowPOf, ki
<1>. QED BY <1>9 DEF kp, ps, ki
====
