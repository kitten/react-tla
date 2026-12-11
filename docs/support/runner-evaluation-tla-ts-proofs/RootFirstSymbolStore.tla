---- MODULE RootFirstSymbolStore ----
EXTENDS RootFirstSymbolSuccessor

\* Full successor tuples. R3686 writes the caller's resolved tokens,
\* not the import queue, written-symbol map, or regular row queue.
ReturnImage(i, pre) ==
  LET c == pre[1] IN
  CASE i = 0 -> [pre EXCEPT ![1] = [c EXCEPT ![13] = "ret", ![22] = C!B!ById(c[20])]]
    [] i = 1 -> [pre EXCEPT ![1] = [c EXCEPT ![3] = IF c[1] = "walk" THEN "R3686" ELSE "T7817",
                            ![13] = "idle", ![12] = c[22]]]
    [] i = 2 -> [pre EXCEPT ![1] = [c EXCEPT ![3] = "ret", ![4] = c[4] + 1,
                            ![5] = c[5] \cup {<<C!A!Order[c[4]], c[12]>>}]]

ReturnTuple(i, pre, post) ==
  /\ CASE i = 0 -> pre[1][3] = "sym" /\ pre[1][13] = "L5374"
       [] i = 1 -> pre[1][3] = "sym" /\ pre[1][13] = "ret"
       [] i = 2 -> pre[1][3] = "R3686"
       [] OTHER -> FALSE
  /\ post = ReturnImage(i, pre)

SelectedReturnStep(i) ==
  /\ CallerStep
  /\ CASE i = 0 -> C!SymStep /\ C!B!L5374
       [] i = 1 -> C!SymRet
       [] i = 2 -> C!R3686
       [] OTHER -> FALSE

\* The actual guarded actions and frame conditions, independently of
\* the value construction below.
THEOREM ReturnTupleEdge ==
  ASSUME NEW i \in 0 .. 2
  PROVE SelectedReturnStep(i) <=> ReturnTuple(i, vars, vars')
<1>1. CASE i = 0
  <2>1. SelectedReturnStep(i) <=>
        /\ cpc = "sym" /\ C!B!L5374
        /\ UNCHANGED <<C!callerVars, schedV, clientV, joinV, ghostV>>
    BY <1>1 DEF SelectedReturnStep, CallerStep, C!SymStep, C!B!L5374
  <2>. QED BY <1>1, <2>1 DEF ReturnTuple, ReturnImage, vars, callerV, C!callerVars, C!B!L5374
<1>2. CASE i = 1
  <2>1. SelectedReturnStep(i) <=> C!SymRet /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
    BY <1>2 DEF SelectedReturnStep, CallerStep, C!SymRet
  <2>. QED BY <1>2, <2>1 DEF ReturnTuple, ReturnImage, vars, callerV, C!SymRet
<1>3. CASE i = 2
  <2>1. SelectedReturnStep(i) <=> C!R3686 /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
    BY <1>3 DEF SelectedReturnStep, CallerStep, C!R3686
  <2>. QED BY <1>3, <2>1 DEF ReturnTuple, ReturnImage, vars, callerV, C!R3686, C!symVars
<1>. QED BY <1>1, <1>2, <1>3

FirstToken == C!B!ById(1)
FirstStored == {<<FirstField, FirstToken>>}

ReturnReady(i, t) ==
  LET c == t[1] IN
  /\ TailShape(t) /\ c[1] = "walk" /\ c[20] = 1
  /\ CASE i = 0 -> c[3] = "sym" /\ c[13] = "L5374" /\ c[4] = 1 /\ c[5] = {}
       [] i = 1 -> c[3] = "sym" /\ c[13] = "ret" /\ c[4] = 1 /\ c[5] = {}
                    /\ c[22] = FirstToken
       [] i = 2 -> c[3] = "R3686" /\ c[13] = "idle" /\ c[4] = 1 /\ c[5] = {}
                    /\ c[22] = FirstToken /\ c[12] = FirstToken
       [] i = 3 -> c[3] = "ret" /\ c[13] = "idle" /\ c[4] = 2 /\ c[5] = FirstStored
                    /\ c[22] = FirstToken /\ c[12] = FirstToken

\* At entry the import row is already queued and the map is already
\* published. This projection separates those facts from token storage.
PublicationFrame(t) ==
  LET c == t[1] IN <<c[2], c[7], c[10], c[14], c[15], c[16], c[17], c[18]>>

THEOREM ReturnPublicationFrame ==
  ASSUME NEW i \in 0 .. 2, NEW t, NEW u, TailShape(t), ReturnTuple(i,t,u)
  PROVE PublicationFrame(u) = PublicationFrame(t)
<1>1. CASE i = 0 BY <1>1 DEF ReturnTuple, ReturnImage, PublicationFrame, TailShape
<1>2. CASE i = 1 BY <1>2 DEF ReturnTuple, ReturnImage, PublicationFrame, TailShape
<1>3. CASE i = 2 BY <1>3 DEF ReturnTuple, ReturnImage, PublicationFrame, TailShape
<1>. QED BY <1>1, <1>2, <1>3

LEMMA ReturnImageShape ==
  ASSUME NEW i \in 0 .. 2, NEW t, TailShape(t)
  PROVE TailShape(ReturnImage(i,t))
<1>1. CASE i = 0 BY <1>1 DEF TailShape, ReturnImage
<1>2. CASE i = 1 BY <1>2 DEF TailShape, ReturnImage
<1>3. CASE i = 2 BY <1>3 DEF TailShape, ReturnImage
<1>. QED BY <1>1, <1>2, <1>3

LEMMA FirstStoreSlot ==
  ASSUME NF \in Nat \ {0}
  PROVE C!A!Order[1] = FirstField
<1>1. 1 \in 1 .. NF OBVIOUS
<1>. QED BY <1>1 DEF C!A!Order, FirstField, ID!Slot

LEMMA SerializeFirstToken ==
  ASSUME NEW t, ReturnReady(0,t)
  PROVE /\ ReturnTuple(0,t,ReturnImage(0,t))
        /\ ReturnReady(1,ReturnImage(0,t))
<1>1. DEFINE u == ReturnImage(0,t)
<1>2. TailShape(u) BY ReturnImageShape DEF ReturnReady, u
<1>3. ReturnTuple(0,t,u) BY DEF ReturnReady, ReturnTuple, u
<1>. QED BY <1>2, <1>3 DEF TailShape, ReturnReady, u, ReturnImage, FirstToken, FirstStored

LEMMA HandFirstToken ==
  ASSUME NEW t, ReturnReady(1,t)
  PROVE /\ ReturnTuple(1,t,ReturnImage(1,t))
        /\ ReturnReady(2,ReturnImage(1,t))
<1>1. DEFINE u == ReturnImage(1,t)
<1>2. TailShape(u) BY ReturnImageShape DEF ReturnReady, u
<1>3. ReturnTuple(1,t,u) BY DEF ReturnReady, ReturnTuple, u
<1>. QED BY <1>2, <1>3 DEF TailShape, ReturnReady, u, ReturnImage, FirstToken, FirstStored

LEMMA StoreFirstToken ==
  ASSUME NF \in Nat \ {0}, NEW t, ReturnReady(2,t)
  PROVE /\ ReturnTuple(2,t,ReturnImage(2,t))
        /\ ReturnReady(3,ReturnImage(2,t))
<1>1. DEFINE u == ReturnImage(2,t)
<1>2. TailShape(u) BY ReturnImageShape DEF ReturnReady, u
<1>3. ReturnTuple(2,t,u) BY DEF ReturnReady, ReturnTuple, u
<1>. QED BY <1>2, <1>3, FirstStoreSlot DEF TailShape, ReturnReady, u, ReturnImage, FirstToken, FirstStored

LEMMA ReturnReadyStep ==
  ASSUME NF \in Nat \ {0}, NEW i \in 0 .. 2, NEW t, ReturnReady(i,t)
  PROVE /\ ReturnTuple(i,t,ReturnImage(i,t))
        /\ ReturnReady(i+1,ReturnImage(i,t))
<1>1. CASE i = 0 BY <1>1, SerializeFirstToken
<1>2. CASE i = 1 BY <1>2, HandFirstToken
<1>3. CASE i = 2 BY <1>3, StoreFirstToken
<1>. QED BY <1>1, <1>2, <1>3

\* MissStage records the symbol path. Its first-walk context supplies
\* the walk label and empty resolved tokens, neither written on that path.
THEOREM FirstReturnEntry ==
  ASSUME MissStage(9), lab = "walk", rtoks = {}
  PROVE ReturnReady(0,vars)
BY DEF MissStage, Locations, ReturnReady, TailShape, vars, callerV

THEOREM FirstReturnWitness ==
  ASSUME NF \in Nat \ {0}, MissStage(9), lab = "walk", rtoks = {}
  PROVE \E returned, handed, stored :
    /\ ReturnTuple(0,vars,returned) /\ ReturnReady(1,returned)
    /\ ReturnTuple(1,returned,handed) /\ ReturnReady(2,handed)
    /\ ReturnTuple(2,handed,stored) /\ ReturnReady(3,stored)
<1>1. ReturnReady(0,vars) BY FirstReturnEntry
<1>2. PICK returned : ReturnTuple(0,vars,returned) /\ ReturnReady(1,returned)
  <2>1. WITNESS ReturnImage(0,vars)
  <2>. QED BY <1>1, ReturnReadyStep
<1>3. PICK handed : ReturnTuple(1,returned,handed) /\ ReturnReady(2,handed)
  <2>1. WITNESS ReturnImage(1,returned)
  <2>. QED BY <1>2, ReturnReadyStep
<1>4. PICK stored : ReturnTuple(2,handed,stored) /\ ReturnReady(3,stored)
  <2>1. WITNESS ReturnImage(2,handed)
  <2>. QED BY <1>3, ReturnReadyStep
<1>5. WITNESS returned, handed, stored
<1>. QED BY <1>2, <1>3, <1>4

THEOREM LiveFirstReturnStep ==
  ASSUME NF \in Nat \ {0}, NEW i \in 0 .. 2, ReturnReady(i,vars), SelectedReturnStep(i)
  PROVE /\ Next /\ ReturnTuple(i,vars,vars') /\ ReturnReady(i+1,vars')
        /\ UNCHANGED <<in,schedV,clientV,joinV,ghostV>>
<1>1. ReturnTuple(i,vars,vars') BY ReturnTupleEdge
<1>2. Next /\ UNCHANGED <<schedV,clientV,joinV,ghostV>>
  BY DEF SelectedReturnStep, CallerStep, Next, Producer
<1>3. TailShape(vars) BY DEF vars, callerV, TailShape
<1>4. UNCHANGED in BY <1>1, <1>3, ReturnPublicationFrame DEF PublicationFrame, vars, callerV
<1>. QED BY <1>1, <1>2, <1>4, ReturnReadyStep DEF ReturnTuple

====
