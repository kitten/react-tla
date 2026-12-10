---- MODULE RootRankBound ----
EXTENDS RootOrdinalDeletion

\* The existing H symbol budget, not a bound on the number of slots.
THEOREM FirstPrefixProper ==
  ASSUME NEW n \in Nat, NEW pool, IsFiniteSet(pool),
         NEW input, Input(n,pool,input), NEW j \in Idx(n),
         FirstAt(input,j,Idx(n))
  PROVE LET all == {SourceSym(x) : x \in pool}
            p == Prefix(input,j - 1)
        IN /\ p \subseteq all
           /\ p # all
           /\ IsFiniteSet(all)
           /\ Cardinality(all) <= Cardinality(pool)
<1> DEFINE p == Prefix(input,j - 1)
           all == {SourceSym(x) : x \in pool}
<1>1. \A i \in Idx(n) : Desc(input,i) \in pool
  BY DEF Input, Slots, SymVals, Desc, SymVal
<1>2. \A i \in Idx(j - 1) : i \in Idx(n) /\ i < j BY DEF Idx
<1>3. p \subseteq all /\ Symbol(input,j) \in all
  BY <1>1, <1>2 DEF p, all, Prefix, Symbol
<1>4. Symbol(input,j) \notin p
  BY <1>2 DEF p, Prefix, FirstAt, Symbol, SourceSym
<1>5. IsFiniteSet(all) /\ Cardinality(all) <= Cardinality(pool)
  BY FS_Image, Isa DEF all
<1>. QED BY <1>3, <1>4, <1>5 DEF p, all
====
