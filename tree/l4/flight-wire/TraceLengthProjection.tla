---- MODULE TraceLengthProjection ----
EXTENDS FlightLengthFrame
CONSTANT Pairs
VARIABLE idx
Start ==
 /\ idx \in DOMAIN Pairs
 /\ wd= <<>> /\ cur= <<>> /\ i=0 /\ pos=0 /\ st=Reset /\ out= <<>>
Hold == UNCHANGED <<idx,vars>>
Pair == Pairs[idx]
Full == Pair.full
Small == Pair.small
Rebase(seq) == [j \in DOMAIN seq |-> [seq[j] EXCEPT !.w = @ - Pair.drop]]
Parts(ps) == [k \in DOMAIN ps |-> Rebase(ps[k])]
Saved(s) == [s EXCEPT !.buf = Parts(@)]
HeadSize == IF Pair.installed THEN 4 ELSE 0
Shift == IF Full.chunk[1].w=HeadSize+1 THEN Pair.drop ELSE 0
Rows(es) == [n \in DOMAIN es |-> [es[n] EXCEPT !.parts = Parts(@)]]

\* @ref LLP 0175#b7
AdjacentSteps ==
 /\ Full.result=Iter(Full.st,Full.chunk,Full.offset)
 /\ Small.result=Iter(Small.st,Small.chunk,Small.offset)

\* @ref LLP 0175#b7
RebasedPass ==
 /\ Full.offset=Small.offset+Shift
 /\ Small.st=Saved(Full.st)
 /\ Small.chunk=Rebase(SubSeq(Full.chunk,Shift+1,Len(Full.chunk)))
 /\ Full.result.i=Small.result.i+Shift
 /\ Small.result.st=Saved(Full.result.st)
 /\ Small.result.brk=Full.result.brk
 /\ Small.result.out=Rows(Full.result.out)

\* @ref LLP 0180#b10
LiveRoute ==
 LET routed == Full.st.rs="blen" /\ Full.st.len=0 /\ Full.st.tag=65
     expected == IF ~routed THEN "" ELSE IF Pair.installed THEN "item" ELSE "definition"
 IN /\ Pair.before=expected /\ Pair.after=expected
====
