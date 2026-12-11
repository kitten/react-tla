---- MODULE RootFirstSymbolSuccessor ----
EXTENDS RootFirstSymbolPath

\* Update only the fields written by each statement. The rest of the
\* caller tuple and all four outer frames are copied from the input.
\* The caller indices follow callerV: pc, ws, nci, pend, imp are
\* 13..17, with v at 18, sid at 20 and name at 21.
SymbolImage(i, pre) ==
  LET c == pre[1] IN
  CASE i = 5 -> [pre EXCEPT ![1][13] = "L5370", ![1][16] = c[16] + 1]
    [] i = 6 -> [pre EXCEPT ![1][13] = "L5371", ![1][15] = c[15] + 1,
                            ![1][20] = c[15]]
    [] i = 7 -> [pre EXCEPT ![1][13] = "L5373",
                            ![1][17] = Append(c[17], C!B!SymRow(c[20],c[21]))]
    [] i = 8 -> [pre EXCEPT ![1][13] = "L5374",
                            ![1][14] = [s \in DOMAIN c[14] \cup {c[18]} |->
                                          IF s = c[18] THEN c[20] ELSE c[14][s]]]

SymbolTuple(i, pre, post) ==
  /\ i \in 5 .. 8
  /\ pre[1][3] = "sym" /\ pre[1][13] = Locations[i]
  /\ post = SymbolImage(i, pre)

\* Correspondence to the actual selected action, not an ENABLED claim.
THEOREM SymbolTupleEdge ==
  ASSUME NEW i \in 5 .. 8
  PROVE SelectedSymbolStep(i) <=> SymbolTuple(i, vars, vars')
<1>1. SelectedSymbolStep(i) <=>
      /\ cpc = "sym" /\ SymbolStatement(i)
      /\ UNCHANGED <<C!callerVars, schedV, clientV, joinV, ghostV>>
  BY DEF SelectedSymbolStep, CallerStep, C!SymStep, SymbolStatement
<1>2. CASE i = 5
  BY <1>1, <1>2 DEF SymbolStatement, C!B!L5369, C!callerVars, SymbolTuple,
                     SymbolImage, Locations, vars, callerV
<1>3. CASE i = 6
  BY <1>1, <1>3 DEF SymbolStatement, C!B!L5370, C!callerVars, SymbolTuple,
                     SymbolImage, Locations, vars, callerV
<1>4. CASE i = 7
  BY <1>1, <1>4 DEF SymbolStatement, C!B!L5371, C!callerVars, SymbolTuple,
                     SymbolImage, Locations, vars, callerV
<1>5. CASE i = 8
  BY <1>1, <1>5 DEF SymbolStatement, C!B!L5373, C!callerVars, SymbolTuple,
                     SymbolImage, Locations, vars, callerV
<1>. QED BY <1>2, <1>3, <1>4, <1>5

THEOREM SymbolTupleStage ==
  ASSUME NEW i \in 5 .. 8, MissStage(i), SymbolTuple(i, vars, vars')
  PROVE /\ MissStage(i+1)' /\ Next
        /\ UNCHANGED <<in, schedV, clientV, joinV, ghostV>>
<1>1. SelectedSymbolStep(i) BY SymbolTupleEdge
<1>. QED BY <1>1, SmallMissEdge

TailShape(t) == DOMAIN t = 1 .. 5 /\ DOMAIN t[1] = 1 .. 24

LEMMA TailImageShape ==
  ASSUME NEW i \in 5 .. 8, NEW t, TailShape(t)
  PROVE TailShape(SymbolImage(i,t))
<1>1. CASE i = 5 BY <1>1 DEF TailShape, SymbolImage
<1>2. CASE i = 6 BY <1>2 DEF TailShape, SymbolImage
<1>3. CASE i = 7 BY <1>3 DEF TailShape, SymbolImage
<1>4. CASE i = 8 BY <1>4 DEF TailShape, SymbolImage
<1>. QED BY <1>1, <1>2, <1>3, <1>4

\* The primeless guard extracts only the fields needed to construct
\* the next tuple and distinguish reservation, append and publication.
TailReady(i,t,key) ==
  LET c == t[1] IN
  /\ TailShape(t)
  /\ c[3] = "sym" /\ c[13] = Locations[i]
  /\ c[18] = key /\ c[21] = key.d
  /\ c[16] = (IF i = 5 THEN 1 ELSE 2)
  /\ c[15] = (IF i <= 6 THEN 1 ELSE 2)
  /\ i >= 7 => c[20] = 1
  /\ c[17] = (IF i <= 7 THEN <<>> ELSE Append(<<>>, C!B!SymRow(1,key.d)))
  /\ IF i = 9 THEN DOMAIN c[14] = {key} /\ c[14][key] = 1 ELSE DOMAIN c[14] = {}

LEMMA TailReadyStep ==
  ASSUME NEW i \in 5 .. 8, NEW t, NEW key, TailReady(i,t,key)
  PROVE \E u : SymbolTuple(i,t,u) /\ TailReady(i+1,u,key)
<1>1. DEFINE u == SymbolImage(i,t)
<1>2. TailShape(u) BY TailImageShape DEF TailReady, u
<1>3. SymbolTuple(i,t,u) BY DEF TailReady, SymbolTuple, u
<1>4. ASSUME i = 5 PROVE TailReady(i+1,u,key)
  BY <1>2, <1>4 DEF TailReady, TailShape, u, SymbolImage, Locations
<1>5. ASSUME i = 6 PROVE TailReady(i+1,u,key)
  BY <1>2, <1>5 DEF TailReady, TailShape, u, SymbolImage, Locations
<1>6. ASSUME i = 7 PROVE TailReady(i+1,u,key)
  BY <1>2, <1>6 DEF TailReady, TailShape, u, SymbolImage, Locations
<1>7. ASSUME i = 8 PROVE TailReady(i+1,u,key)
  BY <1>2, <1>7 DEF TailReady, TailShape, u, SymbolImage, Locations
<1>8. WITNESS u
<1>. QED BY <1>3, <1>4, <1>5, <1>6, <1>7

\* Construct the four selected values from the audited L5369 entry.
\* In particular the import row appears one edge before the map entry.
THEOREM SymbolTailWitness ==
  ASSUME MissStage(5)
  PROVE \E charged, taken, queued, published :
    /\ SymbolTuple(5, vars, charged) /\ TailReady(6,charged,v)
    /\ SymbolTuple(6, charged, taken) /\ TailReady(7,taken,v)
    /\ SymbolTuple(7, taken, queued) /\ TailReady(8,queued,v)
    /\ SymbolTuple(8, queued, published) /\ TailReady(9,published,v)
<1>1. TailReady(5,vars,v) BY DEF TailReady, TailShape, MissStage, Locations, vars, callerV
<1>2. DEFINE charged == SymbolImage(5, vars)
<1>3. /\ SymbolTuple(5,vars,charged) /\ TailReady(6,charged,v)
  BY <1>1 DEF charged, SymbolTuple, TailReady, TailShape, SymbolImage, Locations, vars
<1>4. PICK taken : SymbolTuple(6,charged,taken) /\ TailReady(7,taken,v)
  BY <1>3, TailReadyStep
<1>5. PICK queued : SymbolTuple(7,taken,queued) /\ TailReady(8,queued,v)
  BY <1>4, TailReadyStep
<1>6. DEFINE published == SymbolImage(8, queued)
<1>7. /\ SymbolTuple(8,queued,published) /\ TailReady(9,published,v)
  BY <1>5 DEF published, SymbolTuple, TailReady, TailShape, SymbolImage, Locations
<1>8. WITNESS charged, taken, queued, published
<1>. QED BY <1>3, <1>4, <1>5, <1>7

====
