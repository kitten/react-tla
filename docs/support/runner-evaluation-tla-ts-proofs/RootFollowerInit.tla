---- MODULE RootFollowerInit ----
EXTENDS FlightScalarRunWake, FiniteSetTheorems

ID == INSTANCE RootInputDeletion

\* Primeless state witnesses in the order of RunWake.vars. NF is the
\* follower width in DeletedInit and the live width in InitCorrespondence.
EmptyFn == [j \in {} |-> 0]
Ids0(x) == [j \in D!Ids |-> x]
InitialCaller(input) ==
  <<"create", input, "idle", 1, {}, 0, FALSE, EmptyFn, EmptyFn, <<>>,
    0, Undef, "idle", C!NoMap, 1, 1, <<>>,
    Undef, Undef, Undef, Undef, Undef, A!Init0, 1>>
InitialSchedule ==
  <<"opening", FALSE, FALSE, "none", "idle", FALSE, {}, {0},
    TRUE, TRUE, 0, 0, {}, "pending", EmptyFn, EmptyFn, EmptyFn, TRUE>>
InitialClient ==
  <<"none", "idle",
    <<FALSE, Ids0("none"), Ids0(<<>>), Ids0(D!None), ObjNone,
      Ids0(<<>>), Ids0(FALSE), Ids0("obj"), Ids0(0)>>,
    <<>>, <<>>,
    <<0, 0, <<>>, FALSE, 1, NoneV, FALSE, "none", 0>>,
    <<"idle", "none", 0, <<>>, Ids0("obj"), Ids0(0), <<>>, Ids0("blocked"),
      Ids0("null"), Ids0(0), Ids0(TRUE), Ids0(0)>>>>
InitialJoin ==
  <<[rcur |-> 1, rtoks |-> {}, rid |-> 0, rdone |-> FALSE, ptask |-> EmptyFn,
     done |-> EmptyFn, reg |-> <<>>, ws |-> C!NoMap, nci |-> 1, pend |-> 1, imp |-> <<>>],
    [cs |-> Ids0("none"), crow |-> Ids0(<<>>), cval |-> Ids0(D!None),
     obj |-> ObjNone, refs |-> Ids0(<<>>), hval |-> Ids0("obj")],
    A!Row("none", 0, {}, 0), <<>>, <<>>, FALSE>>
InitialGhost ==
  <<{}, {}, Ids0(<<>>), <<>>, "none", {}, FALSE>>
InitialTuple(input) ==
  <<InitialCaller(input), InitialSchedule, InitialClient, InitialJoin, InitialGhost>>
InitialInput(q) == q[1][2]
InitialState(q) == InitialInput(q) \in InputsH /\ q = InitialTuple(InitialInput(q))

LEMMA InputsMatch == InputsH = [ID!Slots(NF) -> ID!SymVals(Pool)]
<1>1. A!Slots = ID!Slots(NF)
  BY DEF A!Slots, A!FSlots, A!PSlots, ID!Slots, ID!Slot, ID!Idx
<1>2. C!SymVals = ID!SymVals(Pool) BY DEF C!SymVals, ID!SymVals, ID!SymVal
<1>. QED BY <1>1, <1>2 DEF InputsH

LEMMA CallerComponents == callerV = InitialCaller(in) <=>
  /\ lab = "create" /\ cpc = "idle" /\ rcur = 1 /\ rtoks = {} /\ rid = 0 /\ rdone = FALSE
  /\ ptask = [s \in A!PSlots |-> Undef] /\ done = [s \in A!PSlots |-> FALSE] /\ reg = <<>>
  /\ tid = 0 /\ tok = Undef
  /\ pc = "idle" /\ ws = C!NoMap /\ nci = 1 /\ pend = 1 /\ imp = <<>>
  /\ v = Undef /\ eid = Undef /\ sid = Undef /\ name = Undef /\ ret = Undef
  /\ a0 = A!Init0 /\ p0 = 1
BY DEF callerV, InitialCaller, A!PSlots, EmptyFn

LEMMA ProducerStart ==
  ASSUME cpc = "idle", imp = <<>>, reg = <<>>, ws = C!NoMap
  PROVE SI = 0 /\ SR = <<>> /\ SS = 0
<1>1. SI = 0 BY DEF SI, K
<1>2. Len(K(reg, "reg")) = 0 BY DEF K
<1>3. SR = <<>> BY <1>2 DEF SR
<1>4. DOMAIN K(ws, "ws") = {} BY DEF K, C!NoMap
<1>5. SS = 0 BY <1>4, FS_EmptySet DEF SS
<1>. QED BY <1>1, <1>3, <1>5

LEMMA ScheduleComponents ==
  callerV = InitialCaller(in) =>
  ((S!Start /\ ncap = TRUE) <=> schedV = InitialSchedule)
<1>1. ASSUME callerV = InitialCaller(in)
      PROVE /\ cpc = "idle" /\ imp = <<>> /\ reg = <<>>
            /\ nci = 1 /\ pend = 1 /\ rcur = 1 /\ ws = C!NoMap
  BY <1>1, CallerComponents
<1>2. S!PT = {} BY DEF S!PT
<1>3. [S!PT -> {"early", "native"}] = {EmptyFn} /\
      {f \in [S!PT -> BOOLEAN] : \A j \in S!PT : mode[j] = "early" => f[j]} = {EmptyFn}
  BY <1>2 DEF EmptyFn
<1>4. ASSUME callerV = InitialCaller(in)
      PROVE /\ SI = 0 /\ SR = <<>> /\ SS = 0
            /\ K(nci, "nci") = 1 /\ K(pend, "pend") = 1 /\ K(rcur, "rcur") = 1
  <2>1. /\ cpc = "idle" /\ imp = <<>> /\ reg = <<>>
        /\ nci = 1 /\ pend = 1 /\ rcur = 1 /\ ws = C!NoMap
    BY <1>1, <1>4
  <2>2. SI = 0 /\ SR = <<>> /\ SS = 0 BY <2>1, ProducerStart
  <2>. QED BY <2>1, <2>2 DEF K
<1>. QED BY <1>2, <1>3, <1>4 DEF S!Start, schedV, InitialSchedule, EmptyFn

LEMMA ClientComponents == clientV = InitialClient <=>
  /\ dlab = "none" /\ dpc = "idle" /\ fe = FALSE
  /\ cs = [i \in D!Ids |-> "none"] /\ crow = [i \in D!Ids |-> <<>>]
  /\ cval = [i \in D!Ids |-> D!None] /\ obj = ObjNone /\ refs = [i \in D!Ids |-> <<>>]
  /\ fn = [i \in D!Ids |-> FALSE] /\ hval = [i \in D!Ids |-> "obj"] /\ hdeps = [i \in D!Ids |-> 0]
  /\ iq = <<>> /\ rq = <<>>
  /\ drid = 0 /\ own = 0 /\ prow = <<>> /\ cap = FALSE /\ pi = 1 /\ pv = NoneV
  /\ hcur = FALSE /\ after = "none" /\ da0 = 0
  /\ rpc = "idle" /\ rsst = "none" /\ ri = 0 /\ wl = <<>>
  /\ okind = [h \in D!Ids |-> "obj"] /\ oext = [h \in D!Ids |-> 0]
  /\ wfill = <<>> /\ wost = [h \in D!Ids |-> "blocked"] /\ woval = [h \in D!Ids |-> "null"]
  /\ wrelAt = [h \in D!Ids |-> 0] /\ wrelOK = [h \in D!Ids |-> TRUE] /\ wnrel = [h \in D!Ids |-> 0]
BY DEF clientV, dstate, dlocals, dwake, InitialClient, Ids0

LEMMA JoinComponents ==
  callerV = InitialCaller(in) /\ clientV = InitialClient =>
    ((ck = Snap /\ ckc = SnapC /\ chead = A!Row("none", 0, {}, 0) /\
       wire = <<>> /\ craw = <<>> /\ dem0 = FALSE) <=> joinV = InitialJoin)
<1>1. ASSUME callerV = InitialCaller(in), clientV = InitialClient
      PROVE /\ Snap = InitialJoin[1] /\ SnapC = InitialJoin[2]
  BY <1>1 DEF Snap, SnapC, InitialJoin, callerV, InitialCaller,
              clientV, dstate, dlocals, dwake, InitialClient
<1>. QED BY <1>1 DEF joinV, InitialJoin

LEMMA GhostComponents == ghostV = InitialGhost <=>
  /\ skip = {} /\ early = {} /\ seen = [i \in D!Ids |-> <<>>]
  /\ wres = <<>> /\ flowBy = "none" /\ drainW = {} /\ held = FALSE
BY DEF ghostV, InitialGhost, Ids0

LEMMA TupleInput ==
  ASSUME NEW input PROVE InitialInput(InitialTuple(input)) = input
BY DEF InitialInput, InitialTuple, InitialCaller

THEOREM InitCorrespondence == Init <=> InitialState(vars)
<1>1. InitialInput(vars) = in BY DEF vars, callerV, InitialInput
<1>2. Init <=> (in \in InputsH /\ callerV = InitialCaller(in) /\
                schedV = InitialSchedule /\ clientV = InitialClient /\
                joinV = InitialJoin /\ ghostV = InitialGhost)
  BY CallerComponents, ScheduleComponents, ClientComponents, JoinComponents, GhostComponents DEF Init
<1>. QED BY <1>1, <1>2 DEF InitialState, InitialTuple, vars

\* Apply at driver width first, then use DeletedInit at follower width.
\* No K2 closure is needed to choose a live initial input.
LEMMA LiveDriverInput == Init => ID!Input(NF,Pool,in)
BY InputsMatch DEF Init, ID!Input

THEOREM DeletedInit ==
  ASSUME NEW n, NEW input, NEW sel, ID!Input(n,Pool,input),
         ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF)
  PROVE \E q :
    /\ InitialState(q)
    /\ InitialInput(q) = ID!Small(input,sel)
    /\ \A j \in ID!Keep(sel) :
         InitialInput(q)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
<1>1. /\ ID!Input(NF,Pool,ID!Small(input,sel))
      /\ \A j \in ID!Keep(sel) :
           ID!Small(input,sel)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
  BY ID!ExactInput
<1>2. ID!Small(input,sel) \in InputsH BY <1>1, InputsMatch DEF ID!Input
<1>3. WITNESS InitialTuple(ID!Small(input,sel))
<1>. QED BY <1>1, <1>2, TupleInput DEF InitialState

\* Startup alignment is only about empty transport and uninitialized
\* chunks, not about the later relation on queues, rows, or allocations.
LEMMA InitialAlignment ==
  Init => /\ WireImp = <<>> /\ WireReg = <<>> /\ wire = <<>>
          /\ Kcs = Ids0("none") /\ Krefs = Ids0(<<>>)
          /\ SI = 0 /\ SR = <<>> /\ SS = 0
<1>1. Init => /\ dpc = "idle" /\ iq = <<>> /\ rq = <<>> /\ wire = <<>>
              /\ cs = Ids0("none") /\ refs = Ids0(<<>>)
              /\ cpc = "idle" /\ imp = <<>> /\ reg = <<>> /\ ws = C!NoMap
  BY DEF Init, Ids0
<1>2. Init => /\ SI = 0 /\ SR = <<>> /\ SS = 0
  BY <1>1, ProducerStart
<1>. QED BY <1>1, <1>2 DEF WireImp, WireReg, Taken, Kcs, Krefs, KC

====
