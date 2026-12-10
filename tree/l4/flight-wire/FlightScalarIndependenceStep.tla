-------------------- MODULE FlightScalarIndependenceStep --------------------
\* LLP 0165 B6: the inductive step of WellFormed, GuardsAgree and Lockstep.
\* Contents are the model values of Pool, so a step can only copy them,
\* compare them for equality or pick one by CHOOSE. The renaming h is every
\* per-kind permutation of Pool. Init is every state of a local universe
\* that satisfies WellFormedSt, with st2 = RenSt(h, st1), not only reachable
\* states. Each label gets the fields that its action reads or writes. One
\* lockstep step follows. LLP 0165 B6 maps a step violation at any size
\* into this universe.
EXTENDS FlightScalarIndependence

CONSTANT Pool

VARIABLES lab, steps

Perms == {f \in [Cont -> Cont] : \A x, y \in Cont : f[x] = f[y] => x = y}
AllRen == {[p |-> g] : g \in [CK -> Perms]}

S0 == Init0
Ids == 1 .. 2
End == NF + NP + 1
NullIn == [s \in Slots |-> NullV]
AsSet(f) == {<<x, f[x]>> : x \in DOMAIN f}
Partial(D, R) == UNION {[X -> R] : X \in SUBSET D}
TokU == {Tok("val", k, c, 0) : k \in CK, c \in Cont} \cup {Tok("val", "null", 0, 0)}
        \cup {Tok("ref", "sym", 0, i) : i \in Ids} \cup {Tok("prom", "none", 0, i) : i \in Ids}
Toks(D) == {AsSet(f) : f \in Partial(D, TokU)}
WrU == {AsSet(f) : f \in Partial(Cont, Ids)}
ImpsU == {AsSet(f) : f \in Partial(Ids, Cont)}
DecU(s) == {Unread, Dec("null", 0, NoA)} \cup {Dec(k, c, NoA) : k \in {"text", "sym"}, c \in Cont}
           \cup {Dec("date", c, s) : c \in Cont}
ImpQU == {<<>>} \cup {<<Row("imp", i, {}, c)>> : i \in Ids, c \in Cont}
ImpDeliveryQU == {q \o t : q \in ImpQU \ {<<>>}, t \in ImpQU}
RegQU == {<<>>} \cup {<<Row("model", 1, t, 0)>> : t \in Toks({<<"f", 1>>})}
Walked == [S0 EXCEPT !.cur = End, !.walked = TRUE, !.regQ = <<>>]
Before(k) == {Order[j] : j \in 1 .. k - 1}

\* <<In1, st1>> pairs per label. "done" is a completed state for the
\* one-state consequence ViolationPreserved; no action has that label.
Dom(l) ==
  CASE l[1] = "walk" ->
         (UNION {{<<[NullIn EXCEPT ![Order[k]] = v],
                   [S0 EXCEPT !.cur = k, !.next = n, !.wr = w, !.impQ = q, !.imps = m,
                              !.regQ = <<Row("model", 0, t, 0)>>]>> :
                   v \in IF Order[k][1] = "f" THEN Vals ELSE {NullV},
                   n \in 1 .. 3, w \in WrU, q \in ImpQU, m \in ImpsU, t \in Toks(Before(k))} : k \in 1 .. NF + NP})
         \cup {<<NullIn, [S0 EXCEPT !.cur = End, !.next = 3, !.impQ = q]>> : q \in ImpQU}
    [] l[1] = "settle" ->
         {<<[NullIn EXCEPT ![<<"p", l[2]>>] = v],
            [Walked EXCEPT !.next = n, !.wr = w, !.pid = [s \in PSlots |-> 1], !.impQ = q, !.imps = m,
                           !.regQ = g]>> :
            v \in Vals, n \in 1 .. 3, w \in WrU, q \in ImpQU, m \in ImpsU, g \in RegQU}
    [] l[1] = "imp" ->
         {<<NullIn, [Walked EXCEPT !.next = 3, !.impQ = q, !.imps = m,
                                   !.waits = x, !.dec[<<"f", 1>>] = d]>> :
            q \in ImpDeliveryQU, m \in ImpsU, x \in SUBSET ({<<"f", 1>>} \X Ids),
            d \in DecU(<<"f", 1>>)}
    [] l[1] = "reg" ->
         {<<NullIn, [Walked EXCEPT !.next = 3, !.regQ = <<Row("model", 0, t, 0)>>, !.imps = m, !.waits = x,
                                   !.dec[<<"f", 1>>] = d]>> :
            t \in Toks(Slots), m \in ImpsU, x \in SUBSET ({<<"f", 1>>} \X Ids),
            d \in DecU(<<"f", 1>>)}
    [] OTHER ->
         {<<[NullIn EXCEPT ![<<"f", 1>>] = v],
            [Walked EXCEPT !.settled = 1 .. NP, !.dec[<<"f", 1>>] = d,
                           !.dec[<<"p", 1>>] = Dec("null", 0, NoA)]>> :
            v \in Vals, d \in DecU(<<"f", 1>>)}

StepInit ==
  /\ lab \in Labels \cup {<<"done", 0>>}
  /\ h \in AllRen
  /\ \E d \in Dom(lab) : In1 = d[1] /\ st1 = d[2]
  /\ WellFormedSt(st1)
  /\ In2 = RenIn(h, In1)
  /\ st2 = RenSt(h, st1)
  /\ steps = 0

StepNext ==
  /\ steps = 0 /\ lab \in Labels
  /\ Guard(st1, In1, lab) /\ Guard(st2, In2, lab)
  /\ st1' = Step(st1, In1, lab) /\ st2' = Step(st2, In2, lab)
  /\ UNCHANGED <<In1, In2, h, lab>>
  /\ steps' = 1

StepSpec == StepInit /\ [][StepNext]_<<vars, lab, steps>>

\* WellFormed after one step from any universe state.
\* @ref LLP 0165#b6
StepWellFormed == WellFormed

\* Guard agreement at any universe state and after one step.
\* @ref LLP 0165#b6
StepGuardsAgree == GuardsAgree

\* Lockstep after one step from any universe state.
\* @ref LLP 0165#b6
StepLockstep == Lockstep

\* The violation of a completed state survives every renaming.
\* @ref LLP 0165#b6
StepViolationPreserved == Lockstep => ViolationPreserved
=============================================================================
