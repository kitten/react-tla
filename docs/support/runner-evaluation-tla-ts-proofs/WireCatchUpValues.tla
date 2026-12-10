---- MODULE WireCatchUpValues ----
EXTENDS Sequences, Integers

CONSTANTS KK, sg, FollowerRoot

\* Value-level fragment of the four audited selected edges. The indices
\* follow PairState, vars, schedV, callerV, clientV and ghostV.
WS(t) == t[2][2]
WGh(t) == t[2][5]
WC(t) == t[2][1]
WD(t) == t[2][3]

WithSchedule(s, dest, piped, job, phase, fd, cap) ==
  <<s[1], dest, piped, job, phase, fd, s[7], s[8], s[9], s[10],
    s[11], s[12], s[13], s[14], s[15], s[16], s[17], cap>>

WithPair(t, s, g) ==
  <<t[1], <<WC(t), s, WD(t), t[2][4], g>>>>

ExitValue(t, phase, job, fd, skip) ==
  LET s == WS(t)
      g == WGh(t)
  IN WithPair(t, WithSchedule(s, s[2], s[3], job, phase, fd, s[18]),
              <<skip, g[2], g[3], g[4], g[5], g[6], g[7]>>)

ImpValue(t) == ExitValue(t, "reg", WS(t)[4], WS(t)[6], WGh(t)[1])
RegValue(t) == ExitValue(t, "end", WS(t)[4], WS(t)[6], WGh(t)[1])
EndValue(t) == ExitValue(t, "idle", "none", FALSE, {})
FlowValue(t) ==
  LET s == WS(t)
      g == WGh(t)
      d == WD(t)
  IN WithPair(t, WithSchedule(s, TRUE, TRUE, "flow", "imp", TRUE, TRUE),
              <<{}, g[2], g[3], <<>>, IF s[3] THEN "drain" ELSE "pipe", g[6],
                IF s[3] THEN d[2] = "idle" /\ d[3][2][FollowerRoot] = "blocked"
                              /\ d[3][7][FollowerRoot] ELSE g[7]>>)

\* The queue/ref projection is a seed premise. Caller and driver frames
\* retain it here at the same two import heads and the same renaming.
KeptAt(t) ==
  LET b == t[1][1][17]
      s == WC(t)[17]
  IN /\ b # <<>> /\ Head(b).ref[2] \in KK
     /\ s # <<>> /\ Head(s).ref = Head(b).ref
     /\ Head(s).id = sg[Head(b).id]

OpenAt(t) == WC(t)[3] = "idle" /\ WS(t)[1] # "closed" /\ WS(t)[3] \in BOOLEAN
DetachedAt(t, phase) == OpenAt(t) /\ WS(t)[5] = phase /\ ~WS(t)[2] /\ ~WS(t)[6]
PipeAt(t) == OpenAt(t) /\ WS(t)[5] # "imp" /\ WS(t)[4] = "none" /\ ~WS(t)[3]
DrainAt(t) == OpenAt(t) /\ WS(t)[5] # "imp" /\ WS(t)[4] = "none" /\ WS(t)[3] /\ ~WS(t)[2]

ImpEdge(t, u) == DetachedAt(t, "imp") /\ u = ImpValue(t)
RegEdge(t, u) == DetachedAt(t, "reg") /\ u = RegValue(t)
EndEdge(t, u) == DetachedAt(t, "end") /\ u = EndValue(t)
FlowEdge(t, u) == (PipeAt(t) \/ DrainAt(t)) /\ u = FlowValue(t)

ImportAt(t) == WC(t)[3] = "idle" /\ WS(t)[5] = "imp" /\ WS(t)[6] /\ WC(t)[17] # <<>>
ResultsAt(t) == IF WS(t)[18] THEN BOOLEAN ELSE {FALSE}

CatchUpValues(start, reg, end, idle, flow) ==
  /\ ImpEdge(start, reg)
  /\ RegEdge(reg, end)
  /\ EndEdge(end, idle)
  /\ FlowEdge(idle, flow)
  /\ KeptAt(start) /\ KeptAt(reg) /\ KeptAt(end) /\ KeptAt(idle) /\ KeptAt(flow)
  /\ ImportAt(flow) /\ ResultsAt(flow) = BOOLEAN

LEMMA ValueExit ==
  ASSUME NEW t, NEW phase, NEW job, NEW fd, NEW skip
  PROVE LET u == ExitValue(t, phase, job, fd, skip)
        IN /\ (OpenAt(u) <=> OpenAt(t))
           /\ (KeptAt(u) <=> KeptAt(t))
           /\ WS(u)[2] = WS(t)[2] /\ WS(u)[3] = WS(t)[3]
           /\ WS(u)[4] = job /\ WS(u)[5] = phase /\ WS(u)[6] = fd
BY ONLY DEF ExitValue, OpenAt, KeptAt, WithPair, WithSchedule, WS, WGh, WC, WD

LEMMA ValueFlow ==
  ASSUME NEW t, KeptAt(t), PipeAt(t) \/ DrainAt(t)
  PROVE LET u == FlowValue(t)
        IN KeptAt(u) /\ ImportAt(u) /\ ResultsAt(u) = BOOLEAN
           /\ WGh(u)[5] = IF PipeAt(t) THEN "pipe" ELSE "drain"
<1>1. KeptAt(t) /\ (PipeAt(t) \/ DrainAt(t)) OBVIOUS
<1>. QED BY ONLY <1>1 DEF FlowValue, OpenAt, KeptAt, PipeAt, DrainAt, ImportAt,
                       ResultsAt, WithPair, WithSchedule, WS, WGh, WC, WD

THEOREM CatchUpWitness ==
  ASSUME NEW start, DetachedAt(start, "imp"), KeptAt(start)
  PROVE \E reg, end, idle, flow : CatchUpValues(start, reg, end, idle, flow)
<1> DEFINE t1 == ImpValue(start)
            t2 == RegValue(t1)
            t3 == EndValue(t2)
            t4 == FlowValue(t3)
<1>1. DetachedAt(start, "imp") /\ KeptAt(start) OBVIOUS
<1>2. ImpEdge(start, t1) /\ DetachedAt(t1, "reg") /\ KeptAt(t1)
  BY ONLY <1>1, ValueExit DEF t1, ImpValue, ImpEdge, DetachedAt
<1>3. RegEdge(t1, t2) /\ DetachedAt(t2, "end") /\ KeptAt(t2)
  BY ONLY <1>2, ValueExit DEF t2, RegValue, RegEdge, DetachedAt
<1>4. EndEdge(t2, t3) /\ KeptAt(t3) /\ (PipeAt(t3) \/ DrainAt(t3))
  BY ONLY <1>3, ValueExit DEF t3, EndValue, EndEdge, DetachedAt, PipeAt, DrainAt, OpenAt
<1>5. FlowEdge(t3, t4) /\ KeptAt(t4) /\ ImportAt(t4) /\ ResultsAt(t4) = BOOLEAN
  BY ONLY <1>4, ValueFlow DEF t4, FlowEdge
<1>6. CatchUpValues(start, t1, t2, t3, t4)
  BY ONLY <1>1, <1>2, <1>3, <1>4, <1>5 DEF CatchUpValues
<1>7. WITNESS t1, t2, t3, t4
<1>. QED BY ONLY <1>6

\* Rejection controls for the composed tuple relations.

THEOREM RejectIndependentReg ==
  ASSUME NEW start, NEW post, DetachedAt(start, "imp")
  PROVE ~RegEdge(start, post)
<1>1. DetachedAt(start, "imp") OBVIOUS
<1>. QED BY ONLY <1>1 DEF DetachedAt, RegEdge

THEOREM RejectRegStutter ==
  ASSUME NEW t
  PROVE ~RegEdge(t, t)
<1>1. WS(RegValue(t))[5] = "end"
  BY ONLY ValueExit DEF RegValue
<1>. QED BY ONLY <1>1 DEF DetachedAt, RegEdge

THEOREM RejectWrongFlowOrigin ==
  ASSUME NEW t, NEW u, FlowEdge(t, u)
  PROVE WGh(u)[5] # IF WS(t)[3] THEN "pipe" ELSE "drain"
<1>1. FlowEdge(t, u) OBVIOUS
<1>. QED BY ONLY <1>1 DEF FlowEdge, FlowValue, WithPair, WC, WD, WS, WGh

THEOREM RejectUnclearedSkip ==
  ASSUME NEW t, NEW u, EndEdge(t, u), WGh(t)[1] # {}
  PROVE WGh(u)[1] # WGh(t)[1]
<1>1. EndEdge(t, u) /\ WGh(t)[1] # {} OBVIOUS
<1>. QED BY ONLY <1>1 DEF EndEdge, EndValue, ExitValue, WithPair, WS, WGh, WC, WD

WriteValue(t, keep) ==
  LET c == WC(t)
      s == WS(t)
      d == WD(t)
      j == t[2][4]
      g == WGh(t)
      h == Head(c[17])
      q == Tail(c[17])
  IN << <<c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], c[10],
           c[11], c[12], c[13], c[14], c[15], c[16] - 1, q,
           c[18], c[19], c[20], c[21], c[22], c[23], c[24]>>,
        WithSchedule(s, IF keep THEN s[2] ELSE FALSE, s[3], s[4],
                     IF keep THEN s[5] ELSE "reg", s[6], keep),
        <<d[1], d[2], d[3], Append(d[4], [kind |-> "imp", id |-> h.id,
                                          toks |-> {}, key |-> h.ref[2]]),
          d[5], d[6], d[7]>>,
        <<j[1], j[2], j[3], Append(j[4], [tag |-> "imp", json |-> <<<<"", h.ref>>>>]),
          j[5], j[6]>>,
        <<IF keep THEN g[1] ELSE {q[k].id : k \in DOMAIN q},
          g[2], g[3], Append(g[4], <<"imp", keep>>), g[5],
          IF g[5] = "drain" THEN g[6] \cup {h.id} ELSE g[6], g[7]>> >>

\* Only the follower post is constructed on the last edge.
WriteEdge(t, keep, post) == ImportAt(t) /\ keep \in ResultsAt(t) /\ post = WriteValue(t, keep)

CatchUpWriteValues(start, reg, end, idle, flow, keep, post) ==
  CatchUpValues(start, reg, end, idle, flow) /\ WriteEdge(flow, keep, post)

THEOREM CatchUpWriteWitness ==
  ASSUME NEW start, NEW keep, DetachedAt(start, "imp"), KeptAt(start), keep \in BOOLEAN
  PROVE \E reg, end, idle, flow, post : CatchUpWriteValues(start, reg, end, idle, flow, keep, post)
<1>1. DetachedAt(start, "imp") /\ KeptAt(start) OBVIOUS
<1>2. PICK reg, end, idle, flow : CatchUpValues(start, reg, end, idle, flow)
  BY ONLY <1>1, CatchUpWitness
<1>3. keep \in BOOLEAN OBVIOUS
<1>4. CatchUpWriteValues(start, reg, end, idle, flow, keep, WriteValue(flow, keep))
  BY ONLY <1>2, <1>3 DEF CatchUpValues, CatchUpWriteValues, WriteEdge
<1>5. WITNESS reg, end, idle, flow, WriteValue(flow, keep)
<1>. QED BY ONLY <1>4

THEOREM RejectWriteAtDetachedStart ==
  ASSUME NEW start, NEW keep, NEW post, DetachedAt(start, "imp")
  PROVE ~WriteEdge(start, keep, post)
<1>1. DetachedAt(start, "imp") OBVIOUS
<1>. QED BY ONLY <1>1 DEF DetachedAt, WriteEdge, ImportAt

THEOREM RejectTrueWithoutLatch ==
  ASSUME NEW t, NEW post, WS(t)[18] = FALSE
  PROVE ~WriteEdge(t, TRUE, post)
<1>1. WS(t)[18] = FALSE OBVIOUS
<1>. QED BY ONLY <1>1 DEF WriteEdge, ResultsAt

====
