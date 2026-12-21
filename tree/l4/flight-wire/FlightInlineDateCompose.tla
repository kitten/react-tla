----------------------- MODULE FlightInlineDateCompose -----------------------
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* LLP 0166: the inline-Date composition rule for MB1YT of LLP 0158 B15.
\* Run t has the input kind. Run b has every Date replaced by null at its
\* slot, the base MB1Y. Both runs take the same schedule choice at every
\* step. Erase is the fixed relation between them. The rule is Couple and
\* EnabledAgree. Couple says nothing about steps of different owners
\* commuting, and it does not assume that any counter or queue is disjoint.
EXTENDS FlightInlineDateRun

VARIABLE b

T == INSTANCE FlightInlineDateRun
EraseKind(k) == [x \in Sites |-> IF k[x] = "D" THEN "null" ELSE k[x]]
Base == INSTANCE FlightInlineDateRun WITH st <- b, kind <- EraseKind(kind)

vars == <<kind, st, b>>

Init ==
  /\ kind \in [Sites -> Kinds]
  /\ st = Init0
  /\ b = Init0

Next == \E p \in Params : T!Step(p) /\ Base!Step(p) /\ UNCHANGED kind

Spec == Init /\ [][Next]_vars

\* ---- Erase: a Date marker or client Date becomes null. ----
EM(mk) == IF mk.k = "D" THEN Mk("null", 0) ELSE mk
EV(v) == IF v.k = "Date" THEN Val("null", 0) ELSE v
EPay(p) == [x \in Slots |-> EM(p[x])]
ERow(r) == [r EXCEPT !.p = EPay(@)]
ESeq(sq) == [i \in 1 .. Len(sq) |-> ERow(sq[i])]
\* Date slots already walked in the open frame.
Walked(s) == IF s.cur = 0 THEN {} ELSE {x \in 1 .. s.cur - 1 : s.pay[x].k = "D"}
Erase(s) ==
  [s EXCEPT !.ss = @ - DText * Cardinality(Walked(s)), !.pay = EPay(@),
            !.q = ESeq(@), !.w = ESeq(@),
            !.rec = [m \in Items |-> EPay(@[m])],
            !.val = [m \in Items |-> [x \in Slots |-> EV(@[m][x])]]]

\* The base state is the erased state of t: the same IDs, units, scratch at
\* every frame boundary, queue and wire roles, pinged list, Blob states,
\* chunks, waits, dependency counts, cell states and reader calls.
\* @ref LLP 0166#b2
Couple == b = Erase(st)

SameGuards == \A p \in Params : (ENABLED T!Step(p)) = (ENABLED Base!Step(p))

\* Each shared schedule choice must have a matching product transition.
\* @ref LLP 0166#b2
EnabledAgree ==
  /\ SameGuards
  /\ \A p \in Params :
       ENABLED T!Step(p) => ENABLED (T!Step(p) /\ Base!Step(p) /\ Next)

\* A frame belongs to an item job.
\* @ref LLP 0166#b3
FrameJob == st.cur > 0 => st.job \in Items

\* ---- Fixed-size regressions. ----

Complete(s) ==
  /\ s.calls = N + 1 /\ s.latch /\ s.closed /\ s.pi = 0
  /\ s.q = <<>> /\ s.w = <<>>
  /\ \A m \in Items : s.cs[m] = "done"
Expected(k) ==
  [m \in Items |-> [x \in Slots |->
     CASE k[<<m, x>>] = "D" -> Val("Date", 1)
       [] k[<<m, x>>] = "B" -> Val("Blob", 0)
       [] OTHER -> Val("null", 0)]]

\* A completed run has one Date of the first parse at each Date site, a
\* Blob at each Blob site and null elsewhere, in every schedule checked.
\* @ref LLP 0166#b4
Completed ==
  /\ Complete(st) => st.val = Expected(kind)
  /\ Complete(b) => b.val = Expected(EraseKind(kind))

\* The response closes only after C and every Blob block are queued and
\* written (LLP 0158 B5).
\* @ref LLP 0166#b4
NoEarlyClose ==
  \A s \in {st, b} :
    s.closed => /\ s.job = N + 2 /\ s.q = <<>>
                /\ \A x \in Sites : kind[x] = "B" => s.bs[x] = "retried"
=============================================================================
